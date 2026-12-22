// Engawa's page: the household form, the line the towns may see, the towns'
// answers and the table that compares them. The assistant calls the same operations.
import { Household } from "./household.js";
import { TownAsker } from "./town-asker.js";
import { CompareView } from "./compare-view.js";
import { Directory } from "./directory.js";
import { TOWNS } from "./town-directory.js";
import { Format } from "./format.js";

/**
 * Connects Engawa's form to the towns, and gives the assistant the same operations.
 */
export class HubPage {
  /**
   * :param doc: The page's document.
   */
  constructor(doc) {
    this.doc = doc;
    this.household = new Household();
    this.results = [];
    this.asking = false;
  }

  /**
   * Fill in the sample household, show its line, and connect the form.
   */
  start() {
    const form = this.doc.querySelector("#household-form");
    if (!form) {
      return;
    }
    this.writeForm();
    this.showHousehold();
    form.addEventListener("input", () => this.readForm());
    form.addEventListener("change", () => this.readForm());
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.askTowns();
    });
    this.doc.querySelector("#sample-household")?.addEventListener("click", () => {
      this.household = new Household();
      this.writeForm();
      this.showHousehold();
      this.markStale();
    });
    for (const slot of this.doc.querySelectorAll("[data-town-answer]")) {
      CompareView.fill(slot, "idle", this.household);
    }
  }

  // ----- Operations the assistant shares with the page -----

  /**
   * Read the household on the page and the line Engawa may send towns.
   *
   * :return: The household, its line and what the line leaves out.
   */
  getHousehold() {
    const plan = this.household.requestPlan();
    return {
      ok: true,
      household: { ...this.household.values },
      requestText: plan.text,
      leftOutOfRequest: plan.leftOut,
      situation: this.household.situation(),
      neverShared: "names, emails, phone numbers, addresses and employers",
      towns: Directory.list().towns.map((town) => ({ name: town.name, partnerTool: town.partnerTool, site: town.site })),
    };
  }

  /**
   * Change the household on the page, keeping values not given.
   *
   * :param args: Any of adults, childrenAges, yearsIn23Wards, livedThereLastYear, work,
   *   budgetYen, maxSchoolKm, minRooms and needs.
   * :return: The new household and line, or ok false with the reason.
   */
  setHousehold(args) {
    const values = { ...this.household.values, ...args };
    const problem = Household.problem(values);
    if (problem) {
      return { ok: false, reason: problem };
    }
    this.household = new Household(values);
    this.writeForm();
    this.showHousehold();
    this.markStale();
    this.doc.querySelector("#situation")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    return { ok: true, ...this.getHousehold(), note: "The form on the page now shows this household." };
  }

  /**
   * List the towns.
   *
   * :return: The directory.
   */
  listTowns() {
    return Directory.list();
  }

  // ----- The page's own form -----

  /**
   * Read the form into the household, or show why it cannot be used.
   */
  readForm() {
    const form = this.doc.querySelector("#household-form");
    const ages = String(form.elements.children.value || "")
      .split(/[,、&\s]+/)
      .filter(Boolean)
      .map(Number);
    const values = {
      adults: Number(form.elements.adults.value),
      childrenAges: ages,
      yearsIn23Wards: Number(form.elements.years.value),
      livedThereLastYear: form.elements.lastYear.checked,
      work: form.elements.work.value,
      budgetYen: Number(form.elements.budget.value),
      maxSchoolKm: Number(form.elements.school.value),
      minRooms: Number(form.elements.rooms.value),
      needs: [...form.querySelectorAll("input[name=needs]:checked")].map((box) => box.value),
    };
    const problem = Household.problem(values);
    const box = this.doc.querySelector("#household-problem");
    box.textContent = problem;
    box.hidden = !problem;
    if (problem) {
      return;
    }
    this.household = new Household(values);
    this.showHousehold();
    this.markStale();
  }

  /**
   * Put the household's values in the form.
   */
  writeForm() {
    const form = this.doc.querySelector("#household-form");
    const v = this.household.values;
    HubPage.choose(form.elements.adults, v.adults, String(v.adults));
    form.elements.children.value = v.childrenAges.join(", ");
    form.elements.years.value = String(v.yearsIn23Wards);
    form.elements.lastYear.checked = v.livedThereLastYear;
    form.elements.work.value = v.work;
    HubPage.choose(form.elements.budget, v.budgetYen, `${Household.yenShort(v.budgetYen)}`);
    HubPage.choose(form.elements.school, v.maxSchoolKm, `${v.maxSchoolKm} km`);
    HubPage.choose(form.elements.rooms, v.minRooms, `${v.minRooms}+`);
    for (const box of form.querySelectorAll("input[name=needs]")) {
      box.checked = v.needs.includes(box.value);
    }
    const problem = this.doc.querySelector("#household-problem");
    problem.hidden = true;
  }

  /**
   * Select a value in a select box, adding it as an option when the box has none.
   *
   * :param select: The select element.
   * :param value: The value.
   * :param label: The option's text, if one is added.
   */
  static choose(select, value, label) {
    const text = String(value);
    if (![...select.options].some((option) => option.value === text)) {
      const option = select.ownerDocument.createElement("option");
      option.value = text;
      option.textContent = label;
      select.append(option);
    }
    select.value = text;
  }

  /**
   * Show the line the towns may see, and the household's rows.
   */
  showHousehold() {
    const plan = this.household.requestPlan();
    const preview = this.doc.querySelector("#request-preview");
    if (preview) {
      preview.textContent = plan.text;
    }
    const count = this.doc.querySelector("#request-count");
    if (count) {
      count.textContent = `${plan.text.length} / ${Household.REQUEST_LIMIT} characters`;
    }
    const leftOut = this.doc.querySelector("#request-left-out");
    if (leftOut) {
      leftOut.textContent = plan.leftOut.length
        ? `Too long for one line, so it leaves out: ${plan.leftOut.map((need) => Household.NEEDS[need].toLowerCase()).join(", ")}. Asking without a key still uses them.`
        : "";
      leftOut.hidden = !plan.leftOut.length;
    }
  }

  /**
   * Say that the towns' answers are for an earlier household.
   */
  markStale() {
    if (!this.results.length) {
      return;
    }
    this.doc.querySelector("#answers")?.classList.add("is-stale");
    const note = this.doc.querySelector("#answers-note");
    if (note) {
      note.textContent = "Your household changed. Ask the towns again to update their answers.";
    }
  }

  /**
   * Ask every town at once, through its bridge, and show the answers.
   *
   * :return: The towns' results.
   */
  async askTowns() {
    if (this.asking) {
      return this.results;
    }
    this.asking = true;
    const button = this.doc.querySelector("#ask-towns");
    if (button) {
      button.disabled = true;
    }
    const household = this.household;
    const slots = new Map([...this.doc.querySelectorAll("[data-town-answer]")].map((slot) => [slot.dataset.townAnswer, slot]));
    for (const slot of slots.values()) {
      CompareView.fill(slot, "asking", household);
    }
    const note = this.doc.querySelector("#answers-note");
    if (note) {
      note.textContent = "Each town's bridge page is loading from its own site. Its rules run here, in this tab.";
    }
    this.doc.querySelector("#answers")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    try {
      this.results = await Promise.all(TOWNS.map(async (town) => {
        const result = await TownAsker.ask(town, household);
        const slot = slots.get(town.id);
        if (slot) {
          CompareView.fill(slot, result, household);
        }
        return result;
      }));
      const box = this.doc.querySelector("#compare-table");
      if (box) {
        box.replaceChildren();
        const table = CompareView.table(this.results);
        if (table) {
          box.append(CompareView.bars(this.results), table);
        }
      }
      this.doc.querySelector("#answers")?.classList.remove("is-stale");
      if (note) {
        const answered = this.results.filter((result) => result.ok).length;
        note.textContent = `${answered} of ${this.results.length} towns answered from their own published rules, in this tab, at ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}. Nothing about your household left this tab.`;
      }
      return this.results;
    } finally {
      this.asking = false;
      if (button) {
        button.disabled = false;
      }
    }
  }

  /**
   * The cheapest answer, for the page's summary.
   *
   * :return: The result with the lowest cost to the household, or null.
   */
  cheapest() {
    const priced = this.results.filter((result) => result.ok && result.estimate.house);
    priced.sort((a, b) => a.estimate.house.youWouldPayYen - b.estimate.house.youWouldPayYen);
    return priced.length ? priced[0] : null;
  }

  /**
   * Format helper the page's text uses.
   *
   * :param yen: Yen.
   * :return: Such as "¥2.4M".
   */
  static short(yen) {
    return Format.yenShort(yen);
  }
}
