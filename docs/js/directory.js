// Engawa's directory of towns, as its assistant and other sites read it.
import { TOWNS } from "./town-directory.js";

/**
 * Lists the towns Engawa can ask.
 */
export class Directory {
  /**
   * The towns, with their sites and the partner tool each one's network is in Engawa's
   * chat.
   *
   * :return: ok, the towns and a note.
   */
  static list() {
    return {
      ok: true,
      towns: TOWNS.map((town) => ({
        name: town.name,
        nameJa: town.nameJa,
        kind: town.kind,
        population: town.population,
        fromTokyo: town.fromTokyo,
        tagline: town.tagline,
        site: town.site,
        network: town.network,
        partnerTool: town.tool,
      })),
      note: "These are fictional demo towns. Each one publishes its houses and its support rules on its own site, and its own assistant answers from them.",
    };
  }
}
