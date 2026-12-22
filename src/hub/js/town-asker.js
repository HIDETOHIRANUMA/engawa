// Runs each town's own published rules in this tab, with no AI model and no key.
//
// Each town's bridge page loads in a hidden frame from the town's own site, with the
// town's own code. Engawa asks it to search the akiya bank and to work out the support,
// and the answer comes back to this tab. The town's site serves only static files, so
// nothing about the household reaches the town: it stays in this browser.
import { ActionBridgeClient } from "../runtime/action-transport.js";

/**
 * Asks one town, through its bridge, what fits a household.
 */
export class TownAsker {
  /**
   * The count of requests made from this page, for unique request ids.
   */
  static count = 0;

  /**
   * Ask one town for its best houses and its support for a household.
   *
   * :param town: The town's directory entry.
   * :param household: The Household.
   * :return: ok with search, estimate and best (the cheapest fitting house or null), or
   *   ok false with the reason.
   */
  static async ask(town, household) {
    const client = new ActionBridgeClient(town.bridge, "Engawa");
    try {
      await client.connect(false);
      const search = await TownAsker.run(client, "find_houses", household.criteria());
      if (!search || search.ok === false) {
        return { ok: false, town: town, reason: search ? search.reason : "The town gave no answer." };
      }
      const best = search.matches.length ? search.matches[0] : null;
      const args = best ? { ...household.facts(), houseId: best.id } : household.facts();
      const estimate = await TownAsker.run(client, "estimate_support", args);
      if (!estimate || estimate.ok === false) {
        return { ok: false, town: town, reason: estimate ? estimate.reason : "The town gave no estimate." };
      }
      return { ok: true, town: town, search: search, estimate: estimate, best: best };
    } catch (error) {
      return { ok: false, town: town, reason: `Could not reach ${town.name}'s site: ${error.message}` };
    } finally {
      client.dispose();
    }
  }

  /**
   * Run one of the town's shared reads.
   *
   * :param client: The connected bridge client.
   * :param name: The action's name.
   * :param args: Its arguments.
   * :return: The town's result.
   */
  static run(client, name, args) {
    TownAsker.count += 1;
    return client.request("execute", {
      name: name,
      args: args,
      requestId: `engawa-${Date.now()}-${TownAsker.count}`,
      slyData: {},
    });
  }
}
