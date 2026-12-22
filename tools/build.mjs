// Builds Engawa and its demo towns as static agentic sites.
//
//   node tools/build.mjs [--hub URL] [--towns URL] [--town ID=URL ...] [--kit URL]
//                        [--out FOLDER] [--skill SKILL_DIR]
//
// --hub is the address Engawa is served at. Each town is served at its own address, on its
// own origin, as real towns would be: the runtime tells partner sites apart by host, for
// its consent cards and its list of agents at work. --towns gives every town's address at
// once, with {id} for the town's id, such as https://{id}-demo.github.io/, and --town sets
// one town's address. The defaults serve every site from this machine:
//   Engawa http://127.0.0.1:8080/   towns http://localhost:8081/, :8082/ and :8083/
// SKILL_DIR is the agentify-website skill of github.com/cognizant-ai-labs/agentic-web: its
// runtime is copied unchanged, and its build_network.mjs turns each .hocon into the
// published .network.json. --kit is where the town kit's source is published.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { TownRender } from "./render-town.mjs";
import { houseSvg, crestSvg, engawaMarkSvg } from "./art.mjs";
import { emptyHouses, movingParts, tallScene, viewLayers, wideScene } from "./print/scenes.mjs";
import { catPicture, familyPicture, veranda } from "./print/veranda.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const TOWN_IDS = ["kiriyama-town", "shiomi-city", "yukino-village"];

/**
 * Builds every site into one output folder.
 */
class SiteBuild {
  /**
   * :param options: hub, towns, out and skill, from the command line.
   */
  constructor(options) {
    this.hub = new URL(options.hub);
    this.townUrls = options.townUrls;
    this.out = options.out;
    this.skill = options.skill;
    this.kitUrl = options.kit;
  }

  /**
   * Build all the sites, then check each network.
   */
  async run() {
    rmSync(this.out, { recursive: true, force: true });
    const towns = [];
    for (const id of TOWN_IDS) {
      const { TOWN } = await import(pathToFileURL(join(SRC, "towns", id, "town-data.js")).href);
      towns.push(TOWN);
    }
    for (const town of towns) {
      this.buildTown(town);
    }
    if (existsSync(join(SRC, "hub", "engawa.hocon"))) {
      await this.buildHub(towns);
    }
    // GitHub Pages runs Jekyll unless a site's root has .nojekyll, and Jekyll leaves out
    // folders that start with a dot, such as .well-known.
    for (const root of ["hub", "towns", ...towns.map((town) => join("towns", town.id))]) {
      if (existsSync(join(this.out, root))) {
        writeFileSync(join(this.out, root, ".nojekyll"), "");
      }
    }
    console.log(`Built Engawa at ${this.hub.href} into ${this.out}`);
    for (const town of towns) {
      console.log(`  ${town.name} at ${this.townUrl(town).href}`);
    }
  }

  /**
   * The address of one town's site.
   *
   * :param town: The town's data.
   * :return: The URL.
   */
  townUrl(town) {
    if (!this.townUrls[town.id]) {
      throw new Error(`No address for ${town.id}: pass --towns or --town ${town.id}=URL`);
    }
    return new URL(this.townUrls[town.id]);
  }

  /**
   * The front agent's name for a town, such as "kiriyama_desk".
   *
   * :param town: The town's data.
   * :return: The name.
   */
  static frontName(town) {
    return `${town.id.split("-")[0]}_desk`;
  }

  /**
   * A town's network name, such as "kiriyama_akiya_desk". Each town has its own, because
   * a calling site names its partner tool after the network URL's last part.
   *
   * :param town: The town's data.
   * :return: The name.
   */
  static networkName(town) {
    return `${town.id.split("-")[0]}_akiya_desk`;
  }

  /**
   * The house a town's sample questions name: the first available house within 2 km of
   * a school.
   *
   * :param town: The town's data.
   * :return: The house id.
   */
  static sampleHouse(town) {
    const house = town.houses.find((item) => item.status === "available" && item.schoolKm <= 2 && !item.hazards.length);
    return (house || town.houses[0]).id;
  }

  /**
   * Build one town's site.
   *
   * :param town: The town's data.
   */
  buildTown(town) {
    const dir = join(this.out, "towns", town.id);
    mkdirSync(join(dir, "js"), { recursive: true });
    mkdirSync(join(dir, "bridge"), { recursive: true });
    mkdirSync(join(dir, "img"), { recursive: true });
    cpSync(join(this.skill, "runtime"), join(dir, "runtime"), { recursive: true });
    cpSync(join(SRC, "shared", "fonts"), join(dir, "fonts"), { recursive: true });
    for (const name of readdirSync(join(SRC, "town-kit", "js"))) {
      cpSync(join(SRC, "town-kit", "js", name), join(dir, "js", name));
    }
    cpSync(join(SRC, "shared", "js", "format.js"), join(dir, "js", "format.js"));
    cpSync(join(SRC, "towns", town.id, "town-data.js"), join(dir, "js", "town-data.js"));
    cpSync(join(SRC, "town-kit", "site-actions.js"), join(dir, "site-actions.js"));
    cpSync(join(SRC, "town-kit", "site.js"), join(dir, "site.js"));
    cpSync(join(SRC, "town-kit", "bridge", "bridge-actions.js"), join(dir, "bridge", "bridge-actions.js"));
    const consult = readFileSync(join(SRC, "town-kit", "bridge", "consult-window.js"), "utf8");
    writeFileSync(join(dir, "bridge", "consult-window.js"), consult.replaceAll("__ENGAWA_ORIGIN__", this.hub.origin));
    writeFileSync(join(dir, "styles.css"), SiteBuild.styles(town.theme, ["base.css", "layout.css"], join(SRC, "town-kit", "town.css")));
    writeFileSync(join(dir, "favicon.svg"), crestSvg(town));
    writeFileSync(join(dir, "img", "hero.svg"), wideScene(town.landscape));
    for (const house of town.houses) {
      writeFileSync(join(dir, "img", `house-${house.id}.svg`), houseSvg(house, town.landscape));
    }
    const page = TownRender.page(town, { hub: this.hub.href, kit: this.kitUrl });
    writeFileSync(join(dir, "index.html"), SiteBuild.withPolicy(page, SiteBuild.policy([])));
    const hocon = readFileSync(join(SRC, "town-kit", "akiya_desk.hocon"), "utf8")
      .replaceAll("__TOWN_NAME__", town.name)
      .replaceAll("__FRONT__", SiteBuild.frontName(town))
      .replaceAll("__REQUESTS__", `${SiteBuild.frontName(town)}_requests`)
      .replaceAll("__SAMPLE_HOUSE__", SiteBuild.sampleHouse(town));
    const network = SiteBuild.networkName(town);
    writeFileSync(join(dir, `${network}.hocon`), hocon);
    const sampleQueries = SiteBuild.sampleQueries(hocon);
    writeFileSync(join(dir, "agent-manifest.json"), `${JSON.stringify(SiteBuild.townManifest(town, sampleQueries), null, 2)}\n`);
    writeFileSync(join(dir, "links.json"), `${JSON.stringify({ version: 1, networks: { [network]: {} } }, null, 2)}\n`);
    this.buildNetwork(dir, network);
    SiteBuild.copyTests(dir, "town.test.mjs", { id: town.id, network: network, page: this.townUrl(town).href, hubOrigin: this.hub.origin });
  }

  /**
   * Copy a site's tests, the test stand-ins and the site's facts for the tests.
   *
   * :param dir: The site's folder.
   * :param name: The test file in src/tests.
   * :param site: The facts the tests read from tests/site.json.
   */
  static copyTests(dir, name, site) {
    mkdirSync(join(dir, "tests"), { recursive: true });
    for (const file of readdirSync(join(SRC, "tests"))) {
      if (file === name || !file.endsWith(".test.mjs")) {
        cpSync(join(SRC, "tests", file), join(dir, "tests", file));
      }
    }
    writeFileSync(join(dir, "tests", "site.json"), `${JSON.stringify(site, null, 2)}\n`);
  }

  /**
   * Build Engawa's site.
   *
   * :param towns: The towns' data.
   */
  async buildHub(towns) {
    const { HubRender } = await import("./render-hub.mjs");
    const dir = join(this.out, "hub");
    mkdirSync(join(dir, "js"), { recursive: true });
    mkdirSync(join(dir, "bridge"), { recursive: true });
    mkdirSync(join(dir, "img"), { recursive: true });
    cpSync(join(this.skill, "runtime"), join(dir, "runtime"), { recursive: true });
    cpSync(join(SRC, "shared", "fonts"), join(dir, "fonts"), { recursive: true });
    for (const name of readdirSync(join(SRC, "hub", "js"))) {
      cpSync(join(SRC, "hub", "js", name), join(dir, "js", name));
    }
    cpSync(join(SRC, "shared", "js", "format.js"), join(dir, "js", "format.js"));
    cpSync(join(SRC, "hub", "site-actions.js"), join(dir, "site-actions.js"));
    cpSync(join(SRC, "hub", "site.js"), join(dir, "site.js"));
    cpSync(join(SRC, "hub", "bridge", "bridge-actions.js"), join(dir, "bridge", "bridge-actions.js"));
    const directory = towns.map((town) => SiteBuild.directoryEntry(town, this.townUrl(town)));
    writeFileSync(join(dir, "js", "town-directory.js"), SiteBuild.directoryModule(directory));
    writeFileSync(join(dir, "styles.css"), SiteBuild.styles({ accent: "#D42A05", accentDark: "#A82000", tint: "#FFE9DF", sky: "#7FD4F2" }, ["base.css", "layout.css"], join(SRC, "hub", "hub.css")));
    writeFileSync(join(dir, "favicon.svg"), engawaMarkSvg());
    for (const [name, picture] of Object.entries({ ...viewLayers(), veranda: veranda() })) {
      writeFileSync(join(dir, "img", `view-${name}.svg`), picture);
    }
    for (const [name, picture] of Object.entries({ ...movingParts(), houses: emptyHouses(), cat: catPicture(), family: familyPicture() })) {
      writeFileSync(join(dir, "img", `${name}.svg`), picture);
    }
    for (const town of towns) {
      writeFileSync(join(dir, "img", `tall-${town.id}.svg`), tallScene(town.landscape));
      writeFileSync(join(dir, "img", `wide-${town.id}.svg`), wideScene(town.landscape));
    }
    const page = HubRender.page(directory, { kit: this.kitUrl });
    const townOrigins = [...new Set(directory.map((entry) => new URL(entry.site).origin))];
    writeFileSync(join(dir, "index.html"), SiteBuild.withPolicy(page, SiteBuild.policy(townOrigins)));
    let hocon = readFileSync(join(SRC, "hub", "engawa.hocon"), "utf8");
    hocon = hocon
      .replaceAll("__TOWN_NETWORKS__", directory.map((entry) => JSON.stringify(entry.network)).join(",\n                "))
      .replaceAll("__LINK_LABELS__", directory.map((entry) => `${JSON.stringify(entry.network)}: ${JSON.stringify(`${entry.name} (fictional demo town)`)}`).join(",\n        "))
      .replaceAll("__TOWN_TOOLS__", directory.map((entry) => `${entry.tool} (${entry.name})`).join(", "));
    writeFileSync(join(dir, "engawa.hocon"), hocon);
    const manifest = SiteBuild.hubManifest(SiteBuild.sampleQueries(hocon), townOrigins);
    writeFileSync(join(dir, "agent-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    writeFileSync(join(dir, "links.json"), `${JSON.stringify({ version: 1, networks: { engawa: {} } }, null, 2)}\n`);
    this.buildNetwork(dir, "engawa");
    SiteBuild.copyTests(dir, "hub.test.mjs", {
      network: "engawa",
      page: this.hub.href,
      towns: directory.map((entry) => ({ id: entry.id, name: entry.name, network: entry.network, tool: entry.tool, origin: new URL(entry.site).origin })),
    });
  }

  /**
   * One town's entry in Engawa's directory.
   *
   * :param town: The town's data.
   * :param site: The town's site URL.
   * :return: The entry.
   */
  static directoryEntry(town, site) {
    const network = new URL(SiteBuild.networkName(town), site).href;
    return {
      id: town.id,
      name: town.name,
      nameJa: town.nameJa,
      kind: town.kind,
      kindJa: town.kindJa,
      landscape: town.landscape,
      tagline: town.tagline,
      population: town.population,
      fromTokyo: town.fromTokyo,
      theme: town.theme,
      deskName: town.desk.name,
      site: site.href,
      network: network,
      bridge: new URL("bridge/action-bridge.html", site).href,
      tool: SiteBuild.safeName(new URL(network).pathname.replace(/^\//, "")),
    };
  }

  /**
   * The partner tool name the runtime gives a network URL's path, as runtime/runner.js
   * does with safeName.
   *
   * :param text: The path without its leading slash.
   * :return: The name.
   */
  static safeName(text) {
    return text.replace(/[^A-Za-z0-9_-]/g, "_").replace(/-/g, "_").slice(0, 60);
  }

  /**
   * Write Engawa's town directory as a module.
   *
   * :param directory: The entries.
   * :return: The module's text.
   */
  static directoryModule(directory) {
    return `// Written by tools/build.mjs: the towns Engawa knows, where their sites are, and the
// partner tool name each town's network gets in Engawa's chat.
export const TOWNS = ${JSON.stringify(directory, null, 2)};
`;
  }

  /**
   * Put a site's colours in front of the shared and site stylesheets.
   *
   * :param theme: accent, accentDark, tint and sky, and for a town heroFocus.
   * :param shared: The shared stylesheets' names in src/shared.
   * :param own: The site's own stylesheet.
   * :return: The whole stylesheet.
   */
  static styles(theme, shared, own) {
    const vars = `:root {\n  --accent: ${theme.accent};\n  --accent-dark: ${theme.accentDark};\n  --tint: ${theme.tint};\n  --sky: ${theme.sky};\n${theme.heroFocus ? `  --hero-focus: ${theme.heroFocus};\n` : ""}}\n\n`;
    const parts = shared.map((name) => readFileSync(join(SRC, "shared", name), "utf8"));
    return vars + parts.join("\n") + "\n" + readFileSync(own, "utf8");
  }

  /**
   * The page's Content-Security-Policy: only this site's own scripts, styles, fonts and
   * images; connections only over HTTPS (the visitor's AI provider) and to the partner
   * sites; frames only for the partner sites' bridges; Trusted Types for any HTML.
   *
   * :param partners: The partner origins.
   * :return: The policy.
   */
  static policy(partners) {
    const extra = partners.length ? ` ${partners.join(" ")}` : "";
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      `connect-src 'self' https:${extra}`,
      `frame-src 'self'${extra}`,
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "require-trusted-types-for 'script'",
      "trusted-types agentify-website",
    ].join("; ");
  }

  /**
   * Add the policy to a page's head.
   *
   * :param page: The page.
   * :param policy: The policy.
   * :return: The page with the policy.
   */
  static withPolicy(page, policy) {
    return page.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${policy}">`);
  }

  /**
   * Read metadata.sample_queries from a .hocon, which the manifest repeats.
   *
   * :param hocon: The .hocon text.
   * :return: The queries.
   */
  static sampleQueries(hocon) {
    const block = /"sample_queries":\s*\[([\s\S]*?)\]/.exec(hocon);
    return JSON.parse(`[${block[1]}]`);
  }

  /**
   * A town's agent-manifest.json.
   *
   * :param town: The town's data.
   * :param sampleQueries: The network's sample queries.
   * :return: The manifest.
   */
  static townManifest(town, sampleQueries) {
    const front = SiteBuild.frontName(town);
    const network = SiteBuild.networkName(town);
    return {
      brand: `${town.name} Desk Assistant`,
      networks: [
        {
          name: network,
          front_man: front,
          hocon: `./${network}.network.json`,
          description: `${town.name}'s relocation desk, a fictional demo town: houses for sale, the town's support rules run for your household, and the desk's form.`,
          tags: ["agentified-website", "akiya", "relocation", "japan", "engawa-town-kit"],
          sample_queries: sampleQueries,
        },
      ],
      llm_router: {
        base_url: "https://api.otari.ai/api/v1",
        mock: false,
        byok_router: "https://api.otari.ai/api/v1",
      },
      allowed_peers: [],
      peer_policy: {
        mode: "closed",
        deny_origins: [],
        note: "Local agents and page-local actions only. Other sites may call this network: its bridge shares the town's public reads with every site and opens the town's own window for a consultation request from Engawa.",
      },
      agent_mcp: {
        protocol: "nsdeploy-agent-mcp/v1",
        network: network,
        front_man: front,
        available: false,
        reason: "This is a static bundle; a public MCP facade requires an application host.",
      },
      theme: { primary: town.theme.accent },
      linking: {
        protocol: "nsdeploy-link/v1",
        exports: [{ network: network, front_man: front, aliases: [network, front], url: network }],
        imports: [],
        link_updates: { mode: "browser-local" },
      },
      deployment: {
        mode: "static",
        self_contained_runtime: true,
        browser_mock: false,
        direct_byok: true,
        direct_mcp_requires_cors: true,
        public_mcp_facade: false,
      },
      actions: {
        version: 1,
        module: "./site-actions.js",
        bridge: "./bridge/action-bridge.html",
        agentTools: ["get_town_guide", "find_houses", "estimate_support", "prepare_consultation", "request_consultation"],
      },
    };
  }

  /**
   * Engawa's agent-manifest.json.
   *
   * :param sampleQueries: The network's sample queries.
   * :param townOrigins: The towns' origins.
   * :return: The manifest.
   */
  static hubManifest(sampleQueries, townOrigins) {
    return {
      brand: "Engawa",
      networks: [
        {
          name: "engawa",
          front_man: "engawa_guide",
          hocon: "./engawa.network.json",
          description: "Engawa compares Japan's towns for your household before you give any of them your name: each town's own assistant answers from its own published rules.",
          tags: ["agentified-website", "akiya", "relocation", "japan", "privacy"],
          sample_queries: sampleQueries,
        },
      ],
      llm_router: {
        base_url: "https://api.otari.ai/api/v1",
        mock: false,
        byok_router: "https://api.otari.ai/api/v1",
      },
      allowed_peers: townOrigins,
      peer_policy: {
        mode: "closed",
        deny_origins: [],
        note: "Engawa calls only the town sites in allowed_peers, each time after the visitor agrees on a card that shows the request. Towns get the household's facts in that request, never names or contacts.",
      },
      agent_mcp: {
        protocol: "nsdeploy-agent-mcp/v1",
        network: "engawa",
        front_man: "engawa_guide",
        available: false,
        reason: "This is a static bundle; a public MCP facade requires an application host.",
      },
      theme: { primary: "#D42A05" },
      linking: {
        protocol: "nsdeploy-link/v1",
        exports: [{ network: "engawa", front_man: "engawa_guide", aliases: ["engawa", "engawa_guide"], url: "engawa" }],
        imports: [],
        link_updates: { mode: "browser-local" },
      },
      deployment: {
        mode: "static",
        self_contained_runtime: true,
        browser_mock: false,
        direct_byok: true,
        direct_mcp_requires_cors: true,
        public_mcp_facade: false,
      },
      actions: {
        version: 1,
        module: "./site-actions.js",
        bridge: "./bridge/action-bridge.html",
        agentTools: ["get_household", "set_household", "list_towns"],
      },
    };
  }

  /**
   * Turn a site's .hocon into its .network.json with the skill's build, and check it.
   *
   * :param dir: The site's folder.
   * :param network: The network's name.
   */
  buildNetwork(dir, network) {
    const script = join(this.skill, "scripts", "build_network.mjs");
    execFileSync("node", [script, join(dir, `${network}.hocon`), "--manifest", join(dir, "agent-manifest.json")], { stdio: "inherit" });
  }
}

/**
 * Read the command line.
 *
 * :param argv: The arguments after the script.
 * :return: The options, with townUrls: each town's address by its id.
 */
function readOptions(argv) {
  const options = {
    hub: "http://127.0.0.1:8080/",
    out: join(ROOT, "dist", "local"),
    // A clone of github.com/cognizant-ai-labs/agentic-web next to this repository.
    skill: process.env.SKILL_DIR || join(ROOT, "..", "agentic-web", "skills", "agentify-website"),
    kit: "https://github.com/cognizant-ai-labs/agentic-web",
  };
  // Each town on its own port of this machine: its own origin, as on the web.
  const townUrls = Object.fromEntries(TOWN_IDS.map((id, index) => [id, `http://localhost:${8081 + index}/`]));
  const withSlash = (url) => (url.endsWith("/") ? url : `${url}/`);
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index].replace(/^--/, "");
    const value = argv[index + 1];
    if (value === undefined) {
      throw new Error(`${argv[index]} needs a value`);
    }
    if (key === "towns") {
      for (const id of TOWN_IDS) {
        townUrls[id] = value.includes("{id}") ? withSlash(value.replaceAll("{id}", id)) : new URL(`${id}/`, withSlash(value)).href;
      }
    } else if (key === "town") {
      const [id, url] = value.split(/=(.*)/s);
      if (!TOWN_IDS.includes(id) || !url) {
        throw new Error(`--town takes ID=URL, with ID one of ${TOWN_IDS.join(", ")}`);
      }
      townUrls[id] = withSlash(url);
    } else if (key in options) {
      options[key] = value;
    } else {
      throw new Error(`Unknown option ${argv[index]}`);
    }
  }
  options.hub = withSlash(options.hub);
  options.townUrls = townUrls;
  const origins = [options.hub, ...Object.values(townUrls)].map((url) => new URL(url).origin);
  if (new Set(origins).size !== origins.length) {
    console.warn("Warning: Engawa and the towns should each have their own origin. The runtime tells partners apart by host.");
  }
  if (!existsSync(join(options.skill, "runtime"))) {
    throw new Error(`No runtime in ${options.skill}: clone https://github.com/cognizant-ai-labs/agentic-web next to this repository, or pass --skill with the agentify-website skill's folder.`);
  }
  return options;
}

await new SiteBuild(readOptions(process.argv.slice(2))).run();
