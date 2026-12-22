// The read Engawa shares with every other agent site: its directory of towns. Another
// site's assistant can learn which towns publish their akiya banks and rules, and where.
// It reads nothing from the page and nothing about any visitor.
import { Directory } from "../js/directory.js";

/**
 * Registers the shared directory with the bridge.
 */
class BridgeActions {
  /**
   * Register the shared actions.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      name: "list_towns",
      description: "List the towns Engawa knows: name, kind, population, time from Tokyo, the town's site and its agent network. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Directory.list(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
