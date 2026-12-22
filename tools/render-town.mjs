// Writes a town's index.html from its town-data.js, so the page shows exactly the houses
// and the rules that the town's code runs. The forms are filled in by js/town-page.js.
import { Html } from "./html.mjs";
import { SupportWords } from "./support-words.mjs";

/**
 * Renders one town's page.
 */
export class TownRender {
  /**
   * Words for the features a house can have.
   */
  static FEATURES = {
    garden: "Garden",
    field: "Vegetable field",
    parking: "Parking",
    garage: "Garage",
    engawa: "Veranda (engawa)",
    storehouse: "Storehouse",
    sea_view: "Sea view",
    snow_melting_roof: "Snow-melting roof",
  };

  /**
   * Words for each consultation topic and format in the desk form.
   */
  static TOPICS = [
    ["house_viewing", "Viewing a house"],
    ["support", "Support and grants"],
    ["trial_stay", "A trial stay"],
    ["schools_and_childcare", "Schools and childcare"],
    ["other", "Something else"],
  ];

  static FORMATS = {
    online: "Online call",
    phone: "Phone call",
    visit: "Visit the desk",
  };

  static WORK = [
    ["local_job", "Take a local job"],
    ["remote_only", "Keep my job, work remotely"],
    ["startup", "Start a business here"],
    ["undecided", "Not decided"],
  ];

  /**
   * Make the town's whole page.
   *
   * :param town: The town's data.
   * :param links: hub (Engawa's address) and kit (the kit's README address).
   * :return: The HTML document.
   */
  static page(town, links) {
    const h = Html.escape;
    const available = town.houses.filter((house) => house.status === "available").length;
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${h(town.name)} ${h(town.nameJa)} · Moving here (fictional demo town)</title>
  <meta name="description" content="${h(town.name)} is a fictional ${h(town.kind.toLowerCase())} in Japan, made for the Engawa demo. See its empty houses, run its relocation support rules for your household, and talk to its desk.">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="styles.css">
  <script type="module" src="js/app.js"></script>
  <script type="module" src="site.js"></script>
</head>
<body class="town">
  <a class="skip" href="#houses">Skip to the houses</a>
  <header class="topbar">
    <div class="wrap topbar-row">
      <a class="brand" href="#top" aria-label="${h(town.name)}, top of the page">
        <img src="favicon.svg" alt="" width="34" height="34">
        <span class="brand-name">${h(town.name)}</span>
        <span class="brand-ja" lang="ja">${h(town.nameJa)}</span>
      </a>
      <span class="badge">Fictional demo town</span>
      <nav class="topnav" aria-label="On this page">
        <a href="#houses">Houses</a>
        <a href="#support">Support</a>
        <a href="#estimate">Estimate</a>
        <a href="#life">Life</a>
        <a href="#desk">Desk</a>
        <a href="#assistant" class="topnav-ask">Ask</a>
      </nav>
    </div>
  </header>

  <section class="hero" id="top" aria-labelledby="town-title">
    <div class="hero-sky">
      <div class="wrap hero-row">
      <div class="hero-copy">
        <p class="eyebrow">${h(town.kind)} · ${Html.number(town.population)} people · ${h(TownRender.shortTrip(town.fromTokyo))}</p>
        <h1 id="town-title">${h(town.name)} <span lang="ja">${h(town.nameJa)}</span></h1>
        <p class="tagline">${h(town.tagline)}</p>
        <div class="hero-actions">
          <a class="button" href="#houses">See the ${town.houses.length} houses</a>
          <a class="button ghost" href="#estimate">Work out my support</a>
        </div>
      </div>
${TownRender.glance(town)}
      </div>
    </div>
    <div class="hero-land">
      <img src="img/hero.svg" alt="${h(TownRender.heroAlt(town))}" width="1600" height="360">
    </div>
    <div class="deck" aria-hidden="true"></div>
  </section>

  <nav class="wrap steps" aria-label="How moving here works">
    <ol>
      <li><a href="#houses"><span class="step-num">1</span><span><strong>Look at houses</strong><small>${available} for sale now</small></span></a></li>
      <li><a href="#estimate"><span class="step-num">2</span><span><strong>Check your support</strong><small>Our rules, run in your browser</small></span></a></li>
      <li><a href="#desk"><span class="step-num">3</span><span><strong>Talk to the desk</strong><small>Reply within ${town.desk.replyDays} working days</small></span></a></li>
      <li><a href="#life"><span class="step-num">4</span><span><strong>Come and stay</strong><small>Try a week before you decide</small></span></a></li>
    </ol>
  </nav>

  <main>
    <section class="section wrap" id="houses" aria-labelledby="houses-title">
      <div class="section-head">
        <p class="eyebrow">Akiya bank <span lang="ja">空き家バンク</span></p>
        <h2 id="houses-title">Empty houses for sale</h2>
        <p class="lead">Asking prices from the owners. Repair costs are the town's estimate after an inspection. You can ask about any house without registering.</p>
      </div>
      <div class="house-grid">
${town.houses.map((house) => TownRender.houseCard(town, house)).join("\n")}
      </div>
    </section>

    <section class="section wrap" id="support" aria-labelledby="support-title">
      <div class="section-head">
        <p class="eyebrow">Relocation support <span lang="ja">移住支援</span></p>
        <h2 id="support-title">What the town gives people who move here</h2>
        <p class="lead">These are the town's rules as published. The same rules are in <a href="js/town-data.js">js/town-data.js</a>, so this page, our assistant and any site you trust can run them for you.</p>
      </div>
      <div class="card table-wrap rules-card">
        <table class="rules">
          <thead>
            <tr><th scope="col">Programme</th><th scope="col">How much</th><th scope="col">Who can get it</th><th scope="col">What you agree to</th></tr>
          </thead>
          <tbody>
${town.programs.map((program) => TownRender.programRow(program)).join("\n")}
          </tbody>
        </table>
      </div>
      <div class="benefits">
        <h3>Also for every family</h3>
        <ul>
${town.benefits.map((benefit) => `          <li>${h(benefit)}</li>`).join("\n")}
        </ul>
      </div>
    </section>

    <section class="section wrap" id="estimate" aria-labelledby="estimate-title">
      <div class="section-head">
        <p class="eyebrow">Your estimate</p>
        <h2 id="estimate-title">Work out your support</h2>
        <p class="lead">Answer five questions. The town's rules run here, in your browser. Nothing you type leaves this page.</p>
      </div>
      <div class="estimate-layout">
        <form id="estimate-form" class="card estimate-form" novalidate>
          <div class="field-pair">
            <div class="field">
              <label for="est-adults">Adults moving</label>
              <select id="est-adults" name="adults">
                <option value="1">1</option>
                <option value="2" selected>2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
            </div>
            <div class="field">
              <label for="est-children">Children's ages</label>
              <input id="est-children" name="children" inputmode="numeric" autocomplete="off" placeholder="such as 3, 7" value="3, 7">
            </div>
          </div>
          <div class="field">
            <label for="est-years">Years lived in, or commuting to, Tokyo's 23 wards (of the last 10)</label>
            <input id="est-years" name="years" type="number" min="0" max="10" value="6">
          </div>
          <label class="check"><input type="checkbox" name="lastYear" checked> <span>Including the whole year just before the move</span></label>
          <fieldset class="field">
            <legend>Work after the move</legend>
            <div class="choice-row">
${TownRender.WORK.map(([value, text], index) => `              <label><input type="radio" name="work" value="${value}"${index === 0 ? " checked" : ""}> ${h(text)}</label>`).join("\n")}
            </div>
          </fieldset>
          <div class="field">
            <label for="est-house">House</label>
            <select id="est-house" name="house">
              <option value="">No house yet, household support only</option>
${town.houses.map((house) => `              <option value="${h(house.id)}">${h(house.id)} · ${h(house.title)}</option>`).join("\n")}
            </select>
          </div>
          <button class="primary" type="submit">Work it out</button>
        </form>
        <div class="card estimate-result" id="estimate-result" aria-live="polite">
          <p class="placeholder">Your estimate shows here: each programme, whether you qualify, and what a house would cost you after support.</p>
        </div>
      </div>
    </section>

    <section class="section wrap" id="life" aria-labelledby="life-title">
      <div class="section-head">
        <p class="eyebrow">Life here <span lang="ja">${h(town.kindJa)}のくらし</span></p>
        <h2 id="life-title">What daily life is like</h2>
      </div>
      <div class="life-grid">
${town.life.map((item) => `        <article class="life-card"><h3>${h(item.title)}</h3><p>${h(item.text)}</p></article>`).join("\n")}
      </div>
    </section>

    <section class="section wrap" id="desk" aria-labelledby="desk-title">
      <div class="section-head">
        <p class="eyebrow">${h(town.desk.name)} <span lang="ja">${h(town.desk.nameJa)}</span></p>
        <h2 id="desk-title">Talk to the desk</h2>
        <p class="lead">${h(town.desk.where)}. ${h(town.desk.hours)}. ${h(town.desk.languages)} We reply within ${town.desk.replyDays} working days.</p>
      </div>
      <div class="desk-layout">
        <form id="desk-form" class="card desk-form" novalidate>
          <p id="desk-from" class="from-note" hidden>Engawa opened this form for you with the topic and the house filled in. It sent nothing about you: type your details below only if you want to.</p>
          <div class="field-pair">
            <div class="field">
              <label for="desk-topic">About</label>
              <select id="desk-topic" name="topic">
${TownRender.TOPICS.map(([value, text]) => `                <option value="${value}">${h(text)}</option>`).join("\n")}
              </select>
            </div>
            <div class="field">
              <label for="desk-house">House</label>
              <select id="desk-house" name="houseId">
                <option value="">None</option>
${town.houses.map((house) => `                <option value="${h(house.id)}">${h(house.id)}</option>`).join("\n")}
              </select>
            </div>
          </div>
          <fieldset class="field">
            <legend>How to talk</legend>
            <div class="choice-row">
${town.desk.formats.map((format, index) => `              <label><input type="radio" name="format" value="${format}"${index === 0 ? " checked" : ""}> ${h(TownRender.FORMATS[format])}</label>`).join("\n")}
            </div>
          </fieldset>
          <div class="field">
            <label for="desk-situation">Your situation <small>(optional)</small></label>
            <textarea id="desk-situation" name="situation" maxlength="200" placeholder="such as: Two adults and two children, moving from Tokyo next spring"></textarea>
          </div>
          <div class="field">
            <label for="desk-question">Your question <small>(optional)</small></label>
            <textarea id="desk-question" name="question" maxlength="300"></textarea>
          </div>
          <fieldset class="details">
            <legend>Your details, for the desk only</legend>
            <div class="field-pair">
              <div class="field">
                <label for="desk-name">Name</label>
                <input id="desk-name" name="name" autocomplete="name" maxlength="80">
              </div>
              <div class="field">
                <label for="desk-email">Email</label>
                <input id="desk-email" name="email" type="email" autocomplete="email" maxlength="120">
              </div>
            </div>
            <div class="field">
              <label for="desk-phone">Phone <small>(optional)</small></label>
              <input id="desk-phone" name="phone" type="tel" autocomplete="tel" maxlength="30">
            </div>
          </fieldset>
          <button class="primary" type="submit">Send to the desk</button>
          <div id="desk-result" aria-live="polite"></div>
        </form>
        <aside class="card inbox" aria-labelledby="inbox-title">
          <div class="inbox-head">
            <h3 id="inbox-title">Desk inbox <span class="chip plain">demo</span></h3>
            <span class="inbox-count" id="desk-inbox-count">0</span>
          </div>
          <p class="fineprint">This demo town has no server. What you send stays in this browser and shows here exactly as the desk would get it, wherever you sent it from.</p>
          <ol class="inbox-list" id="desk-inbox-list"></ol>
          <button type="button" class="secondary small" id="desk-inbox-clear">Clear the demo inbox</button>
        </aside>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="assistant-heading">
      <div id="assistant" class="assistant card assistant-card">
        <p class="eyebrow">Assistant</p>
        <h2 id="assistant-heading">Ask ${h(town.name)}</h2>
        <p>Tell it about your household. It finds houses that fit, works out your support with the town's rules, and fills in the desk form for you. It never asks for your name.</p>
        <p class="assistant-note">Your messages and this page's data go to the AI provider you choose in the settings below. You confirm anything that cannot be undone before it happens.</p>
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
  </main>

  <footer class="footer">
    <div class="wrap footer-row">
      <div>
        <p class="footer-name">${h(town.name)} <span lang="ja">${h(town.nameJa)}</span></p>
        <p class="fineprint">A fictional town, made to show how a real one could publish its akiya bank and its support rules as an agentic site. Its people, houses and prices are invented. Its rules are modelled on Japan's relocation support for 2026, which differs from town to town.</p>
      </div>
      <ul class="footer-links">
        <li><a href="${h(links.hub)}">Compare towns on Engawa</a></li>
        <li><a href="js/town-data.js">This town's rules as code</a></li>
        <li><a href="agent-manifest.json">Agent manifest</a></li>
        <li><a href="${h(links.kit)}">Publish your own town</a></li>
      </ul>
    </div>
  </footer>
</body>
</html>
`;
  }

  /**
   * The hero's card of key numbers: houses for sale and the main support.
   *
   * :param town: The town's data.
   * :return: The card's HTML.
   */
  static glance(town) {
    const h = Html.escape;
    const forSale = town.houses.filter((house) => house.status === "available");
    const cheapest = Math.min(...forSale.map((house) => house.priceYen));
    const rows = [[`${forSale.length} houses for sale`, cheapest === 0 ? "one is free" : `from ${Html.yenShort(cheapest)}`]];
    const household = town.programs.filter((program) => program.scope === "household").slice(0, 2);
    const house = town.programs.filter((program) => program.scope === "house").slice(-1);
    for (const program of [...household, ...house]) {
      rows.push([program.name, SupportWords.short(program.amount)]);
    }
    rows.push(["The desk replies in", `${town.desk.replyDays} working days`]);
    return `      <aside class="glance" aria-label="At a glance">
        <p class="eyebrow">At a glance</p>
        <dl>
${rows.map(([label, value]) => `          <div><dt>${h(label)}</dt><dd class="num">${h(value)}</dd></div>`).join("\n")}
        </dl>
      </aside>`;
  }

  /**
   * Make one house's card.
   *
   * :param town: The town's data.
   * :param house: The house.
   * :return: The card's HTML.
   */
  static houseCard(town, house) {
    const h = Html.escape;
    const total = house.priceYen + house.repairsYen;
    const negotiating = house.status !== "available";
    const features = house.features.map((feature) => `<li class="chip">${h(TownRender.FEATURES[feature] || feature)}</li>`).join("");
    const hazard = house.hazardNote ? `\n          <p class="hazard"><strong>Hazard map:</strong> ${h(house.hazardNote)}</p>` : "";
    const school = house.schoolNote ? `${Html.km(house.schoolKm)}<small>${h(house.schoolNote)}</small>` : Html.km(house.schoolKm);
    return `        <article class="house-card${negotiating ? " is-negotiating" : ""}" id="house-${h(house.id)}">
          <div class="house-picture">
            <img src="img/house-${h(house.id)}.svg" alt="${h(house.title)}" width="448" height="292" loading="lazy">
            <span class="house-id">${h(house.id)}</span>
            <span class="house-status ${negotiating ? "negotiating" : "available"}">${negotiating ? "Under negotiation" : "For sale"}</span>
          </div>
          <div class="house-body">
            <h3>${h(house.title)}</h3>
            <p class="house-meta">Built ${house.built} · ${h(house.layout)} · ${house.floorM2} m² house · ${house.landM2} m² land</p>
            <dl class="house-money">
              <div><dt>Price</dt><dd class="num">${Html.yen(house.priceYen)}</dd></div>
              <div><dt>Repairs</dt><dd class="num">${Html.yen(house.repairsYen)}</dd></div>
              <div class="total"><dt>Total</dt><dd class="num">${Html.yen(total)}</dd></div>
            </dl>
            <p class="house-repairs">${h(house.repairsNote)}</p>
            <dl class="house-distances">
              <div><dt>School</dt><dd>${school}</dd></div>
              <div><dt>Station</dt><dd>${Html.km(house.stationKm)}</dd></div>
              <div><dt>Clinic</dt><dd>${Html.km(house.clinicKm)}</dd></div>
            </dl>
            <ul class="house-features">${features}</ul>${hazard}
            <div class="house-actions">
              <button type="button" class="primary small" data-estimate-house="${h(house.id)}">My support for this house</button>
              <button type="button" class="secondary small" data-ask-house="${h(house.id)}">Ask the desk</button>
            </div>
          </div>
        </article>`;
  }

  /**
   * Make one programme's row in the rules table.
   *
   * :param program: The programme.
   * :return: The row's HTML.
   */
  static programRow(program) {
    const h = Html.escape;
    const who = program.conditions.length
      ? `<ul>${program.conditions.map((condition) => `<li>${h(condition.text)}</li>`).join("")}</ul>`
      : "<p>Anyone who buys a house from this akiya bank</p>";
    return `            <tr id="program-${h(program.id)}">
              <th scope="row"><span class="program-name">${h(program.name)}</span><span class="program-ja" lang="ja">${h(program.nameJa)}</span><small>${h(program.summary)}</small></th>
              <td class="program-amount">${SupportWords.amount(program.amount)}</td>
              <td>${who}</td>
              <td><p>${h(program.obligations)}</p><small>${h(program.when)}</small></td>
            </tr>`;
  }

  /**
   * Shorten the trip from Tokyo for the hero line, such as "2 h 40 min from Tokyo".
   *
   * :param trip: The full sentence.
   * :return: The short form.
   */
  static shortTrip(trip) {
    const match = /^(.*? from Tokyo)/.exec(trip);
    return match ? match[1] : trip;
  }

  /**
   * Describe the hero picture.
   *
   * :param town: The town's data.
   * :return: The alt text.
   */
  static heroAlt(town) {
    const words = {
      mountain: "Tea terraces and cedar hills with a few houses, under a pale sky",
      sea: "A hillside town above a bay with a lighthouse and fishing boats",
      snow: "Snowy mountains, pine woods and steep-roofed houses with a steaming hot spring",
    };
    return words[town.landscape] || town.tagline;
  }
}
