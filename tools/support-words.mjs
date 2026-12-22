// Plain words for a support programme's amount rule, for the rules table.
import { Html } from "./html.mjs";

/**
 * Describes amount rules in plain words, with the numbers from town-data.js.
 */
export class SupportWords {
  /**
   * Describe one amount rule as HTML.
   *
   * :param amount: The rule from town-data.js.
   * :return: The HTML.
   */
  static amount(amount) {
    const big = (text) => `<strong class="num">${text}</strong>`;
    switch (amount.kind) {
      case "household": {
        const child = amount.perChildUnder18 ? `<small>plus ${Html.yen(amount.perChildUnder18)} for each child under 18</small>` : "";
        return `${big(Html.yen(amount.household))}<small>per household (${Html.yen(amount.single)} if you move alone)</small>${child}`;
      }
      case "flat":
        return `${big(Html.yen(amount.household))}<small>per household (${Html.yen(amount.single)} if you move alone)</small>`;
      case "perChild":
        return `${big(Html.yen(amount.perChild))}<small>for each child under ${amount.underAge}</small>`;
      case "annual":
        return `${big(Html.yen(amount.perYear))}<small>a year for ${amount.years} winters (${Html.yen(amount.perYear * amount.years)} in all)</small>`;
      case "share": {
        const share = SupportWords.share(amount.rate);
        const of = amount.of === "price" ? "the price" : "the repair cost";
        return `${big(share)}<small>of ${of}, up to ${Html.yen(amount.cap)}</small>`;
      }
      default:
        throw new Error(`Unknown amount rule ${amount.kind}.`);
    }
  }

  /**
   * Describe one amount rule as one big figure and a few words, for the band of key
   * numbers under a town's hero.
   *
   * :param amount: The rule from town-data.js.
   * :return: big, such as "¥1M", and small, such as "plus ¥1M a child".
   */
  static headline(amount) {
    switch (amount.kind) {
      case "household":
        return { big: Html.yenShort(amount.household), small: amount.perChildUnder18 ? `plus ${Html.yenShort(amount.perChildUnder18)} a child` : "a household" };
      case "flat":
        return { big: Html.yenShort(amount.household), small: "a household" };
      case "perChild":
        return { big: Html.yenShort(amount.perChild), small: "a child" };
      case "annual":
        return { big: Html.yenShort(amount.perYear), small: "a year" };
      case "share":
        return { big: SupportWords.share(amount.rate), small: `of the ${amount.of === "price" ? "price" : "repairs"}, up to ${Html.yenShort(amount.cap)}` };
      default:
        throw new Error(`Unknown amount rule ${amount.kind}.`);
    }
  }

  /**
   * Say a rate as a fraction people use, such as "Half" or "A third".
   *
   * :param rate: The rate, such as 0.5.
   * :return: The words.
   */
  static share(rate) {
    if (Math.abs(rate - 0.5) < 0.001) {
      return "Half";
    }
    if (Math.abs(rate - 1 / 3) < 0.001) {
      return "A third";
    }
    return `${Math.round(rate * 100)}%`;
  }
}
