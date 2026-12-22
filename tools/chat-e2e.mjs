// Drives Engawa's chat in Chrome, end to end, with a scripted model in place of the AI
// provider: the guide hands over to the envoy, the visitor allows each town on its card,
// each town's own network runs in this tab, and a desk request opens the town's window.
// The model router's address is answered here, so no request leaves this computer and no
// real key is used. Needs the local servers (node tools/serve.mjs) and Playwright.
// Run: node tools/chat-e2e.mjs [--hub http://127.0.0.1:8080/] [--shots folder]
// Playwright comes from this folder's node_modules, or from PLAYWRIGHT_FROM (a folder whose
// node_modules holds it), else from the global install. CHROME names the browser to use,
// else /usr/bin/google-chrome when it exists, else Playwright's own Chromium.
import { createRequire } from "node:module";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const { chromium } = await import("playwright").catch(() => createRequire(process.env.PLAYWRIGHT_FROM || "/usr/local/lib/node_modules/")("playwright"));
const CHROME = process.env.CHROME || (existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined);

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const HUB = option("--hub", "http://127.0.0.1:8080/");
const SHOTS = option("--shots", "/tmp/engawa-e2e");
const ROUTER_BASE = "https://api.otari.ai/api/v1";
const ROUTER = `${ROUTER_BASE}/chat/completions`;
const FAMILY = { adults: 2, childrenAges: [3, 7], yearsIn23Wards: 6, livedThereLastYear: true, work: "local_job" };

/**
 * Plays every agent's part, from the system prompt it was sent and the results so far.
 */
class ScriptedRouter {
  constructor() {
    this.calls = [];
    this.bodies = [];
  }

  /**
   * Decide one reply.
   *
   * :param body: The chat completion request.
   * :return: {content} or {tools: [[name, args], ...]}.
   */
  reply(body) {
    this.bodies.push(JSON.stringify(body));
    const system = String(body.messages[0].content);
    // The guide keeps the chat's history, so read the newest visitor message and only the
    // tool results that came after it.
    const lastUser = body.messages.map((message) => message.role).lastIndexOf("user");
    const user = String(body.messages[lastUser]?.content || "");
    const results = body.messages.slice(lastUser + 1).filter((message) => message.role === "tool").map((message) => String(message.content));
    const tools = (body.tools || []).map((tool) => tool.function.name);
    const town = /assistant of (.+?)'s relocation desk/.exec(system)?.[1];
    const desk = /You prepare requests to (.+?)'s desk/.exec(system)?.[1];
    if (system.includes("You are the guide on Engawa")) {
      this.calls.push("guide");
      if (!results.length) {
        const request = /desk request/i.test(user) ? "Kiriyama Town: open a desk request, online viewing of KR-18." : "Compare every town.";
        return { tools: [["engawa_envoy", { request: request }]] };
      }
      return { content: `GUIDE SAYS: ${results.at(-1).slice(0, 600)}` };
    }
    if (system.includes("You are Engawa's envoy")) {
      this.calls.push("envoy");
      if (!results.length) {
        return { tools: [["website_get_household", {}], ["website_list_towns", {}]] };
      }
      if (results.length === 2) {
        const requestText = JSON.parse(results[0]).result.requestText;
        const partners = tools.filter((name) => !name.startsWith("website_") && name !== "render_cruse");
        if (/desk request/i.test(user)) {
          const kiriyama = partners.find((name) => name.startsWith("kiriyama"));
          return { tools: [[kiriyama, { request: "Open a desk request: online viewing of KR-18, for 2 adults, children 3 & 7." }]] };
        }
        return { tools: partners.map((name) => [name, { request: requestText }]) };
      }
      return { content: `ENVOY HEARD: ${results.slice(2).map((text) => text.slice(0, 220)).join(" | ")}` };
    }
    if (town) {
      this.calls.push(`${town} desk`);
      if (process.env.E2E_DEBUG) {
        console.log(`[debug] ${town} desk user: ${JSON.stringify(user).slice(0, 300)} | messages: ${body.messages.map((message) => message.role).join(",")}`);
      }
      if (/Open a desk request/.test(user)) {
        if (!results.length) {
          const requests = tools.find((name) => name.endsWith("_requests"));
          return { tools: [[requests, { request: "house_viewing of KR-18, online. Situation: 2 adults, children 3 & 7." }]] };
        }
        return { content: `${town} DESK: ${results.at(-1).slice(0, 200)}` };
      }
      if (!results.length) {
        return {
          tools: [
            ["website_find_houses", { maxTotalYen: 8000000, maxSchoolKm: 2, minRooms: 3, household: FAMILY }],
            ["website_estimate_support", FAMILY],
          ],
        };
      }
      const found = JSON.parse(results[0]).result;
      const best = found.matches[0];
      return { content: `${town}: best ${best.id}, you would pay ${best.youWouldPayYen} yen.` };
    }
    if (desk) {
      this.calls.push(`${desk} requests`);
      if (!results.length) {
        const name = tools.includes("website_request_consultation") ? "website_request_consultation" : "website_prepare_consultation";
        return { tools: [[name, { topic: "house_viewing", format: "online", houseId: "KR-18", situation: "2 adults, children 3 & 7" }]] };
      }
      return { content: `REQUESTS: ${results.at(-1).slice(0, 200)}` };
    }
    throw new Error(`No script for this agent: ${system.slice(0, 80)}`);
  }

  /**
   * The reply as a server-sent event stream, as an OpenAI-style router sends it.
   *
   * :param reply: The reply from reply().
   * :return: The stream's text.
   */
  static stream(reply) {
    const chunks = [];
    if (reply.content) {
      chunks.push({ choices: [{ index: 0, delta: { role: "assistant", content: reply.content } }] });
    }
    (reply.tools || []).forEach(([name, args], index) => {
      chunks.push({
        choices: [{ index: 0, delta: { tool_calls: [{ index: index, id: `call_${Date.now()}_${index}`, type: "function", function: { name: name, arguments: JSON.stringify(args) } }] } }],
      });
    });
    chunks.push({ choices: [{ index: 0, delta: {}, finish_reason: reply.tools ? "tool_calls" : "stop" }], model: "scripted" });
    return `${chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join("")}data: [DONE]\n\n`;
  }
}

/**
 * Runs the two conversations and reports what happened.
 */
class ChatEndToEnd {
  async main() {
    mkdirSync(SHOTS, { recursive: true });
    const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const router = new ScriptedRouter();
    this.router = router;
    this.browser = browser;
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
    await context.route(`${ROUTER_BASE}/**`, async (route) => {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }
      // The settings' model check gets no catalog, as from a provider that publishes none.
      if (!route.request().url().startsWith(ROUTER)) {
        await route.fulfill({ status: 404, headers: cors, body: "" });
        return;
      }
      const reply = router.reply(JSON.parse(route.request().postData()));
      await route.fulfill({ status: 200, headers: { ...cors, "Content-Type": "text/event-stream" }, body: ScriptedRouter.stream(reply) });
    });
    // Nothing else may leave this computer.
    const outside = [];
    await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, async (route) => {
      if (route.request().url().startsWith(`${ROUTER_BASE}/`)) {
        await route.fallback();
        return;
      }
      outside.push(route.request().url());
      await route.abort();
    });
    const page = await context.newPage();
    const problems = [];
    this.page = page;
    this.problems = problems;
    page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") {
        problems.push(`console: ${message.text()}`);
      }
    });
    // The towns' addresses, from the facts Engawa's build wrote for its tests.
    const site = await (await fetch(new URL("tests/site.json", HUB))).json();
    const townOrigins = site.towns.map((entry) => entry.origin);
    const kiriyama = site.towns.find((entry) => entry.id === "kiriyama-town");
    const townRequests = [];
    page.on("request", (request) => {
      if (townOrigins.some((origin) => request.url().startsWith(origin))) {
        townRequests.push(request.url());
      }
    });
    await page.goto(HUB, { waitUntil: "networkidle" });
    await this.enterTestKey(page);
    const before = townRequests.length;

    // 1. Compare: the guide hands over, the envoy asks each town after its card.
    await this.send(page, "Compare the towns for us.");
    const cards = await this.answerCards(page, 3);
    const compare = await this.lastAnswer(page, /GUIDE SAYS/);
    await page.screenshot({ path: join(SHOTS, "e2e_compare.png"), fullPage: false });
    console.log(`Cards: ${cards.map((card) => card.title).join(" / ")}`);
    console.log(`Card request lines: ${[...new Set(cards.map((card) => card.request))].join(" / ")}`);
    console.log(`Town requests before the first card: ${before}`);
    console.log(`Compare answer: ${compare.slice(0, 400)}`);

    // 2. A desk request: one card, then the town's own window.
    await this.send(page, "Ask Kiriyama Town to open a desk request for an online viewing of KR-18.");
    await this.answerCards(page, 1);
    await page.locator(".ns-action-window [data-d=open]").last().waitFor({ timeout: 30000 });
    const [popup] = await Promise.all([
      context.waitForEvent("page", { timeout: 30000 }),
      page.locator(".ns-action-window [data-d=open]").last().click(),
    ]);
    await popup.waitForSelector("form", { timeout: 15000 });
    await popup.screenshot({ path: join(SHOTS, "e2e_window.png") });
    const windowText = await popup.textContent("body");
    await popup.fill("input[name=name]", "Test Visitor");
    await popup.fill("input[name=email]", "visitor@example.com");
    await popup.click("button.primary");
    const desk = await this.lastAnswer(page, /GUIDE SAYS/, 2);
    await page.screenshot({ path: join(SHOTS, "e2e_desk.png"), fullPage: false });
    const chatText = await page.textContent("#agent-app");
    const reference = /\b(KR-\d{6}-\d{4})\b/.exec(chatText)?.[1] || null;
    console.log(`Window says: ${windowText.replace(/\s+/g, " ").slice(0, 300)}`);
    console.log(`Desk answer: ${desk.slice(0, 300)}`);
    console.log(`Reference shown to the visitor in the chat: ${reference}`);
    const seenByModels = ["Test Visitor", "visitor@example.com", reference].filter((secret) => secret && router.bodies.some((body) => body.includes(secret)));
    console.log(`Model requests: ${router.bodies.length}. Name, email or reference in any of them: ${seenByModels.length ? seenByModels.join(", ") : "none"}`);

    // 3. The town's own page now lists the request in its demo inbox.
    const town = await context.newPage();
    await town.goto(new URL("#desk", new URL(".", kiriyama.network)).href, { waitUntil: "networkidle" });
    const inbox = await town.textContent("#desk-inbox-list");
    await town.screenshot({ path: join(SHOTS, "e2e_town_inbox.png"), fullPage: false });
    console.log(`Town inbox: ${inbox.replace(/\s+/g, " ").slice(0, 300)}`);
    console.log(`Agents that ran: ${router.calls.join(", ")}`);
    console.log(`Requests that tried to leave this computer: ${outside.length ? outside.join(", ") : "none"}`);
    console.log(problems.length ? problems.join("\n") : "No page errors.");
    await browser.close();
  }

  /**
   * Type a test key, as a visitor would. It goes only to the scripted router here.
   *
   * :param page: The page.
   */
  async enterTestKey(page) {
    const details = page.locator("details", { hasText: "AI model settings" }).first();
    if (!(await details.evaluate((element) => element.open))) {
      await details.locator("summary").first().click();
    }
    await page.fill("input[placeholder='Paste your API key']", "local-test-key-not-real");
    await page.click("#ns-apply");
    await page.waitForTimeout(800);
  }

  /**
   * Send a message in the chat.
   *
   * :param page: The page.
   * :param text: The message.
   */
  async send(page, text) {
    await page.fill("#agent-app input[placeholder='Type a request…'], #agent-app textarea", text);
    await page.click("#agent-app button:has-text('Send')");
  }

  /**
   * Allow the next consent cards as they appear.
   *
   * :param page: The page.
   * :param count: How many cards to allow.
   * :return: Each card's title and request line.
   */
  async answerCards(page, count) {
    const seen = [];
    for (let index = 0; index < count; index += 1) {
      const card = page.locator(".ns-consent:not(.ns-action-window):has([data-d=allow])").first();
      await card.waitFor({ timeout: 30000 });
      seen.push({
        title: (await card.locator(".ns-consent-title").textContent()).trim(),
        request: (await card.locator(".ns-consent-req").textContent().catch(() => "")).trim(),
      });
      await card.locator("[data-d=allow]").click();
    }
    return seen;
  }

  /**
   * Wait for the chat's newest answer that matches.
   *
   * :param page: The page.
   * :param pattern: What the answer contains.
   * :param nth: Which match to wait for, counting from 1.
   * :return: Its text.
   */
  async lastAnswer(page, pattern, nth = 1) {
    await page.waitForFunction(([source, flags, n]) => {
      const text = document.querySelector("#agent-app")?.textContent || "";
      return (text.match(new RegExp(source, `${flags}g`)) || []).length >= n;
    }, [pattern.source, pattern.flags, nth], { timeout: 60000 });
    const messages = await page.locator("#agent-app .ns-msg.bot").allTextContents();
    return messages.filter((text) => pattern.test(text)).at(-1) || "";
  }
}

const run = new ChatEndToEnd();
try {
  await run.main();
} catch (error) {
  console.log(`FAILED: ${error.message.split("\n")[0]}`);
  console.log(`Agents that ran: ${run.router?.calls.join(", ") || "none"}`);
  if (run.page) {
    await run.page.screenshot({ path: join(SHOTS, "e2e_failed.png") });
    console.log(`Chat: ${(await run.page.textContent("#agent-app")).replace(/\s+/g, " ").slice(0, 1500)}`);
    console.log(run.problems.join("\n"));
  }
  process.exitCode = 1;
  await run.browser?.close();
}
