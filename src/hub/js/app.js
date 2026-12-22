// Starts Engawa's page. site-actions.js and site.js import App to reach the page.
import { HubPage } from "./hub-page.js";

/**
 * Holds the one HubPage of this document.
 */
export class App {
  static page = null;

  /**
   * Create and start the page once.
   *
   * :return: The page.
   */
  static start() {
    if (!App.page) {
      App.page = new HubPage(document);
      App.page.start();
    }
    return App.page;
  }
}

if (typeof document !== "undefined") {
  App.start();
}
