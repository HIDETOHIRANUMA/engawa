// The visitor's household, as Engawa's form holds it. It turns into the facts each town's
// rules read, and into the one line Engawa's assistant may send each town. Neither has a
// name, a contact or an address in it.

/**
 * One household's facts and wishes.
 */
export class Household {
  /**
   * The household the page starts with, so a visitor can try Engawa at once.
   */
  static SAMPLE = {
    adults: 2,
    childrenAges: [3, 7],
    yearsIn23Wards: 6,
    livedThereLastYear: true,
    work: "local_job",
    budgetYen: 8000000,
    maxSchoolKm: 2,
    minRooms: 3,
    needs: [],
  };

  /**
   * Work plans, as the towns' rules name them, with Engawa's words for each.
   */
  static WORK = {
    local_job: "Take a local job",
    remote_only: "Keep our jobs, work remotely",
    startup: "Start a business there",
    undecided: "Not decided yet",
  };

  /**
   * The short words for each work plan in the line sent to towns.
   */
  static WORK_SHORT = {
    local_job: "local job",
    remote_only: "remote work",
    startup: "starting a business",
    undecided: "work undecided",
  };

  /**
   * Needs the form offers, with the words for each. The towns' searches know them all.
   */
  static NEEDS = {
    garden: "Garden",
    parking: "Parking",
    outside_hazard_zones: "Outside hazard zones",
    field: "Vegetable field",
    engawa: "Veranda (engawa)",
  };

  static NEEDS_SHORT = {
    garden: "garden",
    parking: "parking",
    outside_hazard_zones: "no hazard zone",
    field: "field",
    engawa: "engawa",
  };

  /**
   * The longest line Engawa sends a town: what the visitor's consent card shows in full.
   */
  static REQUEST_LIMIT = 140;

  /**
   * :param values: The household's values; missing ones come from SAMPLE.
   */
  constructor(values = {}) {
    this.values = { ...Household.SAMPLE, ...values };
  }

  /**
   * Check a household's values against what the towns' rules accept.
   *
   * :param values: The values.
   * :return: The reason they cannot be used, or "" when they can.
   */
  static problem(values) {
    const v = values;
    if (!Number.isInteger(v.adults) || v.adults < 1 || v.adults > 6) {
      return "Give between 1 and 6 adults.";
    }
    if (!Array.isArray(v.childrenAges) || v.childrenAges.length > 8 || v.childrenAges.some((age) => !Number.isInteger(age) || age < 0 || age > 25)) {
      return "Give each child's age as a whole number from 0 to 25, such as 3, 7.";
    }
    if (!Number.isInteger(v.yearsIn23Wards) || v.yearsIn23Wards < 0 || v.yearsIn23Wards > 10) {
      return "Give the years in Tokyo's 23 wards as a whole number from 0 to 10.";
    }
    if (typeof v.livedThereLastYear !== "boolean") {
      return "Say whether those years include the whole year just before the move.";
    }
    if (!Object.hasOwn(Household.WORK, v.work)) {
      return `Choose the work plan: ${Object.keys(Household.WORK).join(", ")}.`;
    }
    if (!Number.isInteger(v.budgetYen) || v.budgetYen < 0 || v.budgetYen > 200000000) {
      return "Give the budget in yen, for price and repairs together.";
    }
    if (typeof v.maxSchoolKm !== "number" || v.maxSchoolKm < 0 || v.maxSchoolKm > 50) {
      return "Give the farthest the elementary school may be, in km, up to 50.";
    }
    if (!Number.isInteger(v.minRooms) || v.minRooms < 1 || v.minRooms > 10) {
      return "Give the fewest rooms as a whole number from 1 to 10.";
    }
    if (!Array.isArray(v.needs) || v.needs.some((need) => !Object.hasOwn(Household.NEEDS, need))) {
      return `Needs can be: ${Object.keys(Household.NEEDS).join(", ")}.`;
    }
    return "";
  }

  /**
   * The facts the towns' support rules read.
   *
   * :return: adults, childrenAges, yearsIn23Wards, livedThereLastYear and work.
   */
  facts() {
    const v = this.values;
    return {
      adults: v.adults,
      childrenAges: [...v.childrenAges],
      yearsIn23Wards: v.yearsIn23Wards,
      livedThereLastYear: v.livedThereLastYear,
      work: v.work,
    };
  }

  /**
   * The search the towns' akiya banks run.
   *
   * :return: The criteria for find_houses.
   */
  criteria() {
    const v = this.values;
    return {
      maxTotalYen: v.budgetYen,
      maxSchoolKm: v.maxSchoolKm,
      minRooms: v.minRooms,
      needs: [...v.needs],
      household: this.facts(),
    };
  }

  /**
   * The one line Engawa's assistant sends each town, at most REQUEST_LIMIT characters,
   * so the consent card shows all of it.
   *
   * :return: Such as "2 adults, children 3 & 7; 6 yrs in Tokyo 23 wards incl. last year; ...".
   */
  requestText() {
    return this.requestPlan().text;
  }

  /**
   * Work out the line for the towns. When the needs make it too long, the last needs are
   * left out of the line, and the page says which.
   *
   * :return: text, and leftOut: the needs the line leaves out.
   */
  requestPlan() {
    const v = this.values;
    const people = [`${v.adults} adult${v.adults === 1 ? "" : "s"}`];
    if (v.childrenAges.length) {
      people.push(`${v.childrenAges.length === 1 ? "child" : "children"} ${Household.list(v.childrenAges)}`);
    }
    const base = [
      people.join(", "),
      `${v.yearsIn23Wards} yrs in Tokyo 23 wards${v.livedThereLastYear ? " incl. last year" : ""}`,
      Household.WORK_SHORT[v.work],
      `≤${Household.yenShort(v.budgetYen)} total`,
      `school ≤${v.maxSchoolKm} km`,
      `${v.minRooms}+ rooms`,
    ];
    const needs = [...v.needs];
    const compose = () => `${[...base, ...needs.map((need) => Household.NEEDS_SHORT[need])].join("; ")}.`;
    let line = compose();
    while (line.length > Household.REQUEST_LIMIT && needs.length) {
      needs.pop();
      line = compose();
    }
    if (line.length > Household.REQUEST_LIMIT) {
      line = `${line.slice(0, Household.REQUEST_LIMIT - 1).replace(/[;,]?\s+\S*$/, "")}…`;
    }
    const asked = `${line} Best houses + support?`;
    return {
      text: asked.length <= Household.REQUEST_LIMIT ? asked : line,
      leftOut: v.needs.filter((need) => !needs.includes(need)),
    };
  }

  /**
   * The household in a sentence, for a town desk's form when the visitor opens its door.
   *
   * :return: At most 200 characters.
   */
  situation() {
    const v = this.values;
    const children = v.childrenAges.length
      ? ` and ${v.childrenAges.length} ${v.childrenAges.length === 1 ? "child" : "children"} (${Household.list(v.childrenAges)})`
      : "";
    const text = `${v.adults} adult${v.adults === 1 ? "" : "s"}${children}. ${v.yearsIn23Wards} years in Tokyo's 23 wards${v.livedThereLastYear ? ", including the last year" : ""}. Work: ${Household.WORK_SHORT[v.work]}.`;
    return text.slice(0, 200);
  }

  /**
   * The household's facts as label and value rows, for the page.
   *
   * :return: The rows.
   */
  rows() {
    const v = this.values;
    return [
      ["Household", `${v.adults} adult${v.adults === 1 ? "" : "s"}${v.childrenAges.length ? `, children ${Household.list(v.childrenAges)}` : ", no children"}`],
      ["Tokyo's 23 wards", `${v.yearsIn23Wards} of the last 10 years${v.livedThereLastYear ? ", incl. the last" : ""}`],
      ["Work", Household.WORK[v.work]],
      ["Budget", `${Household.yenShort(v.budgetYen)} for price and repairs`],
      ["Must have", [`school within ${v.maxSchoolKm} km`, `${v.minRooms}+ rooms`, ...v.needs.map((need) => Household.NEEDS[need].toLowerCase())].join(", ")],
    ];
  }

  /**
   * Join ages as "3", "3 & 7" or "3, 7 & 12".
   *
   * :param ages: The ages.
   * :return: The words.
   */
  static list(ages) {
    if (ages.length < 2) {
      return ages.join("");
    }
    return `${ages.slice(0, -1).join(", ")} & ${ages[ages.length - 1]}`;
  }

  /**
   * Yen in millions, such as "¥8M" or "¥7.5M".
   *
   * :param yen: The amount.
   * :return: The words.
   */
  static yenShort(yen) {
    return `¥${Number((yen / 1000000).toFixed(1))}M`;
  }
}
