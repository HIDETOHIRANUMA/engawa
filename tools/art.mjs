// Draws the sites' pictures as SVG files: each town's landscape, each house on its
// listing, the town crests and Engawa's veranda panorama. Run by tools/build.mjs.
// Flat shapes and soft colours only; every picture is made from the data it shows.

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
  let out = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#CFE2EC" stroke="${frame}" stroke-width="2.2" rx="1"/>`;
  out += `<rect x="${f(x + 2)}" y="${f(y + 2)}" width="${f(w - 4)}" height="${f(h * 0.35)}" fill="#E8F2F7" opacity=".8"/>`;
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
  return `<rect x="${f(x - 3)}" y="${f(y - r * 1.4)}" width="6" height="${f(r * 1.4)}" fill="#7A5A40"/><circle cx="${f(x)}" cy="${f(y - r * 1.75)}" r="${f(r)}" fill="${color}"/><circle cx="${f(x - r * 0.45)}" cy="${f(y - r * 2)}" r="${f(r * 0.55)}" fill="${mix(color, "#ffffff", 0.16)}"/>`;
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
  let out = `<path d="M${f(x)},${f(y)} L${f(x + w)},${f(y)} L${f(x + w + 30)},${f(y + rows * 9 + 8)} L${f(x - 30)},${f(y + rows * 9 + 8)} Z" fill="${snowy ? "#EEF3F8" : "#B88A5E"}"/>`;
  for (let r = 0; r < rows; r += 1) {
    const yy = y + 6 + r * 9;
    const inset = 28 - r * 4;
    if (snowy) {
      out += `<path d="M${f(x + inset - 20)},${f(yy)} Q${f(x + w / 2)},${f(yy - 3)} ${f(x + w - inset + 20)},${f(yy)}" stroke="#D5DFEA" stroke-width="3" fill="none"/>`;
    } else {
      for (let c = 0; c < 9; c += 1) {
        const cx = x + inset - 20 + ((w - 2 * inset + 40) * (c + 0.5)) / 9;
        out += `<ellipse cx="${f(cx)}" cy="${f(yy)}" rx="5.5" ry="3.4" fill="#6E9B4F"/>`;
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
 * Draw one house of a listing.
 *
 * :param house: The house from a town's data, with its look.
 * :param landscape: mountain, sea or snow.
 * :return: The SVG document.
 */
export function houseSvg(house, landscape) {
  const look = house.look;
  const roof = look.roof;
  const wall = look.wall;
  const trim = look.trim;
  const snowy = landscape === "snow";
  const id = house.id.replace(/[^A-Za-z0-9]/g, "");
  const ground = 252;
  const sky = { mountain: ["#DCEFE6", "#F6FBF7"], sea: ["#D7EAF6", "#F5FAFD"], snow: ["#E1E9F3", "#F8FAFD"] }[landscape];
  const groundColor = { mountain: "#CFE2BE", sea: "#E6DFCF", snow: "#F7F9FC" }[landscape];
  const leaf = { mountain: "#5E9A5A", sea: "#6C9C6A", snow: "#6E8F7A" }[landscape];
  let back = "";
  if (landscape === "mountain") {
    back += `<path d="${ridge(480, 210, [[0, 150], [90, 118], [190, 140], [300, 104], [400, 130], [480, 112]])}" fill="#A9CFAE"/>`;
    back += `<path d="${ridge(480, 230, [[0, 180], [120, 160], [250, 176], [360, 158], [480, 172]])}" fill="#8CBF93"/>`;
  } else if (landscape === "sea" || (look.extras || []).includes("sea")) {
    back += `<rect x="0" y="168" width="480" height="70" fill="#8FC2E2"/><rect x="0" y="168" width="480" height="6" fill="#B9DBEF"/>`;
    for (let i = 0; i < 7; i += 1) {
      back += `<path d="M${30 + i * 66},${190 + (i % 3) * 12} q8,-4 16,0" stroke="#E3F1FA" stroke-width="2" fill="none"/>`;
    }
  } else if (snowy) {
    back += `<path d="${ridge(480, 210, [[0, 140], [110, 96], [230, 134], [330, 90], [480, 128]])}" fill="#D9E3EE"/>`;
    back += `<path d="${ridge(480, 230, [[0, 176], [140, 156], [260, 170], [380, 150], [480, 166]])}" fill="#EAF0F6"/>`;
  }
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
<ellipse cx="240" cy="${ground + 2}" rx="170" ry="6" fill="#000000" opacity=".06"/>
${body}
${front}
</svg>`;
  return svg;
}

/**
 * Draw a town's landscape for the top of its page, or a thumbnail of it.
 *
 * :param landscape: mountain, sea or snow.
 * :param width: The picture's width.
 * :param height: The picture's height.
 * :param seed: Text for the picture's random details.
 * :return: The SVG markup of the scene, without the svg element.
 */
export function landscapeScene(landscape, width, height, seed) {
  const rnd = seeded(hash(seed));
  const W = width;
  const H = height;
  let out = "";
  const house = (x, y, s, roofColor, snowy) => {
    let h = `<rect x="${f(x - 14 * s)}" y="${f(y - 14 * s)}" width="${f(28 * s)}" height="${f(14 * s)}" fill="#F4ECDD"/>`;
    h += `<polygon points="${pts([[x - 18 * s, y - 13 * s], [x + 18 * s, y - 13 * s], [x + 11 * s, y - 24 * s], [x - 11 * s, y - 24 * s]])}" fill="${roofColor}"/>`;
    if (snowy) {
      h += `<polygon points="${pts([[x - 12 * s, y - 22 * s], [x + 12 * s, y - 22 * s], [x + 10 * s, y - 26 * s], [x - 10 * s, y - 26 * s]])}" fill="#FFFFFF"/>`;
    }
    h += `<rect x="${f(x - 8 * s)}" y="${f(y - 10 * s)}" width="${f(6 * s)}" height="${f(5 * s)}" fill="#BFD6E2"/>`;
    return h;
  };
  if (landscape === "mountain") {
    out += `<rect width="${W}" height="${H}" fill="url(#skyM${seed})"/>`;
    out += `<path d="${ridge(W, H, [[0, H * 0.42], [W * 0.18, H * 0.2], [W * 0.36, H * 0.38], [W * 0.55, H * 0.16], [W * 0.75, H * 0.36], [W, H * 0.24]])}" fill="#B9D9C2"/>`;
    out += `<rect x="0" y="${f(H * 0.4)}" width="${W}" height="${f(H * 0.05)}" fill="#FFFFFF" opacity=".55"/>`;
    out += `<path d="${ridge(W, H, [[0, H * 0.56], [W * 0.22, H * 0.42], [W * 0.46, H * 0.55], [W * 0.7, H * 0.4], [W, H * 0.52]])}" fill="#93C49C"/>`;
    // Tea terraces: rows of round bushes on the near hill.
    out += `<path d="${ridge(W, H, [[0, H * 0.7], [W * 0.3, H * 0.58], [W * 0.62, H * 0.68], [W, H * 0.6]])}" fill="#7DB37F"/>`;
    for (let r = 0; r < 7; r += 1) {
      const y = H * (0.68 + r * 0.045);
      out += `<path d="M${f(-20)},${f(y + 10)} Q${f(W * 0.3)},${f(y - 18)} ${f(W * 0.62)},${f(y + 2)} T${f(W + 20)},${f(y - 6)}" stroke="#5E9E62" stroke-width="${f(5 + r)}" stroke-linecap="round" fill="none" opacity=".75"/>`;
    }
    // Cedar trees on the ridges.
    for (let i = 0; i < 26; i += 1) {
      const x = rnd() * W;
      const y = H * (0.42 + rnd() * 0.14);
      const s = 0.6 + rnd() * 0.7;
      out += `<polygon points="${pts([[x, y - 38 * s], [x - 9 * s, y], [x + 9 * s, y]])}" fill="${rnd() > 0.5 ? "#3F7A51" : "#4C8A5C"}"/>`;
    }
    for (let i = 0; i < 6; i += 1) {
      out += house(W * (0.12 + i * 0.15 + rnd() * 0.05), H * (0.6 + rnd() * 0.08), 0.9 + rnd() * 0.4, rnd() > 0.5 ? "#5B6B78" : "#6E7A70", false);
    }
    out += `<rect x="0" y="${f(H * 0.62)}" width="${W}" height="${f(H * 0.035)}" fill="#FFFFFF" opacity=".35"/>`;
  } else if (landscape === "sea") {
    out += `<rect width="${W}" height="${H}" fill="url(#skyS${seed})"/>`;
    out += `<path d="${ridge(W, H, [[0, H * 0.4], [W * 0.15, H * 0.3], [W * 0.32, H * 0.42], [W * 0.5, H * 0.5], [W, H * 0.52]])}" fill="#A8CFB4"/>`;
    out += `<rect x="0" y="${f(H * 0.5)}" width="${W}" height="${f(H * 0.5)}" fill="#7FB8DC"/>`;
    out += `<rect x="0" y="${f(H * 0.5)}" width="${W}" height="${f(H * 0.02)}" fill="#B6DAEE"/>`;
    for (let i = 0; i < 30; i += 1) {
      const x = rnd() * W;
      const y = H * (0.56 + rnd() * 0.4);
      out += `<path d="M${f(x)},${f(y)} q${f(10)},-5 ${f(20)},0" stroke="#D8ECF7" stroke-width="2" fill="none" opacity=".9"/>`;
    }
    // A town on the hillside by the harbour.
    out += `<path d="M0,${f(H * 0.62)} L0,${f(H * 0.36)} C${f(W * 0.12)},${f(H * 0.33)} ${f(W * 0.3)},${f(H * 0.38)} ${f(W * 0.42)},${f(H * 0.5)} C${f(W * 0.47)},${f(H * 0.55)} ${f(W * 0.5)},${f(H * 0.6)} ${f(W * 0.52)},${f(H * 0.62)} Z" fill="#BFDCC4"/>`;
    for (let i = 0; i < 12; i += 1) {
      out += house(W * (0.03 + (i % 6) * 0.065 + rnd() * 0.02), H * (0.44 + Math.floor(i / 6) * 0.08 + rnd() * 0.02), 0.8 + rnd() * 0.3, rnd() > 0.5 ? "#3E5A73" : "#4A4F57", false);
    }
    out += `<path d="M${f(W * 0.38)},${f(H * 0.62)} L${f(W * 0.62)},${f(H * 0.62)} L${f(W * 0.62)},${f(H * 0.645)} L${f(W * 0.38)},${f(H * 0.645)} Z" fill="#D7D2C8"/>`;
    const lx = W * 0.62;
    out += `<rect x="${f(lx - 6)}" y="${f(H * 0.5)}" width="12" height="${f(H * 0.12)}" fill="#FFFFFF"/><rect x="${f(lx - 6)}" y="${f(H * 0.53)}" width="12" height="${f(H * 0.025)}" fill="#D2553E"/><polygon points="${pts([[lx - 9, H * 0.5], [lx + 9, H * 0.5], [lx, H * 0.47]])}" fill="#D2553E"/>`;
    for (let i = 0; i < 3; i += 1) {
      const bx = W * (0.7 + i * 0.09);
      const by = H * (0.7 + i * 0.07);
      out += `<path d="M${f(bx - 22)},${f(by)} L${f(bx + 22)},${f(by)} L${f(bx + 16)},${f(by + 9)} L${f(bx - 16)},${f(by + 9)} Z" fill="#F3EFE6"/><rect x="${f(bx - 4)}" y="${f(by - 12)}" width="12" height="12" fill="#D2553E"/>`;
    }
    for (let i = 0; i < 5; i += 1) {
      const gx = W * (0.55 + rnd() * 0.4);
      const gy = H * (0.1 + rnd() * 0.2);
      out += `<path d="M${f(gx - 7)},${f(gy)} q7,-6 7,0 q0,-6 7,0" stroke="#7A8C99" stroke-width="1.6" fill="none"/>`;
    }
  } else {
    out += `<rect width="${W}" height="${H}" fill="url(#skyY${seed})"/>`;
    out += `<path d="${ridge(W, H, [[0, H * 0.36], [W * 0.2, H * 0.14], [W * 0.42, H * 0.34], [W * 0.62, H * 0.12], [W * 0.84, H * 0.32], [W, H * 0.22]])}" fill="#E4EBF3"/>`;
    out += `<path d="${ridge(W, H, [[0, H * 0.36], [W * 0.2, H * 0.14], [W * 0.3, H * 0.24]])}" fill="#CED9E6" opacity=".7"/>`;
    out += `<path d="${ridge(W, H, [[0, H * 0.58], [W * 0.25, H * 0.46], [W * 0.5, H * 0.56], [W * 0.78, H * 0.44], [W, H * 0.54]])}" fill="#F2F5F9"/>`;
    for (let i = 0; i < 22; i += 1) {
      const x = rnd() * W;
      const y = H * (0.48 + rnd() * 0.12);
      const s = 0.6 + rnd() * 0.6;
      out += `<polygon points="${pts([[x, y - 34 * s], [x - 10 * s, y], [x + 10 * s, y]])}" fill="#5E7F73"/><polygon points="${pts([[x, y - 34 * s], [x - 5 * s, y - 18 * s], [x + 5 * s, y - 18 * s]])}" fill="#FFFFFF"/>`;
    }
    out += `<path d="${ridge(W, H, [[0, H * 0.72], [W * 0.35, H * 0.64], [W * 0.7, H * 0.7], [W, H * 0.64]])}" fill="#FFFFFF"/>`;
    // The cleared road into the village, drawn under the houses so it ends at one.
    const road = `M${f(W * 0.36)},${f(H + 10)} C${f(W * 0.4)},${f(H * 0.9)} ${f(W * 0.47)},${f(H * 0.8)} ${f(W * 0.5)},${f(H * 0.7)}`;
    out += `<path d="${road}" stroke="#D2DBE7" stroke-width="30" fill="none"/><path d="${road}" stroke="#C3CEDC" stroke-width="2" stroke-dasharray="14 10" fill="none"/>`;
    for (let i = 0; i < 7; i += 1) {
      const x = W * (0.08 + i * 0.13 + rnd() * 0.04);
      const y = H * (0.68 + rnd() * 0.05);
      const s = 1 + rnd() * 0.4;
      out += `<rect x="${f(x - 14 * s)}" y="${f(y - 16 * s)}" width="${f(28 * s)}" height="${f(16 * s)}" fill="#F1E7D8"/><polygon points="${pts([[x - 18 * s, y - 15 * s], [x + 18 * s, y - 15 * s], [x, y - 40 * s]])}" fill="#5C6E85"/><polygon points="${pts([[x - 15 * s, y - 18 * s], [x, y - 42 * s], [x + 15 * s, y - 18 * s], [x + 11 * s, y - 18 * s], [x, y - 34 * s], [x - 11 * s, y - 18 * s]])}" fill="#FFFFFF"/>`;
    }
    // Foreground: drifts, the cleared road into the village with snow poles, and a
    // persimmon tree keeping its fruit in the snow.
    out += `<path d="M0,${f(H * 0.84)} C${f(W * 0.2)},${f(H * 0.77)} ${f(W * 0.45)},${f(H * 0.88)} ${f(W * 0.7)},${f(H * 0.8)} C${f(W * 0.85)},${f(H * 0.76)} ${f(W * 0.95)},${f(H * 0.83)} ${W},${f(H * 0.82)} L${W},${H} L0,${H} Z" fill="#EDF2F8"/>`;
    const near = `nearY${String(seed).replace(/[^A-Za-z0-9]/g, "")}`;
    out += `<clipPath id="${near}"><rect x="0" y="${f(H * 0.76)}" width="${W}" height="${f(H * 0.26)}"/></clipPath><g clip-path="url(#${near})"><path d="${road}" stroke="#D2DBE7" stroke-width="30" fill="none"/><path d="${road}" stroke="#C3CEDC" stroke-width="2" stroke-dasharray="14 10" fill="none"/></g>`;
    // Snow poles beside the road, placed along the road's curve.
    const curve = [[W * 0.36, H + 10], [W * 0.4, H * 0.9], [W * 0.47, H * 0.8], [W * 0.5, H * 0.7]];
    for (let i = 0; i < 6; i += 1) {
      const t = 0.08 + i * 0.13;
      const u = 1 - t;
      const px = u * u * u * curve[0][0] + 3 * u * u * t * curve[1][0] + 3 * u * t * t * curve[2][0] + t * t * t * curve[3][0] + 24 - t * 10;
      const py = u * u * u * curve[0][1] + 3 * u * u * t * curve[1][1] + 3 * u * t * t * curve[2][1] + t * t * t * curve[3][1];
      if (py < H * 0.77) {
        continue;
      }
      const ph = 30 - t * 16;
      out += `<rect x="${f(px)}" y="${f(py - ph)}" width="3" height="${f(ph)}" fill="#C6533A"/><rect x="${f(px)}" y="${f(py - ph)}" width="3" height="${f(ph * 0.3)}" fill="#FFFFFF"/>`;
    }
    const tx = W * 0.055;
    const ty = H * 0.97;
    out += `<path d="M${f(tx)},${f(ty)} C${f(tx + 4)},${f(ty - 40)} ${f(tx - 6)},${f(ty - 70)} ${f(tx + 2)},${f(ty - 96)}" stroke="#6E5A4A" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    for (const [dx, dy, ex, ey] of [[0, -60, -46, -98], [1, -72, 40, -110], [2, -90, -20, -128], [2, -86, 30, -132], [-1, -40, 38, -66]]) {
      out += `<path d="M${f(tx + dx)},${f(ty + dy)} Q${f(tx + (dx + ex) / 2)},${f(ty + dy - 8)} ${f(tx + ex)},${f(ty + ey)}" stroke="#6E5A4A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${f(tx + dx + (ex - dx) * 0.3)},${f(ty + dy - 6)} Q${f(tx + (dx + ex) / 2)},${f(ty + dy - 13)} ${f(tx + ex)},${f(ty + ey - 3)}" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    for (const [dx, dy] of [[-40, -92], [-28, -86], [34, -104], [24, -96], [-16, -120], [26, -124], [30, -66], [18, -60], [-8, -110]]) {
      out += `<circle cx="${f(tx + dx)}" cy="${f(ty + dy)}" r="5.5" fill="#E2762C"/><circle cx="${f(tx + dx - 1.5)}" cy="${f(ty + dy - 1.8)}" r="1.6" fill="#F6B37A"/>`;
    }
    out += `<ellipse cx="${f(tx)}" cy="${f(ty + 2)}" rx="40" ry="6" fill="#DCE5F0"/>`;
    for (const [x, r] of [[0.72, 26], [0.78, 18], [0.93, 30], [0.25, 22]]) {
      out += `<ellipse cx="${f(W * x)}" cy="${f(H * 0.93)}" rx="${r * 1.6}" ry="${r * 0.7}" fill="#FFFFFF"/><ellipse cx="${f(W * x + r * 0.3)}" cy="${f(H * 0.95)}" rx="${r * 1.3}" ry="${r * 0.35}" fill="#E2EAF3"/>`;
    }
    // Hot-spring steam.
    const sx = W * 0.86;
    const sy = H * 0.66;
    out += `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="38" ry="9" fill="#BFD8E6"/>`;
    for (let i = 0; i < 3; i += 1) {
      out += `<path d="M${f(sx - 16 + i * 16)},${f(sy - 8)} q-8,-14 0,-26 q8,-12 0,-24" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>`;
    }
    for (let i = 0; i < 40; i += 1) {
      out += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.6)}" r="${f(1.2 + rnd() * 2)}" fill="#FFFFFF" opacity=".9"/>`;
    }
  }
  return out;
}

/**
 * The sky gradients the scenes use.
 *
 * :param seed: The same text given to landscapeScene.
 * :return: The defs markup.
 */
export function landscapeDefs(seed) {
  return `<linearGradient id="skyM${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6ECE2"/><stop offset="1" stop-color="#F5FBF7"/></linearGradient>
<linearGradient id="skyS${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3E8F6"/><stop offset="1" stop-color="#F4FAFD"/></linearGradient>
<linearGradient id="skyY${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE5F1"/><stop offset="1" stop-color="#F8FAFD"/></linearGradient>`;
}

/**
 * A whole landscape picture.
 *
 * :param landscape: mountain, sea or snow.
 * :param width: Width.
 * :param height: Height.
 * :param label: The picture's accessible name.
 * :return: The SVG document.
 */
export function landscapeSvg(landscape, width, height, label) {
  const seed = `${landscape}${width}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}"><defs>${landscapeDefs(seed)}</defs>${landscapeScene(landscape, width, height, seed)}</svg>`;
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
 * Engawa's mark: a veranda under an eave, in persimmon and wood.
 *
 * :return: The SVG document.
 */
export function engawaMarkSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#B4532A"/><path d="M8,24 L32,12 L56,24 Z" fill="#FFF7EE"/><rect x="14" y="26" width="4" height="22" fill="#FFF7EE"/><rect x="46" y="26" width="4" height="22" fill="#FFF7EE"/><rect x="8" y="44" width="48" height="5" rx="1.5" fill="#F2C9A0"/><rect x="8" y="51" width="48" height="4" rx="1.5" fill="#E7B183"/></svg>`;
}

/**
 * Engawa's panorama: one view from a wooden veranda over tea hills, a bay and snowy
 * peaks, the three towns' landscapes. The sky's upper left stays clear for the headline.
 *
 * :param width: Width.
 * :param height: Height.
 * :return: The SVG document.
 */
export function panoramaSvg(width = 1600, height = 560) {
  const W = width;
  const H = height;
  const rnd = seeded(hash("panorama"));
  const deckTop = H * 0.84;
  const sea = H * 0.6;
  let o = "";
  o += `<rect width="${W}" height="${H}" fill="url(#panSky)"/>`;
  // Far ranges: green-blue hills on the left, snow-capped peaks on the right, a gap over the bay.
  o += `<path d="${ridge(W, H, [[0, H * 0.54], [W * 0.16, H * 0.5], [W * 0.3, H * 0.53], [W * 0.42, H * 0.56], [W * 0.52, H * 0.6]])}" fill="#C3DDD0"/>`;
  const peaks = [[W * 0.58, H * 0.58], [W * 0.66, H * 0.4], [W * 0.73, H * 0.47], [W * 0.82, H * 0.3], [W * 0.9, H * 0.42], [W, H * 0.34]];
  o += `<path d="${ridge(W, H, peaks)}" fill="#D3DDEA"/>`;
  // Snow caps on the right-hand peaks.
  for (const [px, py, s] of [[W * 0.66, H * 0.4, 0.8], [W * 0.82, H * 0.3, 1.2], [W * 1.0, H * 0.34, 1]]) {
    o += `<path d="M${f(px - 46 * s)},${f(py + 26 * s)} Q${f(px - 20 * s)},${f(py + 2)} ${f(px)},${f(py + 1)} Q${f(px + 22 * s)},${f(py + 2)} ${f(px + 50 * s)},${f(py + 28 * s)} L${f(px + 30 * s)},${f(py + 22 * s)} L${f(px + 14 * s)},${f(py + 30 * s)} L${f(px)},${f(py + 20 * s)} L${f(px - 14 * s)},${f(py + 30 * s)} L${f(px - 28 * s)},${f(py + 22 * s)} Z" fill="#FFFFFF"/>`;
  }
  o += `<rect x="0" y="${f(H * 0.55)}" width="${W}" height="${f(H * 0.03)}" fill="#FFFFFF" opacity=".5"/>`;
  // The bay.
  o += `<rect x="0" y="${f(sea)}" width="${W}" height="${f(deckTop - sea)}" fill="url(#panSea)"/>`;
  o += `<rect x="0" y="${f(sea)}" width="${W}" height="3" fill="#CFE6F3"/>`;
  for (let i = 0; i < 26; i += 1) {
    const x = W * (0.34 + rnd() * 0.36);
    const y = sea + 10 + rnd() * (deckTop - sea - 24);
    o += `<path d="M${f(x)},${f(y)} q9,-5 18,0" stroke="#E2F1FA" stroke-width="2" fill="none"/>`;
  }
  // Left: the tea hill with cedars and a village.
  const teaHill = `M0,${f(deckTop)} L0,${f(H * 0.56)} C${f(W * 0.12)},${f(H * 0.5)} ${f(W * 0.3)},${f(H * 0.54)} ${f(W * 0.38)},${f(H * 0.64)} C${f(W * 0.42)},${f(H * 0.7)} ${f(W * 0.44)},${f(H * 0.78)} ${f(W * 0.47)},${f(deckTop)} Z`;
  o += `<clipPath id="panTea"><path d="${teaHill}"/></clipPath><path d="${teaHill}" fill="#8DC08F"/><g clip-path="url(#panTea)">`;
  for (let r = 0; r < 8; r += 1) {
    const y = H * (0.63 + r * 0.027);
    o += `<path d="M-10,${f(y + 6)} Q${f(W * 0.2)},${f(y - 12)} ${f(W * 0.5)},${f(y + 10)}" stroke="#649F67" stroke-width="${f(4 + r * 0.8)}" stroke-linecap="round" fill="none" opacity=".75"/>`;
  }
  o += `</g>`;
  for (let i = 0; i < 16; i += 1) {
    const x = W * (0.02 + rnd() * 0.32);
    const y = H * (0.55 + rnd() * 0.04);
    const s = 0.7 + rnd() * 0.6;
    o += `<polygon points="${pts([[x, y - 36 * s], [x - 9 * s, y], [x + 9 * s, y]])}" fill="${rnd() > 0.5 ? "#3F7A51" : "#4C8A5C"}"/>`;
  }
  const smallHouse = (x, y, s, roofColor, snowy) => {
    let h = `<rect x="${f(x - 14 * s)}" y="${f(y - 14 * s)}" width="${f(28 * s)}" height="${f(14 * s)}" fill="#F4ECDD"/>`;
    if (snowy) {
      h += `<polygon points="${pts([[x - 18 * s, y - 13 * s], [x + 18 * s, y - 13 * s], [x, y - 38 * s]])}" fill="${roofColor}"/><polygon points="${pts([[x - 15 * s, y - 16 * s], [x, y - 40 * s], [x + 15 * s, y - 16 * s], [x + 11 * s, y - 16 * s], [x, y - 32 * s], [x - 11 * s, y - 16 * s]])}" fill="#FFFFFF"/>`;
    } else {
      h += `<polygon points="${pts([[x - 18 * s, y - 13 * s], [x + 18 * s, y - 13 * s], [x + 11 * s, y - 24 * s], [x - 11 * s, y - 24 * s]])}" fill="${roofColor}"/>`;
    }
    h += `<rect x="${f(x - 8 * s)}" y="${f(y - 10 * s)}" width="${f(6 * s)}" height="${f(5 * s)}" fill="#BFD6E2"/>`;
    return h;
  };
  for (const [x, y, s] of [[0.06, 0.62, 1], [0.13, 0.6, 0.9], [0.2, 0.63, 1.1], [0.27, 0.61, 0.85]]) {
    o += smallHouse(W * x, H * y, s, "#5B6B78", false);
  }
  // Centre: a breakwater with a lighthouse, and boats.
  const lx = W * 0.5;
  o += `<rect x="${f(W * 0.44)}" y="${f(sea + 26)}" width="${f(W * 0.08)}" height="7" fill="#D9D3C8"/>`;
  o += `<rect x="${f(lx - 6)}" y="${f(sea - 12)}" width="12" height="40" fill="#FFFFFF"/><rect x="${f(lx - 6)}" y="${f(sea - 2)}" width="12" height="8" fill="#D2553E"/><polygon points="${pts([[lx - 9, sea - 12], [lx + 9, sea - 12], [lx, sea - 22]])}" fill="#D2553E"/>`;
  for (const [x, y] of [[0.56, 0.7], [0.62, 0.76], [0.53, 0.79]]) {
    const bx = W * x;
    const by = H * y;
    o += `<path d="M${f(bx - 22)},${f(by)} L${f(bx + 22)},${f(by)} L${f(bx + 16)},${f(by + 9)} L${f(bx - 16)},${f(by + 9)} Z" fill="#F6F2EA"/><rect x="${f(bx - 4)}" y="${f(by - 12)}" width="12" height="12" fill="#D2553E"/>`;
  }
  for (let i = 0; i < 4; i += 1) {
    const gx = W * (0.46 + rnd() * 0.2);
    const gy = H * (0.18 + rnd() * 0.18);
    o += `<path d="M${f(gx - 7)},${f(gy)} q7,-6 7,0 q0,-6 7,0" stroke="#7A8C99" stroke-width="1.6" fill="none"/>`;
  }
  // Right: the snowy shore with steep-roofed houses and a hot spring.
  o += `<path d="M${W},${f(deckTop)} L${W},${f(H * 0.5)} C${f(W * 0.9)},${f(H * 0.52)} ${f(W * 0.76)},${f(H * 0.58)} ${f(W * 0.7)},${f(H * 0.66)} C${f(W * 0.66)},${f(H * 0.72)} ${f(W * 0.64)},${f(H * 0.78)} ${f(W * 0.62)},${f(deckTop)} Z" fill="#F7F9FC"/>`;
  o += `<path d="M${W},${f(H * 0.5)} C${f(W * 0.9)},${f(H * 0.52)} ${f(W * 0.76)},${f(H * 0.58)} ${f(W * 0.7)},${f(H * 0.66)}" stroke="#DCE5EF" stroke-width="4" fill="none"/>`;
  for (let i = 0; i < 14; i += 1) {
    const x = W * (0.74 + rnd() * 0.25);
    const y = H * (0.5 + rnd() * 0.06);
    const s = 0.6 + rnd() * 0.5;
    o += `<polygon points="${pts([[x, y - 34 * s], [x - 10 * s, y], [x + 10 * s, y]])}" fill="#5E7F73"/><polygon points="${pts([[x, y - 34 * s], [x - 5 * s, y - 18 * s], [x + 5 * s, y - 18 * s]])}" fill="#FFFFFF"/>`;
  }
  for (const [x, y, s] of [[0.76, 0.66, 1.1], [0.83, 0.62, 1], [0.9, 0.65, 1.2], [0.96, 0.6, 0.9]]) {
    o += smallHouse(W * x, H * y, s, "#5C6E85", true);
  }
  const sx = W * 0.72;
  const sy = H * 0.76;
  o += `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="34" ry="8" fill="#BFD8E6"/>`;
  for (let i = 0; i < 3; i += 1) {
    o += `<path d="M${f(sx - 14 + i * 14)},${f(sy - 8)} q-7,-12 0,-22 q7,-10 0,-20" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>`;
  }
  for (let i = 0; i < 30; i += 1) {
    o += `<circle cx="${f(W * (0.62 + rnd() * 0.38))}" cy="${f(H * (0.08 + rnd() * 0.5))}" r="${f(1.2 + rnd() * 1.8)}" fill="#FFFFFF" opacity=".95"/>`;
  }
  // The veranda: lengthwise boards, the front beam, two posts and the eave above.
  o += `<rect x="0" y="${f(deckTop)}" width="${W}" height="${f(H - deckTop)}" fill="#DDB384"/>`;
  for (let i = 1; i < 5; i += 1) {
    o += `<rect x="0" y="${f(deckTop + ((H - deckTop) * i) / 5)}" width="${W}" height="1.6" fill="#BE8F60" opacity=".75"/>`;
  }
  o += `<rect x="0" y="${f(deckTop)}" width="${W}" height="5" fill="#B07A4C"/>`;
  o += `<rect x="0" y="${f(H - 6)}" width="${W}" height="6" fill="#C2915F"/>`;
  for (const x of [0, W - 34]) {
    o += `<rect x="${f(x)}" y="0" width="34" height="${f(H)}" fill="#8A6142"/><rect x="${f(x + 6)}" y="0" width="4" height="${f(H)}" fill="#9E7452"/>`;
  }
  o += `<rect x="0" y="0" width="${W}" height="18" fill="#7A5539"/>`;
  for (let x = 40; x < W - 40; x += 46) {
    o += `<rect x="${f(x)}" y="18" width="18" height="8" fill="#8A6142"/>`;
  }
  // A cup of green tea and a pair of wooden sandals on the boards.
  const cx = W * 0.16;
  const cy = deckTop + (H - deckTop) * 0.52;
  o += `<ellipse cx="${f(cx)}" cy="${f(cy + 9)}" rx="28" ry="6" fill="#A87850" opacity=".45"/><path d="M${f(cx - 15)},${f(cy - 15)} L${f(cx + 15)},${f(cy - 15)} L${f(cx + 12)},${f(cy + 7)} L${f(cx - 12)},${f(cy + 7)} Z" fill="#F8F3EA"/><ellipse cx="${f(cx)}" cy="${f(cy - 15)}" rx="15" ry="3" fill="#8DB86A"/>`;
  o += `<path d="M${f(cx + 2)},${f(cy - 22)} q-6,-9 0,-17 q6,-8 0,-15" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>`;
  const gx = W * 0.82;
  const gy = deckTop + (H - deckTop) * 0.58;
  for (const dx of [0, 40]) {
    o += `<rect x="${f(gx + dx)}" y="${f(gy - 9)}" width="30" height="13" rx="5" fill="#C89A6A"/><rect x="${f(gx + dx + 4)}" y="${f(gy + 4)}" width="5" height="4" fill="#8A6142"/><rect x="${f(gx + dx + 21)}" y="${f(gy + 4)}" width="5" height="4" fill="#8A6142"/><path d="M${f(gx + dx + 7)},${f(gy - 9)} L${f(gx + dx + 15)},${f(gy - 2)} L${f(gx + dx + 23)},${f(gy - 9)}" stroke="#B4532A" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Tea hills, a bay and snowy peaks, seen from a wooden veranda">
<defs><linearGradient id="panSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3E9F4"/><stop offset=".6" stop-color="#F3F9FB"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
<linearGradient id="panSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93C8E6"/><stop offset="1" stop-color="#6FAFD6"/></linearGradient></defs>
${o}
</svg>`;
}
