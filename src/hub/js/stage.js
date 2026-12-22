// The page's motion: the paper screens that open on the view, depth as the page scrolls,
// sections that arrive as they come into sight, and the towns' numbers counting up. The
// page works without it, and it stays still for visitors who ask for less motion.

/**
 * Moves Engawa's page. It only adds classes and style values: it changes no text.
 */
class Stage {
  /**
   * How far each layer of the view shifts, as a share of the scrolled distance.
   */
  static DEPTH = { sky: 0.34, far: 0.26, sea: 0.17, boats: 0.17, gulls: 0.3, land: 0.08, veranda: 0 };

  /**
   * :param doc: The page's document.
   */
  constructor(doc) {
    this.doc = doc;
    this.hero = doc.querySelector(".hero");
    this.layers = [...doc.querySelectorAll("[data-depth]")];
    this.still = globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.waiting = false;
  }

  /**
   * Connect the page to scrolling and to the towns' answers.
   */
  start() {
    this.update();
    globalThis.addEventListener("scroll", () => this.request(), { passive: true });
    globalThis.addEventListener("resize", () => this.request(), { passive: true });
    if (this.still) {
      return;
    }
    this.doc.documentElement.classList.add("is-moving");
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-seen");
          seen.unobserve(entry.target);
        }
      }
    }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    for (const element of this.doc.querySelectorAll("[data-arrive]")) {
      seen.observe(element);
    }
    const answered = new MutationObserver((records) => {
      for (const record of records) {
        const card = record.target;
        if (card.classList.contains("is-done") && !card.dataset.counted) {
          card.dataset.counted = "yes";
          Stage.countUp(card.querySelector(".answer-big"));
        } else if (!card.classList.contains("is-done")) {
          delete card.dataset.counted;
        }
      }
    });
    for (const card of this.doc.querySelectorAll(".town-card")) {
      answered.observe(card, { attributes: true, attributeFilter: ["class"] });
    }
  }

  /**
   * Update once per frame, however often the page scrolls.
   */
  request() {
    if (this.waiting) {
      return;
    }
    this.waiting = true;
    globalThis.requestAnimationFrame(() => {
      this.waiting = false;
      this.update();
    });
  }

  /**
   * Set the top bar's state and the depth of the view.
   */
  update() {
    const top = globalThis.scrollY;
    const height = this.hero ? this.hero.offsetHeight : 0;
    this.doc.body.classList.toggle("at-top", top < height - 90);
    if (this.still || top > height) {
      return;
    }
    for (const layer of this.layers) {
      layer.style.transform = `translate3d(0, ${(top * Stage.DEPTH[layer.dataset.depth]).toFixed(1)}px, 0)`;
    }
  }

  /**
   * Count an amount up from zero. The element keeps its real text for screen readers; the
   * running number is drawn from a data attribute.
   *
   * :param element: The element with an amount such as "¥2.78M", or null.
   */
  static countUp(element) {
    const parts = /^(\D*)([\d.]+)(\D*)$/.exec(element?.textContent || "");
    if (!parts) {
      return;
    }
    const [, before, digits, after] = parts;
    const goal = Number(digits);
    const places = (digits.split(".")[1] || "").length;
    const begin = performance.now() + 650;
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - begin) / 1100));
      if (t === 1 || !element.isConnected) {
        element.removeAttribute("data-count");
        return;
      }
      element.dataset.count = `${before}${(goal * (1 - (1 - t) ** 4)).toFixed(places)}${after}`;
      globalThis.requestAnimationFrame(step);
    };
    element.dataset.count = `${before}0${after}`;
    globalThis.requestAnimationFrame(step);
  }
}

new Stage(document).start();
