// Shows what each town answered: one card per town and a table that compares them.
// Every number comes from the town's own rules, run in this tab.
import { Format } from "./format.js";

/**
 * Renders the towns' answers.
 */
export class CompareView {
  /**
   * The address of a town's desk form, filled in with the topic, the house and the
   * household's situation. The address carries no name or contact.
   *
   * :param town: The town's directory entry.
   * :param houseId: The house, or null.
   * :param situation: The household's situation in a sentence.
   * :return: The URL.
   */
  static doorUrl(town, houseId, situation) {
    const params = new URLSearchParams({
      topic: houseId ? "house_viewing" : "support",
      format: "online",
      situation: situation,
    });
    if (houseId) {
      params.set("house", houseId);
    }
    return `${town.site}#desk?${params.toString()}`;
  }

  /**
   * The programme whose condition matters most: the biggest one the household gets.
   *
   * :param estimate: The town's estimate.
   * :return: The programme, or null.
   */
  static mainProgram(estimate) {
    const programs = [...estimate.householdPrograms, ...(estimate.house ? estimate.house.houseSupport : [])]
      .filter((program) => program.status !== "does_not_qualify" && program.amountYen > 0)
      .sort((a, b) => b.amountYen - a.amountYen);
    return programs.length ? programs[0] : null;
  }

  /**
   * A programme's main condition in a few words, such as "Relocation grant: stay 5 years".
   *
   * :param program: The programme, or null.
   * :return: The words.
   */
  static condition(program) {
    if (!program) {
      return "None";
    }
    const years = /(\d+) years?/.exec(program.obligations);
    return years ? `${program.name}: stay ${years[1]} years` : `${program.name}: ${program.obligations}`;
  }

  /**
   * Fill a town's card with its state.
   *
   * :param slot: The card's answer element.
   * :param state: "idle", "asking", or a result from TownAsker.ask.
   * :param household: The Household asked about.
   */
  static fill(slot, state, household) {
    slot.replaceChildren();
    const card = slot.closest(".town-card");
    card?.classList.remove("is-asking", "is-done", "is-error");
    if (state === "idle") {
      slot.append(Format.element("p", "Not asked yet.", "answer-idle"));
      return;
    }
    if (state === "asking") {
      card?.classList.add("is-asking");
      slot.append(Format.element("p", "Running this town's own rules in this tab…", "answer-idle"), Format.element("div", "", "answer-progress"));
      return;
    }
    if (!state.ok) {
      card?.classList.add("is-error");
      slot.append(Format.element("p", state.reason, "notice"));
      return;
    }
    card?.classList.add("is-done");
    const { town, best, estimate, search } = state;
    if (best && estimate.house) {
      const house = estimate.house;
      slot.append(Format.element("p", "What you would pay", "answer-label"));
      slot.append(Format.element("p", Format.yenShort(house.youWouldPayYen), "answer-big num"));
      const forLine = Format.element("p", "for ", "answer-for");
      const link = Format.element("a", best.id);
      link.href = `${town.site}#house-${best.id}`;
      link.target = "_blank";
      link.rel = "noopener";
      forLine.append(link, ` · ${best.title} · ${best.built} · ${best.layout}`);
      slot.append(forLine);
      const lines = Format.element("dl", "", "answer-lines");
      CompareView.line(lines, "Price + repairs", Format.yenFull(house.totalYen));
      CompareView.line(lines, "Likely support", `− ${Format.yenFull(house.supportYen)}`);
      if (house.supportLeftOverYen) {
        CompareView.line(lines, "Support left over", Format.yenFull(house.supportLeftOverYen));
      }
      slot.append(lines);
    } else {
      slot.append(Format.element("p", "No house fits yet", "answer-label"));
      slot.append(Format.element("p", Format.yenShort(estimate.likelyTotalYen), "answer-big num"));
      slot.append(Format.element("p", "household support you'd likely get", "answer-for"));
      const miss = search.nearMisses[0];
      if (miss) {
        slot.append(Format.element("p", `Closest: ${miss.id}, ${miss.misses.join("; ")}.`, "answer-more"));
      }
    }
    const main = CompareView.mainProgram(estimate);
    if (main) {
      const cond = Format.element("p", "", "answer-cond");
      cond.append(Format.element("strong", `${main.name} terms`), Format.element("span", main.obligations));
      slot.append(cond);
    }
    const facts = [`${search.matches.length} of ${search.housesListed} listed houses fit`];
    if (best) {
      facts.push(`school ${Format.km(best.schoolKm)}`);
      if (best.hazards.length) {
        facts.push(best.hazards.join(", "));
      }
    }
    slot.append(Format.element("p", facts.join(" · "), "answer-more"));
    const actions = Format.element("div", "", "answer-actions");
    const door = Format.element("a", `Open ${town.name.split(" ")[0]}'s door →`, "button small");
    door.href = CompareView.doorUrl(town, best ? best.id : null, household.situation());
    door.target = "_blank";
    door.rel = "noopener";
    actions.append(door);
    slot.append(actions);
  }

  /**
   * Add one label and value to a list.
   *
   * :param list: The dl element.
   * :param label: The label.
   * :param value: The value.
   */
  static line(list, label, value) {
    const row = Format.element("div");
    row.append(Format.element("dt", label), Format.element("dd", value, "num"));
    list.append(row);
  }

  /**
   * Make the picture of who pays what: one bar per town, as long as the house's price and
   * repairs, split into the town's support and the rest. The table under it has the same
   * numbers in full.
   *
   * :param results: TownAsker results, in the towns' order.
   * :return: The figure element.
   */
  static bars(results) {
    const priced = results.filter((result) => result.ok && result.estimate.house);
    const figure = Format.element("figure", "", "bars");
    figure.append(Format.element("figcaption", "Who pays for the house", "bars-title"));
    const longest = Math.max(1, ...priced.map((result) => result.estimate.house.totalYen));
    for (const { town, best, estimate } of priced) {
      const { totalYen, youWouldPayYen } = estimate.house;
      const support = totalYen - youWouldPayYen;
      const row = Format.element("div", "", "bars-row");
      row.style.setProperty("--town-accent", town.theme.accent);
      const name = Format.element("p", town.name, "bars-town");
      name.append(Format.element("small", `${best.id}, ${Format.yenShort(totalYen)} with repairs`));
      const bar = Format.element("div", "", "bars-bar");
      bar.style.setProperty("--length", `${(100 * totalYen) / longest}%`);
      for (const [className, yen, words] of [["bars-you", youWouldPayYen, "You"], ["bars-support", support, "Town support"]]) {
        const part = Format.element("div", "", className);
        part.style.setProperty("--share", String(yen / totalYen));
        part.append(Format.element("span", words), Format.element("strong", Format.yenShort(yen), "num"));
        bar.append(part);
      }
      row.append(name, bar);
      figure.append(row);
    }
    return figure;
  }

  /**
   * Make the table that compares the towns that answered.
   *
   * :param results: TownAsker results, in the towns' order.
   * :return: The table element, or null when no town answered.
   */
  static table(results) {
    const answered = results.filter((result) => result.ok);
    if (!answered.length) {
      return null;
    }
    const table = Format.element("table", "", "compare");
    const head = Format.element("tr");
    head.append(Format.element("th", ""));
    for (const result of answered) {
      const cell = Format.element("th");
      cell.scope = "col";
      cell.append(Format.element("span", result.town.name, "compare-town"), Format.element("span", result.town.nameJa, "ja"));
      head.append(cell);
    }
    const thead = Format.element("thead");
    thead.append(head);
    table.append(thead);
    const pays = answered.map((result) => (result.estimate.house ? result.estimate.house.youWouldPayYen : null));
    const cheapest = Math.min(...pays.filter((value) => value !== null));
    const rows = [
      ["What you would pay", (result, index) => (pays[index] === null ? "No house fits" : Format.yenFull(pays[index])), (result, index) => pays[index] === cheapest],
      ["Best house", (result) => (result.best ? `${result.best.id} · ${result.best.layout} · built ${result.best.built}` : "—")],
      ["Price + repairs", (result) => (result.estimate.house ? Format.yenFull(result.estimate.house.totalYen) : "—")],
      ["Support for that house", (result) => (result.estimate.house ? Format.yenFull(result.estimate.house.supportYen) : "—")],
      ["Household support", (result) => Format.yenFull(result.estimate.likelyTotalYen)],
      ["Main condition", (result) => CompareView.condition(CompareView.mainProgram(result.estimate))],
      ["Elementary school", (result) => (result.best ? Format.km(result.best.schoolKm) : "—")],
      ["Hazard zone", (result) => (result.best ? result.best.hazards.join(", ") || "None" : "—")],
      ["From Tokyo", (result) => result.town.fromTokyo],
    ];
    const body = Format.element("tbody");
    for (const [label, value, best] of rows) {
      const row = Format.element("tr");
      const name = Format.element("th", label);
      name.scope = "row";
      row.append(name);
      answered.forEach((result, index) => {
        const cell = Format.element("td", value(result, index));
        if (best && best(result, index)) {
          cell.className = "best";
        }
        row.append(cell);
      });
      body.append(row);
    }
    table.append(body);
    return table;
  }
}
