// Registers Engawa's operations with the agent runtime. agent-manifest.json loads this
// module through "actions.module"; the names in "actions.agentTools" become website_*
// tools. Each action wraps the page's own operation, so the chat and the form share one
// household.
import { App } from "./js/app.js";
import { Household } from "./js/household.js";

/**
 * Describes Engawa's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.getHousehold());
    actions.register(SiteActions.setHousehold());
    actions.register(SiteActions.listTowns());
  }

  /**
   * The household's properties, as the form holds them.
   *
   * :return: The JSON Schema properties.
   */
  static householdProperties() {
    return {
      adults: { type: "integer", minimum: 1, maximum: 6, description: "Adults moving." },
      childrenAges: {
        type: "array",
        maxItems: 8,
        items: { type: "integer", minimum: 0, maximum: 25 },
        description: "Each child's age, such as [3, 7]. [] for no children.",
      },
      yearsIn23Wards: { type: "integer", minimum: 0, maximum: 10, description: "Of the last 10 years, how many they lived in or commuted to Tokyo's 23 wards." },
      livedThereLastYear: { type: "boolean", description: "True when those years include the whole year before the move." },
      work: { type: "string", enum: Object.keys(Household.WORK), description: "local_job, remote_only (keep current jobs), startup or undecided." },
      budgetYen: { type: "integer", minimum: 0, maximum: 200000000, description: "Most they will spend on price plus repairs, in yen, before support." },
      maxSchoolKm: { type: "number", minimum: 0, maximum: 50, description: "Farthest the elementary school may be, in km." },
      minRooms: { type: "integer", minimum: 1, maximum: 10, description: "Fewest rooms." },
      needs: {
        type: "array",
        maxItems: 5,
        items: { type: "string", enum: Object.keys(Household.NEEDS) },
        description: "Must-haves: garden, parking, outside_hazard_zones, field or engawa.",
      },
    };
  }

  /**
   * Read the household on the page.
   *
   * :return: The action definition.
   */
  static getHousehold() {
    return {
      name: "get_household",
      description: "Read the household on Engawa's form, the line (requestText, at most 140 characters, no name or contact) to send each town word for word, and each town's partner tool. Changes nothing. Call it before you ask the towns, and again in each turn: the visitor can also change the form.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getHousehold(),
    };
  }

  /**
   * Change the household on the page.
   *
   * :return: The action definition.
   */
  static setHousehold() {
    return {
      name: "set_household",
      description: "Call it only when the visitor asks or tells you about their household or what they need: change only the values they gave on Engawa's form, keeping the rest. Returns the new requestText, or ok false with a reason. Never takes names or contacts.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: SiteActions.householdProperties(),
      },
      execute: (args) => App.page.setHousehold(args),
    };
  }

  /**
   * List the towns.
   *
   * :return: The action definition.
   */
  static listTowns() {
    return {
      name: "list_towns",
      description: "List the towns Engawa can ask: name, kind, population, time from Tokyo, site and partner tool. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.listTowns(),
    };
  }
}

export const registerActions = SiteActions.registerActions;
