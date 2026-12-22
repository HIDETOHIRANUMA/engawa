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
  <script type="module" src="js/stage.js"></script>
  <script type="module" src="site.js"></script>
</head>
<body class="hub">
  <a class="skip" href="#situation">Skip to the compare form</a>
  <header class="topbar">
    <div class="topbar-row">
      <a class="brand" href="#top" aria-label="Engawa, top of the page">
        <span class="wordmark-ja" lang="ja">縁側</span>
        <span class="wordmark">Engawa</span>
      </a>
      <nav class="topnav" aria-label="On this page">
        <a href="#situation">Compare</a>
        <a href="#how">How it works</a>
        <a href="#towns">Towns</a>
        <a href="#for-towns">For towns</a>
        <a href="#assistant" class="topnav-ask">Ask Engawa</a>
      </nav>
    </div>
  </header>

  <section class="hero" id="top" aria-labelledby="hero-title">
    <div class="view" role="img" aria-label="The view from a wooden veranda: a family of four and their cat sit with their backs to us and look out at tea hills, a bay with a lighthouse and snowy peaks, under a huge red sun">
${HubRender.view()}
    </div>
    <h1 id="hero-title">Ask the town <span>before you give</span> <span>your name.</span></h1>
    <div class="hero-floor">
      <p class="tagline">Compare ${count} towns in Japan, their empty houses and the money they offer families who move in, before any of them learns who you are.</p>
      <a class="button" href="#situation">Compare the towns</a>
    </div>
    <div class="screens" aria-hidden="true"><i></i><i></i></div>
  </section>

  <main>
    <section class="empty" aria-labelledby="empty-title">
      <h2 id="empty-title" data-arrive><strong>9,000,000</strong> homes in Japan stand empty.</h2>
      <div class="empty-text" data-arrive>
        <p>Towns want families in them, and pay people to move in. But every town has its own rules, and most ask for your name, address and ID before you see a single house.</p>
        <p>Engawa turns that around. Each town's published rules run in your browser. You compare first and introduce yourself later.</p>
      </div>
      <img class="empty-houses" src="img/houses.svg" alt="" width="2400" height="760" loading="lazy">
    </section>

    <section class="situation" id="situation" aria-labelledby="situation-title">
      <h2 id="situation-title" data-arrive>My name is <span class="blackout" role="img" aria-label="not told"></span></h2>
      <form id="household-form" class="household" novalidate>
        <div class="story">
          <p>
            We are <label class="sr" for="h-adults">Adults moving</label><select id="h-adults" name="adults">
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select> adults with children aged <label class="sr" for="h-children">Children's ages</label><span class="nb"><input id="h-children" name="children" inputmode="numeric" autocomplete="off" placeholder="3, 7">.</span>
            We spent <label class="sr" for="h-years">Years in Tokyo's 23 wards</label><input id="h-years" name="years" type="number" min="0" max="10"> of the last ten years living or working in Tokyo's 23 wards,
            <span class="nb"><label class="toggle"><input type="checkbox" name="lastYear"> <span>including the last one</span></label>.</span>
          </p>
          <p>
            After the move we will <label class="sr" for="h-work">Work after the move</label><span class="nb"><select id="h-work" name="work">
              <option value="local_job">take a local job</option>
              <option value="remote_only">keep our jobs, remotely</option>
              <option value="startup">start a business</option>
              <option value="undecided">decide about work</option>
            </select>.</span>
            We can spend <label class="sr" for="h-budget">Budget for the house and its repairs</label><select id="h-budget" name="budget">
${[4, 5, 6, 8, 10, 12, 15, 20].map((million) => `              <option value="${million * 1000000}">¥${million}M</option>`).join("\n")}
            </select> on a house and its repairs, with <label class="sr" for="h-rooms">Rooms</label><select id="h-rooms" name="rooms">
${[2, 3, 4, 5].map((rooms) => `              <option value="${rooms}">${rooms}+</option>`).join("\n")}
            </select> rooms, within <label class="sr" for="h-school">Farthest elementary school</label><select id="h-school" name="school">
${[1, 2, 3, 5, 10].map((km) => `              <option value="${km}">${km} km</option>`).join("\n")}
            </select> of a school.
          </p>
          <fieldset>
            <legend>It must have</legend>
            <label class="toggle"><input type="checkbox" name="needs" value="garden"> <span>a garden</span></label>
            <label class="toggle"><input type="checkbox" name="needs" value="parking"> <span>parking</span></label>
            <label class="toggle"><input type="checkbox" name="needs" value="outside_hazard_zones"> <span>no hazard zone</span></label>
          </fieldset>
          <p id="household-problem" class="notice" role="alert" hidden></p>
        </div>
        <div class="slip-side" data-arrive>
          <div class="slip">
            <h3>What a town will see</h3>
            <p class="slip-line" id="request-preview"></p>
            <p class="slip-count" id="request-count"></p>
            <p class="slip-left" id="request-left-out" hidden></p>
            <ul class="slip-never" aria-label="Never sent">
${["Name", "Email", "Phone", "Address", "Employer"].map((word) => `              <li>${word}</li>`).join("\n")}
            </ul>
          </div>
          <button id="ask-towns" class="primary" type="submit">Ask the ${count} towns</button>
          <p class="slip-note">No AI key needed. Each town's code loads from its own site and runs in this tab, so nothing about your household leaves it. <button type="button" id="sample-household" class="link">Use the sample family</button></p>
        </div>
      </form>
    </section>

    <section id="answers" class="answers" aria-labelledby="answers-title">
      <div class="answers-head">
        <h2 id="answers-title">${HubRender.capital(count)} doors. No name asked.</h2>
        <p id="answers-note" aria-live="polite">Not asked yet. Press "Ask the ${count} towns".</p>
      </div>
      <div class="town-cards">
${towns.map((town) => HubRender.townCard(town)).join("\n")}
      </div>
      <div id="compare-table" class="compare-wrap"></div>
    </section>

    <section class="talk" id="assistant" aria-labelledby="assistant-heading">
      <div class="talk-intro">
        <h2 id="assistant-heading" data-arrive>Or just say it.</h2>
        <p class="talk-lead">With your own AI key, two agents work for you. The guide talks with you. The envoy is the only one that talks to towns, and it sends them only the line on the slip above.</p>
        <ul class="promises">
          <li><strong>You allow each town first.</strong> A card shows exactly what will be sent.</li>
          <li><strong>Each town's assistant runs in this tab,</strong> on your key. The town's site only serves files.</li>
          <li><strong>Your name goes in the town's own window,</strong> on its own site, only when you send. The chat shows you the desk's reference; no agent sees it.</li>
        </ul>
        <p class="assistant-note">Your messages and this page's data go to the AI provider you choose in the settings, and so do the towns' assistants' calls. You confirm anything that cannot be undone before it happens.</p>
      </div>
      <div class="assistant assistant-card">
        <img class="talk-cat" src="img/cat.svg" alt="" width="150" height="170">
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

    <section class="how" id="how" aria-labelledby="how-title">
      <h2 id="how-title" data-arrive>The towns come to&nbsp;you.</h2>
      <ol class="how-steps">
        <li class="how-step how-publish" data-arrive>
          <div class="how-picture" aria-hidden="true">${towns.map((town) => `<img src="img/tall-${h(town.id)}.svg" alt="">`).join("")}</div>
          <h3>Each town publishes.</h3>
          <p>Its empty houses, its support rules and an agent network that answers from them, as files on its own site. No server, no database, no AI bill for the town.</p>
        </li>
        <li class="how-step how-run" data-arrive>
          <div class="how-picture" aria-hidden="true"><div class="how-tab"><span></span><img src="img/family.svg" alt=""></div></div>
          <h3>Your browser runs it.</h3>
          <p>Engawa loads each town's bridge in a hidden frame and asks it what fits. With your AI key, the envoy asks each town's own assistant, which runs in your tab too, after you allow it.</p>
        </li>
        <li class="how-step how-open" data-arrive>
          <div class="how-picture" aria-hidden="true"><div class="how-door"><img src="img/tall-${h(towns[towns.length - 1].id)}.svg" alt=""><i></i><i></i></div></div>
          <h3>You open one door.</h3>
          <p>When you are ready, the town's own window opens on the town's own site. You type your name there, and it goes to that one town.</p>
        </li>
      </ol>
    </section>

    <section class="towns" id="towns" aria-labelledby="towns-title">
      <div class="towns-head">
        <h2 id="towns-title" data-arrive>${HubRender.capital(count)} ways to&nbsp;live.</h2>
        <p>These demo towns are fictional, so their houses and numbers are made up. Their rules follow Japan's real relocation support for 2026, which each town sets in its own way.</p>
      </div>
${towns.map((town) => HubRender.townTile(town)).join("\n")}
    </section>

    <section class="for-towns" id="for-towns" aria-labelledby="for-towns-title">
      <div>
        <h2 id="for-towns-title" data-arrive>One file puts your town here.</h2>
        <p class="lead">1,134 of Japan's 1,788 local governments already list empty houses on the national akiya bank. The Engawa town kit turns a town's listings and rules into its own agentic site: change one file, host it anywhere static, and any assistant a family trusts can ask you.</p>
        <ul class="kit-list">
          <li>Houses, programmes and conditions in <code>town-data.js</code></li>
          <li>The rules engine, the estimate form and the desk form, ready to use</li>
          <li>An agent network that answers from your own data, on the visitor's key</li>
          <li>Requests arrive through your own window, never through a middleman</li>
        </ul>
        <a class="button" href="${h(links.kit)}">Get the town kit</a>
      </div>
      <pre class="code" aria-label="Part of a town's town-data.js"><code>${h(HubRender.CODE_SAMPLE)}</code></pre>
    </section>
  </main>

  <footer class="footer">
    <p class="footer-mark" aria-hidden="true"><span lang="ja">縁側</span> Engawa</p>
    <div class="footer-row">
      <div>
        <p class="footer-means">An engawa is the wooden veranda of a Japanese house. Neighbours sit there and talk before anyone is invited in.</p>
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
   * The view from the veranda, layer by layer. js/stage.js moves the layers apart as the
   * page scrolls.
   *
   * :return: The HTML.
   */
  static view() {
    const layer = (name, depth) => `      <img class="layer" data-depth="${depth}" src="img/view-${name}.svg" alt="" width="2400" height="1350">`;
    const part = (name, className, depth, width, height) => `      <span class="part ${className}" data-depth="${depth}"><img src="img/${name}.svg" alt="" width="${width}" height="${height}"></span>`;
    return [
      layer("sky", "sky"),
      layer("far", "far"),
      layer("sea", "sea"),
      part("boat-red", "boat-red", "boats", 120, 90),
      part("boat-blue", "boat-blue", "boats", 120, 90),
      part("gulls", "gulls", "gulls", 420, 160),
      layer("land", "land"),
      layer("veranda", "veranda"),
    ].join("\n");
  }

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

  /**
   * Part of a town's data, for the "For towns" section.
   */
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
   * The town's colours as CSS variables.
   *
   * :param town: The directory entry.
   * :return: The style attribute's value.
   */
  static colours(town) {
    const h = Html.escape;
    return `--town-accent: ${h(town.theme.accent)}; --town-dark: ${h(town.theme.accentDark)}; --town-tint: ${h(town.theme.tint)}`;
  }

  /**
   * One town's answer, behind a pair of sliding doors that carry its name. The doors
   * open when the town has answered.
   *
   * :param town: The directory entry.
   * :return: The HTML.
   */
  static townCard(town) {
    const h = Html.escape;
    const door = (side) => `<div class="door door-${side}"><span lang="ja">${h(town.nameJa)}</span></div>`;
    return `        <article class="town-card" data-town="${h(town.id)}" style="${HubRender.colours(town)}">
          <img class="town-scene" src="img/tall-${h(town.id)}.svg" alt="" width="900" height="1300">
          <header class="town-card-head">
            <div>
              <h3>${h(town.name)}</h3>
              <p lang="ja">${h(town.nameJa)}</p>
            </div>
          </header>
          <div class="town-answer" data-town-answer="${h(town.id)}"></div>
          <a class="town-site" href="${h(town.site)}" target="_blank" rel="noopener">Visit ${h(town.name)}'s own site ↗</a>
          <div class="doors" aria-hidden="true">${door("left")}${door("right")}<p class="door-name">${h(town.name)}</p></div>
        </article>`;
  }

  /**
   * One town's strip in the towns section: its landscape, edge to edge, and its name.
   *
   * :param town: The directory entry.
   * :return: The HTML.
   */
  static townTile(town) {
    const h = Html.escape;
    return `      <a class="town-tile" href="${h(town.site)}" style="${HubRender.colours(town)}">
        <img src="img/wide-${h(town.id)}.svg" alt="" width="2400" height="1200" loading="lazy">
        <span class="town-tile-ja" lang="ja" aria-hidden="true">${h(town.nameJa)}</span>
        <span class="town-tile-body">
          <span class="town-tile-name">${h(town.name)}</span>
          <span class="town-tile-line">${h(town.tagline)}</span>
          <span class="town-tile-kind">${h(town.kind)} · ${Html.number(town.population)} people · ${h(town.fromTokyo)}</span>
        </span>
      </a>`;
  }
}
