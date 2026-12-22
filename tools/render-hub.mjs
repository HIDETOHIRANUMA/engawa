// Writes Engawa's index.html. The towns come from the directory the build makes, so the
// page names exactly the towns the assistant and the compare form ask.
import { Html } from "./html.mjs";

/**
 * Renders Engawa's page.
 */
export class HubRender {
  /**
   * Make the whole page.
   *
   * :param towns: The directory entries.
   * :param links: kit (where the town kit is published).
   * :return: The HTML document.
   */
  static page(towns, links) {
    const h = Html.escape;
    const count = HubRender.countWord(towns.length);
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Engawa 縁側 · Ask the town before you give your name</title>
  <meta name="description" content="Engawa compares Japan's towns for your household before any of them learns who you are. Each town publishes its empty houses and its relocation support rules on its own agentic site, and your browser runs them.">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="styles.css">
  <script type="module" src="js/app.js"></script>
  <script type="module" src="site.js"></script>
</head>
<body class="hub">
  <a class="skip" href="#situation">Skip to the compare form</a>
  <header class="topbar">
    <div class="wrap topbar-row">
      <a class="brand" href="#top" aria-label="Engawa, top of the page">
        <img src="favicon.svg" alt="" width="34" height="34">
        <span class="wordmark-ja" lang="ja">縁側</span>
        <span class="wordmark">ENGAWA</span>
      </a>
      <nav class="topnav" aria-label="On this page">
        <a href="#situation">Compare</a>
        <a href="#how">How it works</a>
        <a href="#towns">Towns</a>
        <a href="#for-towns">For towns</a>
        <a href="#assistant" class="topnav-ask">Ask</a>
      </nav>
    </div>
  </header>

  <section class="hero" id="top" aria-labelledby="hero-title">
    <div class="hero-sky">
      <div class="wrap hero-copy">
        <p class="eyebrow">Empty houses and relocation support in Japan</p>
        <h1 id="hero-title">Ask the town before you give&nbsp;your&nbsp;name.</h1>
        <p class="tagline">Japan has 9 million empty houses, and every town has its own rules for helping people move in. Most ask for your name, address and ID before you see a single house. Engawa runs each town's published rules in your browser, so you can compare first and introduce yourself later.</p>
        <div class="hero-actions">
          <a class="button" href="#situation">Compare ${count} towns</a>
          <a class="button ghost" href="#how">How it works</a>
        </div>
      </div>
    </div>
    <div class="hero-view">
      <img src="img/panorama.svg" alt="The view from a wooden veranda: tea hills on the left, a bay with a lighthouse in the middle, snowy peaks on the right, a cup of green tea and a pair of sandals on the boards" width="1600" height="560">
    </div>
  </section>

  <nav class="wrap steps" aria-label="How Engawa works">
    <ol>
      <li><a href="#situation"><span class="step-num">1</span><span><strong>Your situation</strong><small>Stays in this browser</small></span></a></li>
      <li><a href="#situation"><span class="step-num">2</span><span><strong>Ask the towns</strong><small>Their own rules run here</small></span></a></li>
      <li><a href="#answers"><span class="step-num">3</span><span><strong>Compare</strong><small>What you'd pay, what you'd agree to</small></span></a></li>
      <li><a href="#how"><span class="step-num">4</span><span><strong>Open a town's door</strong><small>Your name goes to that town only</small></span></a></li>
    </ol>
  </nav>

  <main>
    <section class="section wrap" id="situation" aria-labelledby="situation-title">
      <div class="section-head">
        <p class="eyebrow">Steps 1 to 3</p>
        <h2 id="situation-title">Your household, on the engawa</h2>
        <p class="lead">An engawa is the wooden veranda of a Japanese house: neighbours sit there and talk before anyone is invited in. Tell Engawa about your household here. It stays in this browser.</p>
      </div>
      <div class="bench">
        <form id="household-form" class="card household" novalidate>
          <div class="field-pair">
            <div class="field">
              <label for="h-adults">Adults moving</label>
              <select id="h-adults" name="adults">
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
            </div>
            <div class="field">
              <label for="h-children">Children's ages</label>
              <input id="h-children" name="children" inputmode="numeric" autocomplete="off" placeholder="such as 3, 7">
            </div>
          </div>
          <div class="field">
            <label for="h-years">Years in Tokyo's 23 wards</label>
            <input id="h-years" name="years" type="number" min="0" max="10" aria-describedby="h-years-help">
            <p class="field-help" id="h-years-help">Of the last 10 years, living or commuting there.</p>
          </div>
          <label class="check"><input type="checkbox" name="lastYear"> <span>Including the whole year just before the move</span></label>
          <fieldset class="field">
            <legend>Work after the move</legend>
            <div class="choice-row">
              <label><input type="radio" name="work" value="local_job"> Take a local job</label>
              <label><input type="radio" name="work" value="remote_only"> Keep our jobs, remotely</label>
              <label><input type="radio" name="work" value="startup"> Start a business</label>
              <label><input type="radio" name="work" value="undecided"> Not decided</label>
            </div>
          </fieldset>
          <div class="field-triple">
            <div class="field">
              <label for="h-budget">Budget</label>
              <select id="h-budget" name="budget" aria-describedby="h-budget-help">
${[4, 5, 6, 8, 10, 12, 15, 20].map((million) => `                <option value="${million * 1000000}">¥${million}M</option>`).join("\n")}
              </select>
            </div>
            <div class="field">
              <label for="h-school">School within</label>
              <select id="h-school" name="school">
${[1, 2, 3, 5, 10].map((km) => `                <option value="${km}">${km} km</option>`).join("\n")}
              </select>
            </div>
            <div class="field">
              <label for="h-rooms">Rooms</label>
              <select id="h-rooms" name="rooms">
${[2, 3, 4, 5].map((rooms) => `                <option value="${rooms}">${rooms}+</option>`).join("\n")}
              </select>
            </div>
            <p class="field-help" id="h-budget-help">Budget is the house price plus repairs.</p>
          </div>
          <fieldset class="field">
            <legend>Must have</legend>
            <div class="choice-row">
              <label><input type="checkbox" name="needs" value="garden"> Garden</label>
              <label><input type="checkbox" name="needs" value="parking"> Parking</label>
              <label><input type="checkbox" name="needs" value="outside_hazard_zones"> Outside hazard zones</label>
            </div>
          </fieldset>
          <p id="household-problem" class="notice" role="alert" hidden></p>
          <div class="sees">
            <p class="sees-title">What a town will see</p>
            <p class="sees-line" id="request-preview"></p>
            <p class="sees-count" id="request-count"></p>
            <p class="sees-left" id="request-left-out" hidden></p>
            <ul class="sees-list">
              <li class="yes">Household, children's ages, years in Tokyo, work plan, budget, needs</li>
              <li class="no">Never your name, email, phone, address or employer</li>
            </ul>
          </div>
          <div class="ask-row">
            <button id="ask-towns" class="primary" type="submit">Ask the ${count} towns</button>
            <button type="button" id="sample-household" class="secondary small">Use the sample family</button>
          </div>
          <p class="fineprint">No AI key needed here: each town's code loads from its own site and runs in this tab. Nothing about your household leaves this tab.</p>
        </form>

        <div id="answers" class="answers" aria-labelledby="answers-title">
          <div class="answers-head">
            <h3 id="answers-title">What each town says</h3>
            <p id="answers-note" class="fineprint" aria-live="polite">Not asked yet. Press "Ask the ${count} towns".</p>
          </div>
          <div class="town-cards">
${towns.map((town) => HubRender.townCard(town)).join("\n")}
          </div>
          <div id="compare-table" class="table-wrap compare-wrap"></div>
        </div>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="assistant-heading">
      <div id="assistant" class="assistant card assistant-card">
        <div class="assistant-intro">
          <div>
            <p class="eyebrow">Or ask in your own words</p>
            <h2 id="assistant-heading">Ask Engawa</h2>
            <p>With your own AI key, two agents work for you. The guide talks with you and keeps your household on the form. The envoy is the only one that talks to towns, and it sends them only the line under "What a town will see".</p>
          </div>
          <ul class="promises">
            <li><strong>You allow each town first.</strong> A card shows exactly what will be sent.</li>
            <li><strong>Each town's assistant runs in this tab,</strong> on your key. The town's site only serves files.</li>
            <li><strong>Your name goes in the town's own window,</strong> on its own site, only when you send. The chat shows you the desk's reference; no agent sees it.</li>
          </ul>
        </div>
        <p class="assistant-note">Your messages and this page's data go to the AI provider you choose in the settings below, and so do the towns' assistants' calls. You confirm anything that cannot be undone before it happens.</p>
        <p id="assistant-status" role="status">Connecting the assistant… If this message stays, the assistant could not load. You can still use the page directly.</p>
        <div id="agent-app">
          <div data-ns-slot="header"></div>
          <div class="assistant-panels">
            <div data-ns-slot="chat"></div>
            <div data-ns-slot="agents"></div>
          </div>
          <div data-ns-slot="settings"></div>
        </div>
      </div>
    </section>

    <section class="section wrap" id="how" aria-labelledby="how-title">
      <div class="section-head">
        <p class="eyebrow">How it works</p>
        <h2 id="how-title">The towns' code comes to you. You go to a town only when you choose.</h2>
      </div>
${HubRender.diagram(towns)}
      <ol class="how-grid">
        <li class="how-card">
          <span class="step-num">1</span>
          <h3>Each town publishes</h3>
          <p>Its akiya bank and its support rules, as data and code, on its own site, with an agent network that answers from them. Static files: no server, no database, no AI bill for the town.</p>
        </li>
        <li class="how-card">
          <span class="step-num">2</span>
          <h3>Your browser runs them</h3>
          <p>Engawa loads each town's bridge from the town's own site in a hidden frame and asks it what fits. With your AI key, Engawa's envoy asks each town's own assistant, which runs here too, after you allow it.</p>
        </li>
        <li class="how-card">
          <span class="step-num">3</span>
          <h3>You open one door</h3>
          <p>When you are ready, the town's own window opens on the town's own site. You check what it will get, type your details there, and send them to that one town.</p>
        </li>
      </ol>
    </section>

    <section class="section wrap" id="towns" aria-labelledby="towns-title">
      <div class="section-head">
        <p class="eyebrow">The towns</p>
        <h2 id="towns-title">${HubRender.capital(count)} demo towns, ${count} ways of living</h2>
        <p class="lead">They are fictional, so their houses and numbers are made up. Their rules follow Japan's real relocation support for 2026, which each town sets in its own way.</p>
      </div>
      <div class="town-tiles">
${towns.map((town) => HubRender.townTile(town)).join("\n")}
      </div>
    </section>

    <section class="section wrap" id="for-towns" aria-labelledby="for-towns-title">
      <div class="for-towns card">
        <div>
          <p class="eyebrow">For towns</p>
          <h2 id="for-towns-title">Publish your town as one file of data</h2>
          <p class="lead">1,134 of Japan's 1,788 local governments already list empty houses on the national akiya bank. The Engawa town kit turns a town's listings and rules into its own agentic site: change one file, host it anywhere static, and any assistant a family trusts can ask you.</p>
          <ul class="kit-list">
            <li>Houses, programmes and conditions in <code>town-data.js</code></li>
            <li>The rules engine, the estimate form and the desk form, ready to use</li>
            <li>An agent network that answers from your own data, on the visitor's key</li>
            <li>Requests arrive through your own window, never through a middleman</li>
          </ul>
          <a class="button ghost" href="${h(links.kit)}">Get the town kit</a>
        </div>
        <pre class="code" aria-label="Part of a town's town-data.js"><code>${h(HubRender.CODE_SAMPLE)}</code></pre>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="wrap footer-row">
      <div>
        <p class="footer-name"><span lang="ja">縁側</span> Engawa</p>
        <p class="fineprint">Kiriyama Town, Shiomi City and Yukino Village are fictional demo towns. Facts about Japan: 9.0 million empty houses, 13.8% of all homes (Statistics Bureau of Japan, 2023 Housing and Land Survey, first results); akiya bank listings by 1,134 of 1,788 local governments (Ministry of Land, Infrastructure, Transport and Tourism, end of February 2026); relocation support of up to 1 million yen per household and up to 1 million yen per child, set by each town (Cabinet Office, FY2026).</p>
      </div>
      <ul class="footer-links">
        <li><a href="agent-manifest.json">Agent manifest</a></li>
        <li><a href="engawa.network.json">Agent network</a></li>
        <li><a href="https://github.com/cognizant-ai-labs/agentic-web">The agentic web spec</a></li>
        <li><a href="${h(links.kit)}">Source and town kit</a></li>
      </ul>
    </div>
  </footer>
</body>
</html>
`;
  }

  /**
   * Part of a town's data, for the "For towns" section.
   */
  /**
   * A small count in words, as the page's headings say it, such as "three".
   *
   * :param n: The count.
   * :return: The word, or the number itself from 13 on.
   */
  static countWord(n) {
    const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
    return words[n] || String(n);
  }

  /**
   * The text with its first letter in capitals.
   *
   * :param text: The text.
   * :return: The text, capitalised.
   */
  static capital(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  static CODE_SAMPLE = `// town-data.js: one file per town
programs: [{
  id: "relocation_grant",
  name: "Relocation grant",
  amount: { kind: "household", household: 1000000,
            single: 600000, perChildUnder18: 1000000 },
  conditions: [
    { fact: "yearsIn23Wards", op: ">=", value: 5 },
    { fact: "livedThereLastYear", op: "==", value: true },
    { fact: "work", op: "in", value: ["local_job", "startup"] },
  ],
  obligations: "Live here for 5 years. Leave within 3 years
    and you repay all of it; within 5 years, half.",
}],
houses: [{ id: "KR-18", priceYen: 3500000,
           repairsYen: 2100000, schoolKm: 0.6, ... }]`;

  /**
   * One town's answer card in the compare area.
   *
   * :param town: The directory entry.
   * :return: The HTML.
   */
  static townCard(town) {
    const h = Html.escape;
    return `            <article class="town-card" data-town="${h(town.id)}" style="--town-accent: ${h(town.theme.accent)}; --town-dark: ${h(town.theme.accentDark)}; --town-tint: ${h(town.theme.tint)}">
              <header class="town-card-head">
                <img src="img/crest-${h(town.id)}.svg" alt="" width="40" height="40">
                <div>
                  <h4>${h(town.name)}</h4>
                  <p lang="ja">${h(town.nameJa)}</p>
                </div>
              </header>
              <div class="town-answer" data-town-answer="${h(town.id)}"></div>
              <a class="town-site" href="${h(town.site)}" target="_blank" rel="noopener">Visit ${h(town.name)}'s own site ↗</a>
            </article>`;
  }

  /**
   * One town's tile in the towns section.
   *
   * :param town: The directory entry.
   * :return: The HTML.
   */
  static townTile(town) {
    const h = Html.escape;
    return `        <a class="town-tile" href="${h(town.site)}" style="--town-accent: ${h(town.theme.accent)}; --town-dark: ${h(town.theme.accentDark)}; --town-tint: ${h(town.theme.tint)}">
          <img src="img/town-${h(town.id)}.svg" alt="" width="1600" height="360">
          <span class="town-tile-body">
            <span class="town-tile-name">${h(town.name)} <span lang="ja">${h(town.nameJa)}</span></span>
            <span class="town-tile-kind">${h(town.kind)} · ${Html.number(town.population)} people</span>
            <span class="town-tile-line">${h(town.tagline)}</span>
            <span class="town-tile-trip">${h(town.fromTokyo)}</span>
          </span>
        </a>`;
  }

  /**
   * The diagram of who runs what: the visitor's tab in the middle, the towns' sites
   * around it, code coming in and nothing going out.
   *
   * :param towns: The directory entries.
   * :return: The HTML with an inline SVG.
   */
  static diagram(towns) {
    const h = Html.escape;
    const W = 1100;
    const H = 340;
    const tab = { x: 60, y: 40, w: 400, h: 200 };
    let rows = "";
    towns.forEach((town, index) => {
      const y = 40 + index * 92;
      const x = 700;
      rows += `<g>
  <rect x="${x}" y="${y}" width="340" height="72" rx="14" fill="#FFFFFF" stroke="${h(town.theme.accent)}" stroke-width="2"/>
  <circle cx="${x + 36}" cy="${y + 36}" r="16" fill="${h(town.theme.accent)}"/>
  <text x="${x + 64}" y="${y + 31}" font-size="17" font-weight="700" fill="#1D2521">${h(town.name)}'s site</text>
  <text x="${x + 64}" y="${y + 53}" font-size="14" fill="#56615B">houses + rules + its own assistant</text>
  <path d="M${x - 10},${y + 30} L${tab.x + tab.w + 14},${tab.y + 60 + index * 40}" stroke="#2E7A4E" stroke-width="2.5" fill="none" marker-end="url(#arrowIn)"/>
</g>`;
    });
    return `      <figure class="diagram">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="diagram-title diagram-desc">
          <title id="diagram-title">Who runs what</title>
          <desc id="diagram-desc">Each town's site sends its code and rules to the visitor's browser tab, where Engawa runs them. Nothing about the visitor goes to a town until the visitor opens that town's own window.</desc>
          <defs>
            <marker id="arrowIn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#2E7A4E"/></marker>
          </defs>
          <rect x="${tab.x}" y="${tab.y}" width="${tab.w}" height="${tab.h}" rx="18" fill="#FBEFE6" stroke="#B4532A" stroke-width="2.5"/>
          <rect x="${tab.x}" y="${tab.y}" width="${tab.w}" height="38" rx="18" fill="#B4532A"/>
          <rect x="${tab.x}" y="${tab.y + 20}" width="${tab.w}" height="18" fill="#B4532A"/>
          <circle cx="${tab.x + 22}" cy="${tab.y + 19}" r="5" fill="#FFFFFF" opacity=".8"/><circle cx="${tab.x + 38}" cy="${tab.y + 19}" r="5" fill="#FFFFFF" opacity=".6"/><circle cx="${tab.x + 54}" cy="${tab.y + 19}" r="5" fill="#FFFFFF" opacity=".4"/>
          <text x="${tab.x + 76}" y="${tab.y + 25}" font-size="15" font-weight="700" fill="#FFFFFF">Your browser tab: Engawa</text>
          <text x="${tab.x + 24}" y="${tab.y + 76}" font-size="16" fill="#1D2521">Your household stays here.</text>
          <text x="${tab.x + 24}" y="${tab.y + 106}" font-size="16" fill="#1D2521">Each town's rules run here.</text>
          <text x="${tab.x + 24}" y="${tab.y + 136}" font-size="16" fill="#1D2521">With your key, each town's</text>
          <text x="${tab.x + 24}" y="${tab.y + 158}" font-size="16" fill="#1D2521">assistant runs here too.</text>
          ${rows}
          <text x="${tab.x + 6}" y="${tab.y + tab.h + 34}" font-size="15" font-weight="700" fill="#2E7A4E">→ the towns' code and rules come in</text>
          <text x="${tab.x + 6}" y="${tab.y + tab.h + 58}" font-size="15" font-weight="700" fill="#B4532A">✕ your household never goes out</text>
        </svg>
      </figure>`;
  }
}
