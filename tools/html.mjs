// Small helpers for writing the sites' HTML at build time.

/**
 * Escapes text and formats numbers for the generated pages.
 */
export class Html {
  /**
   * Escape text for HTML content and attribute values.
   *
   * :param value: The text.
   * :return: The escaped text.
   */
  static escape(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  /**
   * Format a whole number with thousands separators.
   *
   * :param value: The number.
   * :return: Such as "41,000".
   */
  static number(value) {
    return Math.round(value).toLocaleString("en-US");
  }

  /**
   * Format yen in full.
   *
   * :param value: The amount in yen.
   * :return: Such as "¥2,800,000".
   */
  static yen(value) {
    return `¥${Html.number(value)}`;
  }

  /**
   * Format yen briefly, such as "¥1.8M" or "¥300k".
   *
   * :param value: The amount in yen.
   * :return: The short form.
   */
  static yenShort(value) {
    if (value >= 1000000) {
      return `¥${Number((value / 1000000).toFixed(1))}M`;
    }
    if (value >= 1000) {
      return `¥${Math.round(value / 1000)}K`;
    }
    return `¥${value}`;
  }

  /**
   * Format a distance in kilometres.
   *
   * :param value: The distance.
   * :return: Such as "1.2 km".
   */
  static km(value) {
    return `${Number(value).toFixed(1)} km`;
  }
}
