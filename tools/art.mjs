// Draws the sites' small pictures as SVG files: each house on its listing, the town crests
// and Engawa's mark. The landscapes are in print/. Run by tools/build.mjs.
// Flat shapes in full colour; every house is made from the data it shows.
import { mist } from "./print/strokes.mjs";

const f = (n) => Number(n.toFixed(1));
const pts = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");

/**
 * Mix two hex colours.
 *
 * :param a: The first colour, "#rrggbb".
 * :param b: The second colour.
 * :param t: How much of b, from 0 to 1.
 * :return: The mixed colour.
 */
export function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * A small seeded random generator, so every build draws the same picture.
 *
 * :param seed: Any integer.
 * :return: A function giving numbers from 0 to 1.
 */
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/**
 * A number from a text, for seeds.
 *
 * :param text: Any text.
 * :return: An integer.
 */
function hash(text) {
  let h = 2166136261;
  for (const ch of text) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * A smooth ridge line across the width, as an SVG path closed to the bottom.
 *
 * :param width: The picture's width.
 * :param bottom: The y of the bottom edge.
 * :param points: [x, y] points of the ridge, left to right.
 * :return: The path data.
 */
function ridge(width, bottom, points) {
  let d = `M0,${bottom} L${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const cx = (x0 + x1) / 2;
    d += ` C${f(cx)},${f(y0)} ${f(cx)},${f(y1)} ${f(x1)},${f(y1)}`;
  }
  return `${d} L${width},${bottom} Z`;
}

/**
 * Roof tile lines across a roof shape, clipped to it.
 *
 * :param id: A unique id for the clip path.
 * :param shape: The roof polygon points.
 * :param top: The highest y to draw lines from.
 * :param bottom: The lowest y.
 * :param color: The line colour.
 * :param step: The gap between lines.
 * :return: SVG markup.
 */
function tileLines(id, shape, top, bottom, color, step = 6) {
  let lines = "";
  for (let y = top + step; y < bottom; y += step) {
    lines += `<line x1="0" y1="${f(y)}" x2="480" y2="${f(y)}"/>`;
  }
  return `<clipPath id="${id}"><polygon points="${pts(shape)}"/></clipPath><g clip-path="url(#${id})" stroke="${color}" stroke-width="1.2" opacity=".55">${lines}</g>`;
}

/**
 * A sliding window with frames, as Japanese houses have.
 *
 * :param x: Left.
 * :param y: Top.
 * :param w: Width.
 * :param h: Height.
 * :param panes: How many sliding panes.
 * :param frame: The frame colour.
 * :return: SVG markup.
 */
function slidingWindow(x, y, w, h, panes, frame) {
  let out = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#9FE0F8" stroke="${frame}" stroke-width="2.2" rx="1"/>`;
  out += `<rect x="${f(x + 2)}" y="${f(y + 2)}" width="${f(w - 4)}" height="${f(h * 0.35)}" fill="#E9FBFF" opacity=".9"/>`;
  for (let i = 1; i < panes; i += 1) {
    const px = x + (w * i) / panes;
    out += `<line x1="${f(px)}" y1="${f(y)}" x2="${f(px)}" y2="${f(y + h)}" stroke="${frame}" stroke-width="2"/>`;
  }
  return out;
}

/**
 * Shoji screens: white paper panels with a wooden grid.
 *
 * :param x: Left.
 * :param y: Top.
 * :param w: Width.
 * :param h: Height.
 * :param panels: How many panels.
 * :param frame: The wood colour.
 * :return: SVG markup.
 */
function shoji(x, y, w, h, panels, frame) {
  let out = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#FBF7EC" stroke="${frame}" stroke-width="2"/>`;
  const pw = w / panels;
  for (let i = 0; i < panels; i += 1) {
    const px = x + pw * i;
    if (i) {
      out += `<line x1="${f(px)}" y1="${f(y)}" x2="${f(px)}" y2="${f(y + h)}" stroke="${frame}" stroke-width="2"/>`;
    }
    out += `<line x1="${f(px + pw / 2)}" y1="${f(y)}" x2="${f(px + pw / 2)}" y2="${f(y + h)}" stroke="${frame}" stroke-width=".8" opacity=".6"/>`;
    for (let r = 1; r < 4; r += 1) {
      out += `<line x1="${f(px)}" y1="${f(y + (h * r) / 4)}" x2="${f(px + pw)}" y2="${f(y + (h * r) / 4)}" stroke="${frame}" stroke-width=".8" opacity=".6"/>`;
    }
  }
  return out;
}

/**
 * A round shrub or garden tree.
 *
 * :param x: Centre x.
 * :param y: Ground y.
 * :param r: Size.
 * :param color: Leaf colour.
 * :return: SVG markup.
 */
function shrub(x, y, r, color) {
  return `<ellipse cx="${f(x)}" cy="${f(y - r * 0.7)}" rx="${f(r * 1.15)}" ry="${f(r * 0.8)}" fill="${color}"/><ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.95)}" rx="${f(r * 0.6)}" ry="${f(r * 0.45)}" fill="${mix(color, "#ffffff", 0.18)}"/>`;
}

/**
 * A garden tree with a trunk.
 *
 * :param x: Trunk x.
 * :param y: Ground y.
 * :param r: Crown size.
 * :param color: Leaf colour.
 * :return: SVG markup.
 */
function tree(x, y, r, color) {
  return `<rect x="${f(x - 3)}" y="${f(y - r * 1.4)}" width="6" height="${f(r * 1.4)}" fill="#5A3520"/><circle cx="${f(x)}" cy="${f(y - r * 1.75)}" r="${f(r)}" fill="${color}"/><circle cx="${f(x - r * 0.45)}" cy="${f(y - r * 2)}" r="${f(r * 0.55)}" fill="${mix(color, "#ffffff", 0.16)}"/>`;
}

/**
 * Vegetable field rows in front of a house.
 *
 * :param x: Left.
 * :param y: Top.
 * :param w: Width.
 * :param rows: Number of rows.
 * :param snowy: True for a field under snow.
 * :return: SVG markup.
 */
function field(x, y, w, rows, snowy) {
  let out = `<path d="M${f(x)},${f(y)} L${f(x + w)},${f(y)} L${f(x + w + 30)},${f(y + rows * 9 + 8)} L${f(x - 30)},${f(y + rows * 9 + 8)} Z" fill="${snowy ? "#D6E2FD" : "#9A5B2C"}"/>`;
  for (let r = 0; r < rows; r += 1) {
    const yy = y + 6 + r * 9;
    const inset = 28 - r * 4;
    if (snowy) {
      out += `<path d="M${f(x + inset - 20)},${f(yy)} Q${f(x + w / 2)},${f(yy - 3)} ${f(x + w - inset + 20)},${f(yy)}" stroke="#A3BAF6" stroke-width="3" fill="none"/>`;
    } else {
      for (let c = 0; c < 9; c += 1) {
        const cx = x + inset - 20 + ((w - 2 * inset + 40) * (c + 0.5)) / 9;
        out += `<ellipse cx="${f(cx)}" cy="${f(yy)}" rx="6.5" ry="4.6" fill="#B7EE4F"/>`;
      }
    }
  }
  return out;
}

/**
 * A white storehouse (kura) with a black base and a tiled roof.
 *
 * :param x: Left.
 * :param ground: Ground y.
 * :param roof: The roof colour.
 * :param snowy: True to put snow on the roof.
 * :return: SVG markup.
 */
function kura(x, ground, roof, snowy) {
  const w = 74;
  const top = ground - 92;
  let out = `<rect x="${f(x)}" y="${f(top + 22)}" width="${w}" height="${f(ground - top - 22)}" fill="#F6F2EA" stroke="#D9D0C2"/>`;
  out += `<rect x="${f(x)}" y="${f(ground - 30)}" width="${w}" height="30" fill="#3A3D42"/>`;
  for (let i = 1; i < 5; i += 1) {
    out += `<line x1="${f(x)}" y1="${f(ground - 30 + i * 6)}" x2="${f(x + w)}" y2="${f(ground - 30 + i * 6)}" stroke="#55595F" stroke-width="1"/>`;
  }
  out += `<rect x="${f(x + w / 2 - 9)}" y="${f(top + 36)}" width="18" height="16" fill="#3A3D42"/>`;
  out += `<polygon points="${pts([[x - 10, top + 24], [x + w + 10, top + 24], [x + w / 2, top]])}" fill="${roof}"/>`;
  if (snowy) {
    out += `<polygon points="${pts([[x - 8, top + 20], [x + w + 8, top + 20], [x + w / 2, top - 2], [x + w / 2, top - 6]])}" fill="#FFFFFF"/>`;
  }
  return out;
}

/**
 * What stands around the houses in each landscape: the sky, the sun (x, y, size, colour),
 * the ground and the leaves.
 */
const HOUSE_GROUNDS = {
  mountain: { sky: ["#22A974", "#FFF3C4"], sun: [372, 104, 62, "#FF4A1E"], ground: "#4FBE45", leaf: "#0D6E49" },
  sea: { sky: ["#2C97E4", "#FFF1CC"], sun: [112, 118, 62, "#FF4A1E"], ground: "#FFD37A", leaf: "#178358" },
  snow: { sky: ["#6F7BEA", "#FFD9E6"], sun: [384, 100, 56, "#FF4A1E"], ground: "#E6EEFF", leaf: "#26567A" },
};

/**
 * Draw one house of a listing.
 *
 * :param house: The house from a town's data, with its look.
 * :param landscape: mountain, sea or snow.
 * :return: The SVG document.
 */
export function houseSvg(house, landscape) {
  const look = house.look;
  const { roof, wall, trim } = look;
  const colours = HOUSE_GROUNDS[landscape];
  const snowy = landscape === "snow";
  const id = house.id.replace(/[^A-Za-z0-9]/g, "");
  const ground = 252;
  const { sky, sun, leaf } = colours;
  const groundColor = colours.ground;
  let back = `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${sun[3]}"/>`;
  if (landscape === "mountain") {
    back += `<path d="${ridge(480, 230, [[0, 150], [90, 108], [190, 146], [300, 96], [400, 134], [480, 112]])}" fill="#2FA58A"/>`;
    back += `<path d="${ridge(480, 250, [[0, 186], [120, 160], [250, 182], [360, 160], [480, 176]])}" fill="#128055"/>`;
  } else if (landscape === "sea" || (look.extras || []).includes("sea")) {
    back += '<rect x="0" y="160" width="480" height="90" fill="#0F93D6"/><rect x="0" y="160" width="480" height="7" fill="#8FE0F6"/>';
    for (let i = 0; i < 9; i += 1) {
      back += `<path d="M${14 + i * 54},${182 + (i % 3) * 15} q9,-6 18,0 t18,0" stroke="#C7F1FC" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    }
  } else if (snowy) {
    back += `<path d="M-20,230 L96,84 L150,150 L250,58 L350,170 L410,120 L520,230 Z" fill="#FFFFFF"/><path d="M96,84 L150,150 L120,230 L190,230 L250,58 L350,170 L330,230 L460,230 L410,120 L520,230 L200,230 Z" fill="#B3C3FA"/>`;
  }
  back += mist(20, 130, 260, 13, "#FFFFFF", hash(house.id), 2);
  let body = "";
  const extras = look.extras || [];
  const style = look.style;
  if (style === "two-storey") {
    const roofTop = [[134, 122], [346, 122], [318, 86], [162, 86]];
    body += `<rect x="142" y="178" width="196" height="${ground - 178}" fill="${wall}"/>`;
    body += `<rect x="152" y="120" width="176" height="60" fill="${mix(wall, "#ffffff", 0.15)}"/>`;
    body += `<polygon points="${pts([[130, 184], [350, 184], [340, 172], [140, 172]])}" fill="${roof}"/>`;
    body += `<polygon points="${pts(roofTop)}" fill="${roof}"/>` + tileLines(`t2${id}`, roofTop, 86, 122, mix(roof, "#ffffff", 0.35));
    if (snowy) {
      body += `<polygon points="${pts([[160, 90], [320, 90], [316, 82], [164, 82]])}" fill="#FFFFFF"/>`;
    }
    body += slidingWindow(162, 134, 58, 34, 2, trim) + slidingWindow(234, 134, 40, 34, 2, trim) + slidingWindow(286, 134, 32, 34, 2, trim);
    body += `<g stroke="${trim}" stroke-width="2"><line x1="160" y1="168" x2="226" y2="168"/></g>`;
    body += slidingWindow(156, 194, 92, 50, 4, trim);
    body += `<rect x="286" y="196" width="34" height="${ground - 196}" fill="${mix(trim, "#ffffff", 0.25)}" stroke="${trim}" stroke-width="2"/>`;
    body += `<line x1="303" y1="196" x2="303" y2="${ground}" stroke="${trim}" stroke-width="1.6"/>`;
    body += `<polygon points="${pts([[278, 196], [328, 196], [324, 188], [282, 188]])}" fill="${roof}"/>`;
  } else if (style === "farmhouse") {
    const lower = [[92, 178], [388, 178], [352, 124], [128, 124]];
    body += `<rect x="112" y="170" width="256" height="${ground - 170}" fill="${mix(trim, "#ffffff", 0.18)}"/>`;
    body += shoji(132, 186, 216, 50, 8, trim);
    body += `<polygon points="${pts(lower)}" fill="${roof}"/>` + tileLines(`tf${id}`, lower, 124, 178, mix(roof, "#ffffff", 0.3), 7);
    body += `<polygon points="${pts([[196, 126], [284, 126], [240, 88]])}" fill="${mix(trim, "#000000", 0.1)}"/>`;
    body += `<polygon points="${pts([[206, 124], [274, 124], [240, 95]])}" fill="${mix(wall, "#ffffff", 0.1)}"/>`;
    body += `<g stroke="${trim}" stroke-width="1.2">${[214, 226, 240, 254, 266].map((x) => `<line x1="${x}" y1="${x < 240 ? 124 - (x - 206) * 0.75 : 124 - (274 - x) * 0.75}" x2="${x}" y2="124"/>`).join("")}</g>`;
    body += `<polygon points="${pts([[184, 128], [296, 128], [240, 82]])}" fill="none" stroke="${roof}" stroke-width="7" stroke-linejoin="round"/>`;
    if (snowy) {
      body += `<polygon points="${pts([[128, 128], [352, 128], [342, 118], [138, 118]])}" fill="#FFFFFF"/>`;
    }
    body += `<rect x="124" y="236" width="232" height="8" fill="#B8865A"/><rect x="124" y="244" width="232" height="8" fill="#9C7049"/>`;
    for (const x of [126, 200, 280, 352]) {
      body += `<rect x="${x}" y="178" width="4" height="${ground - 178}" fill="${trim}"/>`;
    }
  } else if (style === "modern") {
    const roofShape = [[140, 128], [344, 112], [344, 104], [140, 120]];
    body += `<rect x="150" y="124" width="186" height="${ground - 124}" fill="${wall}"/>`;
    for (let y = 132; y < ground; y += 8) {
      body += `<line x1="150" y1="${y}" x2="336" y2="${y}" stroke="${mix(wall, "#000000", 0.06)}" stroke-width="1"/>`;
    }
    body += `<polygon points="${pts(roofShape)}" fill="${roof}"/>`;
    if (snowy) {
      body += `<polygon points="${pts([[142, 120], [342, 104], [342, 98], [142, 114]])}" fill="#FFFFFF"/>`;
    }
    body += slidingWindow(164, 140, 52, 36, 2, trim) + slidingWindow(232, 140, 30, 36, 1, trim) + slidingWindow(280, 140, 42, 36, 2, trim);
    body += slidingWindow(164, 192, 84, 52, 3, trim);
    body += `<rect x="276" y="194" width="30" height="${ground - 194}" fill="${mix(trim, "#ffffff", 0.3)}" stroke="${trim}" stroke-width="2"/>`;
    body += `<rect x="336" y="196" width="4" height="${ground - 196}" fill="#8C8C8C"/><rect x="420" y="196" width="4" height="${ground - 196}" fill="#8C8C8C"/>`;
    body += `<rect x="330" y="190" width="100" height="7" fill="#9AA3AB"/>`;
  } else if (style === "one-storey") {
    const roofShape = [[124, 186], [356, 186], [322, 136], [158, 136]];
    body += `<rect x="140" y="180" width="200" height="${ground - 180}" fill="${wall}"/>`;
    body += `<polygon points="${pts(roofShape)}" fill="${roof}"/>` + tileLines(`t1${id}`, roofShape, 136, 186, mix(roof, "#ffffff", 0.35));
    if (snowy) {
      body += `<polygon points="${pts([[156, 140], [324, 140], [318, 130], [162, 130]])}" fill="#FFFFFF"/>`;
    }
    body += slidingWindow(150, 196, 112, 40, 4, trim) + slidingWindow(280, 196, 46, 30, 2, trim);
    body += `<rect x="144" y="238" width="128" height="7" fill="#B8865A"/><rect x="144" y="245" width="128" height="7" fill="#9C7049"/>`;
  } else if (style === "machiya") {
    body += `<rect x="70" y="150" width="96" height="${ground - 150}" fill="#E3DACB"/><polygon points="${pts([[62, 152], [172, 152], [160, 132], [74, 132]])}" fill="#56606B"/>`;
    body += `<rect x="314" y="160" width="100" height="${ground - 160}" fill="#EAE2D4"/><polygon points="${pts([[306, 162], [420, 162], [408, 142], [318, 142]])}" fill="#5C6670"/>`;
    body += `<rect x="176" y="120" width="128" height="${ground - 120}" fill="${wall}"/>`;
    const roofShape = [[166, 124], [314, 124], [300, 96], [180, 96]];
    body += `<polygon points="${pts(roofShape)}" fill="${roof}"/>` + tileLines(`tm${id}`, roofShape, 96, 124, mix(roof, "#ffffff", 0.35));
    body += `<rect x="196" y="136" width="88" height="22" fill="${trim}"/>`;
    for (let x = 200; x < 284; x += 6) {
      body += `<rect x="${x}" y="138" width="3" height="18" fill="${mix(wall, "#ffffff", 0.2)}"/>`;
    }
    body += `<polygon points="${pts([[168, 178], [312, 178], [304, 166], [176, 166]])}" fill="${roof}"/>`;
    body += `<rect x="184" y="182" width="112" height="${ground - 182}" fill="${trim}"/>`;
    for (let x = 188; x < 292; x += 5) {
      body += `<rect x="${x}" y="184" width="2.4" height="${ground - 186}" fill="${mix(trim, "#ffffff", 0.45)}"/>`;
    }
  } else if (style === "snow") {
    const base = 198;
    body += `<rect x="150" y="${base}" width="180" height="${ground - base}" fill="#C9CCCF"/>`;
    if (extras.includes("garage")) {
      body += `<rect x="168" y="${base + 10}" width="84" height="${ground - base - 10}" fill="#AEB4BA"/>`;
      for (let y = base + 16; y < ground; y += 6) {
        body += `<line x1="168" y1="${y}" x2="252" y2="${y}" stroke="#949BA2" stroke-width="1.2"/>`;
      }
      body += `<rect x="268" y="${base + 14}" width="40" height="${ground - base - 14}" fill="${mix(trim, "#ffffff", 0.3)}" stroke="${trim}" stroke-width="2"/>`;
    }
    body += `<rect x="150" y="128" width="180" height="${base - 128}" fill="${wall}"/>`;
    body += slidingWindow(166, 146, 44, 36, 2, trim) + slidingWindow(222, 146, 36, 36, 2, trim) + slidingWindow(272, 146, 44, 36, 2, trim);
    const roofShape = [[132, 134], [348, 134], [240, 58]];
    body += `<polygon points="${pts(roofShape)}" fill="${roof}"/>`;
    for (let x = 150; x < 340; x += 14) {
      const yTop = 134 - (x < 240 ? (x - 132) : (348 - x)) * (76 / 108);
      body += `<line x1="${f(x)}" y1="${f(yTop)}" x2="${f(x)}" y2="134" stroke="${mix(roof, "#ffffff", 0.3)}" stroke-width="1.4" opacity=".7"/>`;
    }
    body += `<polygon points="${pts([[150, 118], [240, 56], [330, 118], [312, 120], [240, 72], [168, 120]])}" fill="#FFFFFF"/>`;
    body += `<path d="M120,${ground} q30,-22 64,-6 q20,-14 46,-2 L230,${ground} Z" fill="#FFFFFF"/>`;
    body += `<path d="M300,${ground} q26,-20 58,-8 q18,-10 52,4 L410,${ground} Z" fill="#FFFFFF"/>`;
  }
  let front = "";
  if (extras.includes("storehouse")) {
    front += kura(style === "farmhouse" ? 392 : 360, ground, mix(roof, "#000000", 0.1), snowy);
  }
  if (extras.includes("garden") || !snowy) {
    front += shrub(style === "machiya" ? 60 : 112, ground, 16, leaf) + shrub(style === "machiya" ? 430 : 372, ground, 13, mix(leaf, "#000000", 0.08));
    if (!extras.includes("storehouse") && style !== "machiya") {
      front += tree(410, ground, 22, mix(leaf, "#ffffff", 0.05));
    }
  }
  if (extras.includes("field")) {
    front += field(150, ground + 14, 180, 4, snowy);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="16 28 448 292" role="img" aria-label="${house.title}">
<defs><linearGradient id="sky${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
<rect width="480" height="320" fill="url(#sky${id})"/>
${back}
<rect x="0" y="${ground - 6}" width="480" height="${320 - ground + 6}" fill="${groundColor}"/>
<ellipse cx="240" cy="${ground + 2}" rx="178" ry="7" fill="#10131F" opacity=".22"/>
${body}
${front}
</svg>`;
  return svg;
}

/**
 * A town's crest: its first kanji in a round mark, in the town's colour.
 *
 * :param town: The town's data.
 * :return: The SVG document.
 */
export function crestSvg(town) {
  const glyph = { mountain: "M14,40 L26,20 L32,29 L38,22 L50,40 Z", sea: "M12,36 q6,-6 12,0 t12,0 t12,0 M12,44 q6,-6 12,0 t12,0 t12,0", snow: "M32,14 L32,50 M16,23 L48,41 M48,23 L16,41" }[town.landscape];
  const stroke = town.landscape === "mountain" ? "" : ` stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" fill="none"`;
  const fill = town.landscape === "mountain" ? ` fill="#FFFFFF"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="${town.theme.accent}"/><circle cx="32" cy="32" r="25" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity=".6"/><path d="${glyph}"${stroke}${fill}/></svg>`;
}

/**
 * Engawa's mark: the sun over a veranda's boards.
 *
 * :return: The SVG document.
 */
export function engawaMarkSvg() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0A5FCB"/><circle cx="32" cy="32" r="20" fill="#FF3D14"/><rect y="40" width="64" height="24" fill="#F2AE66"/><path d="M0,40h64M0,48h64" stroke="#7A4220" stroke-width="3"/><path d="M40,48v16M18,40v8" stroke="#7A4220" stroke-width="2"/></svg>';
}
