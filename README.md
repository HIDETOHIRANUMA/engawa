# Engawa (縁側): ask a town before you give it your name

![Engawa's first screen: a family and a cat sit on a wooden veranda and look at a mountain town, a harbour city and a snow village under a big red sun](tools/readme/engawa.jpg)

Japan has 9.0 million empty houses, 13.8% of all its homes, and 1,134 of its 1,788 local
governments list some of them on the national akiya bank. A family in Tokyo that wants
to move faces two walls. Each town's akiya bank asks for a name, an address and a phone
number before anyone answers a question about a house. And each town sets its own
relocation support, with its own conditions and repayment rules, so "how much would we
get, and what would we agree to?" has a different answer in every town.

Engawa turns this around. Each town publishes its listings and its support rules as data
and code on its own open agentic website. Engawa, the family's site, runs every town's
own code in the family's browser, so the family compares towns before any town knows who
they are. A town hears from them only when they open that town's own window, on the
town's own site, and type their details there.

An engawa is the wooden veranda of a Japanese house, where neighbours sit and talk before
anyone is invited in.

This repository holds four linked sites, built from one source:

- **Engawa**, the family's site: a household form, a comparison of the towns, and an
  assistant with two agents, a guide and an envoy.
- **Three fictional demo towns**, each its own site with its own akiya bank, support
  rules, desk forms and assistant: Kiriyama Town (霧山町, mountains, local jobs), Shiomi
  City (汐見市, the sea, tsunami zones marked) and Yukino Village (雪野村, snow, one
  free house).
- **The town kit** that builds a town's site from one file of data, `town-data.js`.

They follow the [Open Agentic Web](https://github.com/cognizant-ai-labs/agentic-web) MVP
spec: each site publishes an `agent-manifest.json` and a `.network.json` agent network,
runs it in the visitor's browser with the spec's runtime, and shares actions with other
sites through an action bridge.

## Live

- Engawa: https://hidetohiranuma.github.io/engawa/
- The demo towns: https://kiriyama-town-demo.github.io/, https://shiomi-city-demo.github.io/
  and https://yukino-village-demo.github.io/

`docs/` holds the built Engawa site that GitHub Pages serves. Each town's built site is in
a repository of its own, `<town>.github.io`.

## Try it

Without an AI key:

1. On Engawa, select **Use the sample family**, or fill in the form: adults, children's
   ages, years in Tokyo's 23 wards, work after the move, budget, school distance, rooms
   and must-haves.
2. Under **What a town will see**, read the one line, at most 140 characters, that a
   town would get. It is written by the page's code from the form: household, ages,
   years, work plan, budget and needs. Never a name, email, phone, address or employer.
3. Select **Ask the three towns**. Each town's bridge loads from the town's own site in
   a hidden frame, and the town's own code searches its houses and works out its support
   for this household. When a town has answered, its paper doors slide open. The bars and
   the table show what you would pay for the best house after support, the main
   condition, and what you would agree to, such as staying five years or repaying the
   grant.

With an AI key, under **Or just say it**:

1. Open **⚙ AI model settings**, paste your own [Otari](https://otari.ai) API key and
   select **Save and start**, or use **Connect with Otari** or **Connect with
   OpenRouter**. The sites use hosted Otari (`https://api.otari.ai/api/v1`) with
   `alibaba/qwen3.8-flash` by default.
2. Ask, for example, "Compare the towns for us." The guide reads the household from the
   form and hands the question to the envoy. Before the envoy contacts a town, a card
   shows the town's name, its host and the exact line it will send. You allow or decline
   each town.
3. Ask "Ask Kiriyama Town to open a desk request for an online viewing of KR-18." After
   its card, Kiriyama Town's assistant prepares the request and the town's own window
   opens on the town's site. You check what the desk will get, type your name and email
   there, and send. The chat then shows you the desk's reference, in a box the
   assistants cannot read.
4. Afterwards, select **Delete setup** under **Advanced settings (optional)** and close
   the tab: the tab keeps using the key until it is closed.

Each town's page has the same tools for one town: its akiya bank, the support estimate,
the desk form, a **Desk inbox (demo)** that shows what the desk received from this
browser, and its own assistant.

## What goes where

| | Without a key | With a key |
|---|---|---|
| The household form | Stays in Engawa's tab. | Stays in Engawa's tab. The guide reads it; it goes to your LLM provider with the guide's calls. |
| A town | Its code runs in a hidden frame in your tab and gets the household's facts. The demo towns keep and send nothing. | The envoy sends each town only the line under **What a town will see**, after you allow that town on its card. |
| The town's assistant | Not used. | Runs in your tab on your key and router, with only the actions the town shares. Its calls go to your LLM provider. |
| Your name and email | Not asked. | Typed only in the town's own window, on the town's site, and sent to that town only. |
| The desk's reference | Not used. | Shown to you; kept out of every agent's context. |

The assistants send your messages, and the page data they read, to the LLM provider you
choose. Nothing goes to Engawa's site, which serves only static files.

A real town's bridge code runs in your browser and could send what it gets to the town's
server. These demo towns do not, and their code is in this repository. That is why Engawa
gives a town no more than the line it shows you.

## How it works

- **The towns publish, the family's browser runs.** `town-data.js` holds a town's houses,
  its support programmes as conditions over facts (years in the 23 wards, work plan,
  children's ages, house price, repairs), amounts, caps and obligations. The same
  `SupportRules` code turns them into an estimate on the town's page, in its bridge and in
  its assistant's tools, so every route gives the same number.
- **Two agents on Engawa.** `engawa_guide` talks with the family and reads or changes the
  household form. `engawa_envoy` is the only agent with the towns' networks among its
  tools, and its instructions are to send each town only the page's line, word for word.
  The envoy cannot see the chat or ask the family anything.
- **Two agents on each town.** The town's desk (`kiriyama_desk` and so on) answers from
  the town's data. A separate agent, `kiriyama_desk_requests`, is the only one that can
  fill in or open a request to the desk.
- **One door per town.** The desk request is the only action a town shares that changes
  anything. It is `irreversible`, shared only with Engawa's origin, and opens in the
  town's own window, where the family checks it and types their details. The chat gets
  back the topic and when the desk will reply, and a reference that the runtime keeps out
  of the models' context (`sly_data`, `allow.to_upstream`).

## Linked sites

Engawa's envoy can call three partner networks, each at most once per message:

- Kiriyama Town at `<kiriyama>/kiriyama_akiya_desk`;
- Shiomi City at `<shiomi>/shiomi_akiya_desk`;
- Yukino Village at `<yukino>/yukino_akiya_desk`.

`<kiriyama>` and the others are the towns' own addresses, each on its own origin (see "Run
it"). Before anything is sent,
a card shows the town's name, its host, a token estimate and the first 140 characters of
the request, and asks you to agree. Treat the request as sent to the town: its assistant
reads it. Engawa's rules tell the envoy to send only the line the page shows, and never
names, emails, phone numbers or booking codes. The runtime does not filter the request,
so check it on the card. **Always allow** skips the card for every partner on that host
until you reload the page. Each demo town has its own host, so it skips the card for that
town only.

After you agree, the town's network runs in this browser, on your key and router, and
costs more than the card's token estimate. It gets only the actions the town's bridge
shares: its guide, house search and support estimate with every site, and the desk
request with Engawa only. If you decline, nothing is sent to the town, and the assistant
says so.

Other agent sites can call Engawa's network at `<hub>/engawa`, and each town's at the
addresses above. A calling site's visitor also gets a card for each partner
this network asks. Engawa's bridge shares one read, the list of towns, so a caller's
assistant points to Engawa's page for the household form. The towns share the reads
above with every site.

## For towns

Copy `src/towns/kiriyama-town/` to a new folder, change `town-data.js`, add the folder's
name to `TOWN_IDS` in `tools/build.mjs`, and build with the town's own address
(`--town <folder>=<URL>`). The result is a static site: no
server, no database and no AI bill for the town, since each visitor's assistant runs on
the visitor's own key. A real town would send the desk form to its own office in
`ConsultStore.submit()` instead of the demo inbox.

## Data

Kiriyama Town, Shiomi City and Yukino Village are fictional, and so are their houses and
amounts. Their support rules follow the shape of Japan's relocation support for FY2026
(移住支援金): up to 1 million yen per household and up to 1 million yen per child, set
by each town, repaid in full if the family leaves within 3 years and half within 5. This
is a demonstration, not advice: a family asks the town before relying on any amount.

Facts on the pages: 9.0 million empty houses, 13.8% of all homes (Statistics Bureau of
Japan, 2023 Housing and Land Survey, first results); akiya bank listings by 1,134 of 1,788
local governments (Ministry of Land, Infrastructure, Transport and Tourism, end of
February 2026).

## Run it

You need Node.js 22 and a copy of
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) next to
this repository (`../agentic-web`), or its `skills/agentify-website` folder in
`SKILL_DIR`. The build copies the skill's browser runtime into each site unchanged and
turns each `.hocon` into the published `.network.json` with the skill's
`build_network.mjs`.

```shell
node tools/build.mjs
node tools/serve.mjs
```

Open Engawa at http://127.0.0.1:8080/. The towns are at http://localhost:8081/ (Kiriyama),
http://localhost:8082/ (Shiomi) and http://localhost:8083/ (Yukino). Every site has its own
origin on purpose, as Engawa and real towns would: the browser keeps them apart, the
consent cards appear, and the runtime tells the partners apart by host.

To build for other addresses, give Engawa's address and each town's, with `{id}` for the
town's folder name or one `--town` for each town:

```shell
node tools/build.mjs --hub https://example.org/engawa/ --towns https://{id}-demo.github.io/ --kit https://github.com/<you>/engawa --out dist/site
```

## Tests

```shell
node tools/test.mjs
```

It runs the rules tests in `tests/`, then for each site the skill's network check
(`build_network.mjs --check`) and the site's own tests, which use the real runtime and
page code with a scripted model and call no LLM provider. They check, among other things,
every town's estimates against hand-worked numbers, that the line a town sees never holds
personal details (2,000 random households), and that only the envoy and the requests
agents can reach what they are meant to.

```shell
node tools/chat-e2e.mjs
```

It needs Playwright and Chrome. It opens Engawa in Chrome with a scripted model that
stands in for the LLM provider, runs the comparison and the desk request through the
consent cards and the town's window, and checks that no model request holds the name,
the email or the reference. Nothing leaves the computer.

The organizers' conformance check, from the agentic-web repository:

```shell
node conformance/check_site.mjs http://127.0.0.1:8080/ --local-site --scripted-only
```

## Hosting

Host Engawa and each town on its own origin, such as four GitHub Pages sites under
different accounts or organizations, and build with those addresses. The runtime keys a
partner by its host: its name on the consent card and in the list of agents at work, and
**Always allow**. On GitHub Pages, keep the `.nojekyll` file the build writes, or the
`.well-known` folders are not published. GitHub Pages sends `Access-Control-Allow-Origin: *` on every file, which the
public files need. The networks use no coded tools, so `runtime/sandbox-worker.js` needs
no special header. Use HTTPS: the visitor's key is stored in the browser for the site's
origin.

## Files

- `src/hub/`: Engawa. `engawa.hocon` is its agent network, `site-actions.js` the
  household and town-list actions, `js/` the page (household form, the line a town sees,
  the asker that runs the towns' bridges, the comparison) and `bridge/` the read it
  shares.
- `src/town-kit/`: one site for any town. `akiya_desk.hocon` is the town's network, built
  as `<town>_akiya_desk` for each town,
  `js/` the house search, support rules, guide, desk forms and inbox, and `bridge/` the
  reads it shares and the desk window.
- `src/towns/<town>/town-data.js`: everything about one town.
- `src/shared/`: styles, the Archivo, Noto Sans JP and Dela Gothic One fonts (subset) with
  their licences, and number formatting.
- `src/tests/`: the sites' tests and the stand-ins for the DOM and the model.
- `tests/`: the rules tests.
- `tools/`: the build, the pictures (drawn as SVG by `art.mjs` and `print/`), the local
  server, the font subsetter and the tests above.

Each built site also holds `agent-manifest.json`, `links.json`, `agent-mcp.json`,
`.well-known/`, the generated `.network.json`, the `bridge/` page and `runtime/`, the
browser runtime copied unchanged.

## License

Apache License 2.0, see `LICENSE`. The browser runtime in each built site and the test
stand-ins in `src/tests/` come from
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) under the
same licence; see `NOTICE`. The fonts are under the SIL Open Font License 1.1.
