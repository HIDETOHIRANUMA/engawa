// The scenery in layers (for depth), and the three towns as tall and wide pictures.
import * as A from "./strokes.mjs";
const f = (n) => Math.round(n * 10) / 10;
export const wrap = (W, H, defs, s, vb = `0 0 ${W} ${H}`) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}" height="${H}" preserveAspectRatio="xMidYMax slice"><defs>${defs}</defs>${s}</svg>`;
export const HOUSE = {
  wall: "#FFF6E2",
  wallShade: "#E8D3B2",
  timber: "#5A3520",
  light: "#FFC943",
  roof: "#8A4F2A",
  roofShade: "#5E351E",
  roofLine: "#3A2012",
  ridge: "#3F2415",
  shadow: "#0A3B26",
};
export const SNOW_HOUSE = {
  wall: "#FFF1D6",
  wallShade: "#D9C6B8",
  timber: "#4B2E26",
  light: "#FFB52E",
  roof: "#5B3B2E",
  roofShade: "#432A22",
  roofLine: "#2E1B15",
  ridge: "#38221B",
  shadow: "#6E86D6",
  snow: "#FFFFFF",
  snowShade: "#B9CBFA",
};
export const SEA_HOUSE = { ...HOUSE, roof: "#2C4E9A", roofShade: "#1D3772", roofLine: "#0F2350", ridge: "#12285C", shadow: "#0B3F7A" };
const GREENS = [
  ["#33A873", "#178358", "#0B4F3B"],
  ["#1F9560", "#0D6E49", "#073F31"],
  ["#178753", "#095D3E", "#06382B"],
];
const SNOW_TREE = ["#3E7A9E", "#26567A", "#1B3652"];

/** Kiriyama: far blue-green peaks, cedars, tea rows in the evening light. */
export function kiriyama(
  x0,
  W,
  H,
  hor,
  seed = 11,
  { houses = [], front = 1, rows = 13, slope = -1, far = true, haze = true, mistFrom = -0.05, id = "k" } = {},
) {
  const r = A.rng(seed);
  let defs =
    A.gradient(`${id}far`, [
      [0, "#1E8E93"],
      [1, "#BDEBCF"],
    ]) +
    A.gradient(`${id}far2`, [
      [0, "#3AA79B"],
      [1, "#D8F3D2"],
    ]) +
    A.gradient(`${id}mid`, [
      [0, "#0F7F58"],
      [1, "#46B873"],
    ]);
  let back = "",
    mid = "",
    fore = "";
  if (far) {
    const a = A.ridge(
      [
        [x0 - 60, hor - 80],
        [x0 + W * 0.18, hor - H * 0.27],
        [x0 + W * 0.36, hor - H * 0.15],
        [x0 + W * 0.56, hor - H * 0.31],
        [x0 + W * 0.8, hor - H * 0.1],
        [x0 + W * 1.02, hor - 10],
      ],
      0.17,
      4,
      r,
    );
    const b = A.ridge(
      [
        [x0 - 60, hor - H * 0.2],
        [x0 + W * 0.1, hor - H * 0.13],
        [x0 + W * 0.3, hor - H * 0.2],
        [x0 + W * 0.66, hor - H * 0.06],
        [x0 + W * 1.0, hor],
      ],
      0.14,
      4,
      r,
    );
    back += `<path d="${A.line(a)}V${hor + 90}H${x0 - 60}Z" fill="url(#${id}far)"/><path d="${A.line(b)}V${hor + 90}H${x0 - 60}Z" fill="url(#${id}far2)"/>`;
    if (haze) back += A.mist(x0 - 40, hor - H * 0.09, W * 0.9, 24, "#F3FFF0", seed + 3, 2);
  }
  const hillTop = (x) => {
    const t = (x - x0) / W;
    return hor - 62 + 34 * Math.sin(t * 5 + 1) + (slope < 0 ? t * t * 175 : (1 - t) ** 2 * 175);
  };
  const pts = [];
  for (let x = x0 - 60; x <= x0 + W + 40; x += 40) pts.push([x, hillTop(x)]);
  mid += `<path d="${A.smooth(pts)}V${H + 40}H${x0 - 60}Z" fill="url(#${id}mid)"/>`;
  for (let row = 0; row < 3; row += 1)
    for (let x = x0 - 30 + row * 13; x < x0 + W * (0.96 - row * 0.05); x += 22 + r() * 26)
      mid += A.cedar(x, hillTop(x) + 24 + row * 32, 58 + row * 16 + r() * 36, GREENS[row], r);
  mid += A.mist(x0 + W * mistFrom, hor - 34, W * (0.93 - mistFrom), 26, "#EFFFE9", seed + 9, 3);
  const topY = hor + 100;
  const top = (x) => {
    const t = (x - x0) / W;
    return topY + (slope < 0 ? 1 : -1) * 0 + 150 * Math.max(0, slope < 0 ? t - 0.25 : 0.75 - t) ** 1.7 + 12 * Math.sin(x / 88);
  };
  const bot = (x) => {
    const t = (x - x0) / W;
    return H + 60 + 60 * (slope < 0 ? t : 1 - t);
  };
  const clip = [];
  for (let x = x0 - 60; x <= x0 + W + 40; x += 40) clip.push([x, top(x) - 6]);
  fore += `<path d="${A.smooth(clip)}V${H + 60}H${x0 - 60}Z" fill="#0E6A3A"/>`;
  fore += A.tea(
    top,
    bot,
    rows,
    x0 - 60,
    x0 + W + 30,
    { row: ["#43B63F", "#2F9F3C", "#57C445"], light: "#DDF75C", furrow: "#0A5A34" },
    seed,
    front,
  );
  for (const [t, dy, k] of houses) fore += A.farmhouse(x0 + W * t, top(x0 + W * t) + dy, k, HOUSE);
  return { defs, back, mid, fore };
}
/** Yukino: high white peaks, snowfields, steep roofs under snow. */
export function yukino(
  x0,
  W,
  H,
  hor,
  seed = 21,
  { houses = [], id = "y", near = 0.52, slope = 1, trees = 14, plain = false, peaks = null } = {},
) {
  const r = A.rng(seed);
  const defs =
    A.gradient(`${id}f`, [
      [0, "#FFFFFF"],
      [0.45, "#E9F1FF"],
      [1, "#A9C0F6"],
    ]) +
    A.gradient(`${id}lit`, [
      [0, "#FFFFFF"],
      [1, "#E3ECFF"],
    ]) +
    A.gradient(`${id}sh`, [
      [0, "#6F8BEB"],
      [1, "#BCCBFA"],
    ]);
  const looks = [
    { lit: "#EDF3FF", shade: "#A9BEF5", rock: "#8DA2EA" },
    { lit: "#F3F7FF", shade: "#9DB4F2", rock: "#7088DF" },
    { lit: `url(#${id}lit)`, shade: `url(#${id}sh)`, rock: "#4A62CE" },
  ];
  // Each peak: where it stands and how wide it is (shares of W), its height (of H), its look.
  let back = "";
  (
    peaks || [
      [0.18, 0.62, 0.27, 0],
      [0.92, 0.8, 0.35, 1],
      [0.56, 0.9, 0.47, 2],
    ]
  ).forEach(([at, wide, high, look], i) => {
    back += A.peak(x0 + W * at, hor + 4, W * wide, H * high, looks[look], seed + 1 + i * 4, [16, -24, 10][i % 3]);
  });
  if (plain) back += `<rect x="${x0}" y="${hor}" width="${W}" height="${H - hor}" fill="#DDE7FF"/>`;
  back += A.mist(x0 + W * 0.05, hor - H * 0.06, W * 0.9, 24, "#FFFFFF", seed + 2, 2);
  const top = (x) => {
    const t = (x - x0) / W;
    return hor + 40 + Math.max(0, slope > 0 ? 1 - t : t) ** 2.2 * (H - hor) * near + 16 * Math.sin(t * 6);
  };
  const pts = [];
  for (let x = x0 - 40; x <= x0 + W + 60; x += 40) pts.push([x, top(x)]);
  let mid = "";
  let fore = `<path d="${A.smooth(pts)}V${H + 60}H${x0 - 40}Z" fill="url(#${id}f)"/>`;
  for (let i = 0; i < 4; i += 1) {
    const yy = hor + (H - hor) * (0.34 + i * 0.17),
      a = x0 + W * (0.32 - i * 0.12) + r() * 60,
      b = x0 + W + 60;
    const c = [
      [a, yy + 40],
      [a + (b - a) * 0.3, yy - 12 + r() * 26],
      [a + (b - a) * 0.64, yy + 14 + r() * 26],
      [b, yy - 30],
    ];
    fore += `<path d="${A.smooth(c)}L${A.pt(b, yy + 26)}${A.smooth(
      c
        .slice()
        .reverse()
        .map(([x, y], j) => [x, y + (j === 0 ? 56 : j === 3 ? 0 : 42)]),
      false,
    )}Z" fill="${["#D6E2FD", "#C6D6FC", "#B7CAFA", "#A3BAF6"][i]}"/>`;
  }
  const spots = [];
  for (let i = 0; i < trees; i += 1) spots.push(x0 + W * (0.06 + 0.94 * ((i + r() * 0.8) / trees)));
  for (const x of spots) fore += A.cedar(x, top(x) + 16 + r() * 22, 84 + r() * 90, SNOW_TREE, r, "#FFFFFF");
  for (const [t, dy, k] of houses) fore += A.farmhouse(x0 + W * t, top(x0 + W * t) + dy, k, SNOW_HOUSE);
  return { defs, back, mid, fore };
}
/** The bay: glittering water, sails, a lighthouse, breaking swells. */
export function bay(x0, W, H, hor, sunX, seed = 41, { id = "s", swells = true, boats = [], cape = null, at = [0.52, 0.74, 0.98] } = {}) {
  const r = A.rng(seed);
  const defs = A.gradient(`${id}sea`, [
    [0, "#FFD08C"],
    [0.03, "#5CCBE6"],
    [0.25, "#0F93D6"],
    [0.7, "#0A5DB4"],
    [1, "#0A3F8E"],
  ]);
  let water = `<rect x="${x0}" y="${hor}" width="${W}" height="${H - hor + 60}" fill="url(#${id}sea)"/>`;
  let g = "";
  const n = 64;
  for (let i = 0; i < n; i += 1) {
    const t = i / n,
      y = hor + 6 + t * t * (H - hor) * 0.8,
      w = (0.4 + r() * 0.8) * (210 - 60 * t);
    g += `M${A.pt(sunX - w / 2 + (r() - 0.5) * (70 + 160 * t), y)}h${f(w)}`;
  }
  water += `<path d="${g}" stroke="#FFDE86" stroke-width="5" stroke-linecap="round" opacity=".92"/>`;
  water += A.ripples(x0, x0 + W, hor + 34, H - 100, Math.round(W / 13), "#C7F1FC", seed + 1);
  let mid = "";
  if (cape) {
    const [cx, k] = cape;
    mid += `<path d="${A.smooth([
      [cx - 190 * k, hor + 74 * k],
      [cx - 130 * k, hor + 22 * k],
      [cx - 50 * k, hor - 8 * k],
      [cx + 40 * k, hor - 2 * k],
      [cx + 110 * k, hor + 36 * k],
      [cx + 170 * k, hor + 72 * k],
    ])}Q${A.pt(cx, hor + 96 * k)} ${A.pt(cx - 190 * k, hor + 74 * k)}Z" fill="#128055"/><path d="M${A.pt(cx - 190 * k, hor + 74 * k)}Q${A.pt(cx, hor + 52 * k)} ${A.pt(cx + 170 * k, hor + 72 * k)}Q${A.pt(cx, hor + 104 * k)} ${A.pt(cx - 190 * k, hor + 74 * k)}Z" fill="#0A5A46"/><path d="M${A.pt(cx - 206 * k, hor + 80 * k)}q${f(30 * k)},${f(-10 * k)} ${f(60 * k)},0t${f(60 * k)},0t${f(60 * k)},0t${f(60 * k)},0t${f(60 * k)},0t${f(60 * k)},0t${f(30 * k)},0" fill="none" stroke="#FFFFFF" stroke-width="${f(5 * k)}" stroke-linecap="round"/>`;
    for (const [dx, h] of [
      [-120, 46],
      [-96, 62],
      [-70, 54],
      [70, 44],
      [92, 34],
    ])
      mid += A.cedar(cx + dx * k, hor + (Math.abs(dx) * 0.28 + 4) * k, h * k, GREENS[1], r);
    mid += A.lighthouse(cx, hor + 2 * k, 1.25 * k);
  }
  for (const [x, dy, k, c] of boats) mid += A.boat(x, hor + dy, k, "#FFFAEE", c);
  let wave = "";
  if (swells) {
    const wv = Math.max(3, Math.round(W / 300));
    wave += A.swell(
      x0 - 60,
      x0 + W + 60,
      hor + (H - hor) * at[0],
      62,
      wv + 1,
      { body: "#0E7FCB", line: "#8FE0F6", foam: "#FFFFFF" },
      seed + 3,
      1,
      700,
    );
    wave += A.swell(
      x0 - 200,
      x0 + W + 120,
      hor + (H - hor) * at[1],
      98,
      wv,
      { body: "#0A5DB4", line: "#5CC6F0", foam: "#FFFFFF" },
      seed + 7,
      1,
      700,
    );
    wave += A.swell(
      x0 - 90,
      x0 + W + 200,
      hor + (H - hor) * at[2],
      130,
      wv,
      { body: "#0A3F8E", line: "#3AA3E4", foam: "#FFFFFF" },
      seed + 11,
      1,
      700,
    );
  }
  return { defs, water, mid, wave };
}
export const SKY = [
  [0, "#0A5FCB"],
  [0.16, "#1F92E6"],
  [0.36, "#7FD4F2"],
  [0.5, "#FFF3CF"],
  [0.6, "#FFD28C"],
  [0.68, "#FF9C5E"],
];
export function gulls(list, c = "#FFFFFF") {
  return `<path d="${list.map(([x, y, s]) => `M${f(x - 22 * s)},${f(y - 5 * s)}q${f(12 * s)},${f(-9 * s)} ${f(22 * s)},${f(5 * s)}q${f(10 * s)},${f(-14 * s)} ${f(22 * s)},${f(-5 * s)}`).join("")}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const SUN = [
  [0, "#FF1F0F"],
  [0.5, "#FF3F18"],
  [1, "#FF8A34"],
];

/** The view from the veranda in layers, back to front, all in the same 2400 x 1350 frame. */
export function viewLayers() {
  const [W, H, hor] = [2400, 1350, 800];
  const sun = [1560, 600, 290];
  const disc = (r, fill, more = "") => `<circle cx="${sun[0]}" cy="${sun[1]}" r="${r}" fill="${fill}"${more}/>`;
  const sky = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${disc(sun[2] * 1.5, "#FFF6D8", ' opacity=".2"')}${disc(sun[2] * 1.22, "#FFF6D8", ' opacity=".42"')}${disc(sun[2], "url(#sun)")}`;
  const k = kiriyama(-20, 1220, H, hor, 11, {
    haze: false,
    houses: [
      [0.13, 10, 1.05],
      [0.33, 24, 1.25],
      [0.52, 30, 1],
    ],
  });
  const y = yukino(1690, 860, H, hor, 21, {
    houses: [
      [0.33, 40, 1.1],
      [0.52, 92, 1.45],
      [0.76, 70, 1.15],
    ],
  });
  const b = bay(900, 1640, H, hor, sun[0], 41, { cape: [1090, 1.05], at: [0.4, 0.62, 0.9] });
  return {
    sky: wrap(W, H, A.gradient("sky", SKY) + A.gradient("sun", SUN), sky),
    far: wrap(W, H, k.defs + y.defs, k.back + y.back),
    sea: wrap(W, H, b.defs, b.water + b.mid + b.wave),
    land: wrap(W, H, k.defs + y.defs, k.mid + k.fore + y.mid + y.fore),
  };
}

/** The small parts that move over the view: two sails and gulls. */
export function movingParts() {
  return {
    "boat-red": wrap(120, 90, "", A.boat(56, 74, 1.05, "#FFFAEE", "#C5371B")),
    "boat-blue": wrap(120, 90, "", A.boat(56, 74, 1.05, "#FFFAEE", "#12377E")),
    gulls: wrap(
      420,
      160,
      "",
      gulls([
        [50, 90, 1.1],
        [130, 48, 0.8],
        [300, 40, 1],
        [370, 88, 0.7],
      ]),
    ),
  };
}

const SKIES = {
  mountain: [
    [0, "#0B9C67"],
    [0.26, "#7FDCAB"],
    [0.52, "#FFF6CC"],
  ],
  sea: [
    [0, "#0A62D0"],
    [0.28, "#55C3F2"],
    [0.52, "#FFF1CC"],
  ],
  snow: [
    [0, "#3C43C8"],
    [0.28, "#97A4F6"],
    [0.52, "#FFE3EC"],
  ],
};

// The wide pictures carry the town's name in white, so their skies stay deep for longer.
const WIDE_SKIES = {
  mountain: [
    [0, "#07865A"],
    [0.32, "#22A974"],
    [0.53, "#FFF3C4"],
  ],
  sea: [
    [0, "#0A5BC6"],
    [0.32, "#2C97E4"],
    [0.53, "#FFF1CC"],
  ],
  snow: [
    [0, "#3A40C2"],
    [0.32, "#6F7BEA"],
    [0.53, "#FFD9E6"],
  ],
};

/** Falling snow over the whole frame. */
function snowfall(W, H, count, seed) {
  const r = A.rng(seed);
  let s = "";
  for (let i = 0; i < count; i += 1) {
    s += `<circle cx="${Math.round(r() * W)}" cy="${Math.round(r() * H)}" r="${f(2 + r() * 5)}"/>`;
  }
  return `<g fill="#FFFFFF" opacity=".95">${s}</g>`;
}

/** One town's landscape by itself, tall for its door on Engawa. */
export function tallScene(landscape) {
  const [W, H, hor] = [900, 1300, 640];
  const ground = `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
  const disc = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sun)"/>`;
  const defs = A.gradient("s", SKIES[landscape]) + A.gradient("sun", SUN);
  if (landscape === "mountain") {
    const k = kiriyama(0, W, H, hor, 33, {
      houses: [
        [0.24, 20, 1.5],
        [0.66, 40, 1.9],
      ],
      front: 1.15,
    });
    return wrap(W, H, k.defs + defs, ground + disc(300, 300, 165) + k.back + k.mid + k.fore);
  }
  if (landscape === "sea") {
    const b = bay(0, W, H, hor, 460, 51, {
      boats: [
        [250, 120, 1.7, "#C5371B"],
        [560, 170, 2.2, "#12377E"],
      ],
      cape: [680, 1.4],
      at: [0.44, 0.66, 0.92],
    });
    return wrap(
      W,
      H,
      b.defs + defs,
      ground +
        disc(420, 540, 215) +
        A.mist(40, 470, 420, 24, "#FFFFFF", 4, 3) +
        b.water +
        b.mid +
        b.wave +
        gulls([
          [230, 280, 1.8],
          [330, 230, 1.3],
          [560, 250, 1.5],
        ]),
    );
  }
  const y = yukino(0, W, H, hor, 61, {
    houses: [
      [0.3, 90, 1.7],
      [0.7, 60, 1.9],
    ],
    near: 0.24,
    trees: 11,
    plain: true,
  });
  return wrap(W, H, y.defs + defs, ground + disc(240, 320, 150) + y.back + y.mid + y.fore + snowfall(W, H, 90, 5));
}

/** One town's landscape by itself, wide: the town's own hero and its strip on Engawa. */
export function wideScene(landscape) {
  const [W, H, hor] = [2400, 1200, 640];
  const ground = `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
  const disc = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r * 1.24}" fill="#FFF8DF" opacity=".4"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#sun)"/>`;
  const defs = A.gradient("s", WIDE_SKIES[landscape]) + A.gradient("sun", SUN);
  if (landscape === "mountain") {
    const k = kiriyama(-20, W + 40, H, hor, 17, {
      haze: false,
      mistFrom: 0.42,
      houses: [
        [0.56, 26, 1.35],
        [0.7, 60, 1.9],
        [0.86, 50, 1.6],
        [0.3, 16, 1.1],
      ],
      front: 1.05,
      slope: 1,
    });
    return wrap(W, H, k.defs + defs, ground + disc(1610, 350, 235) + k.back + k.mid + k.fore);
  }
  if (landscape === "sea") {
    const b = bay(0, W, H, hor, 1560, 71, {
      boats: [
        [1180, 90, 1.5, "#12377E"],
        [1500, 170, 2.3, "#C5371B"],
        [420, 110, 1.4, "#C5371B"],
      ],
      cape: [2010, 2.1],
      at: [0.5, 0.72, 0.95],
    });
    return wrap(
      W,
      H,
      b.defs + defs,
      ground +
        disc(1560, 500, 280) +
        A.mist(1180, 430, 620, 28, "#FFFFFF", 4, 3) +
        b.water +
        b.mid +
        b.wave +
        gulls([
          [1080, 300, 1.9],
          [1200, 240, 1.4],
          [1880, 260, 1.6],
          [1990, 320, 1.2],
        ]),
    );
  }
  const y = yukino(0, W, H, hor, 83, {
    houses: [
      [0.5, 96, 1.6],
      [0.66, 120, 2.2],
      [0.84, 90, 1.8],
    ],
    near: 0.3,
    trees: 22,
    plain: true,
    peaks: [
      [0.08, 0.24, 0.15, 0],
      [0.98, 0.34, 0.4, 0],
      [0.27, 0.3, 0.17, 1],
      [0.48, 0.24, 0.16, 1],
      [0.72, 0.4, 0.51, 2],
    ],
  });
  return wrap(W, H, y.defs + defs, ground + disc(1290, 330, 200) + y.back + y.mid + y.fore + snowfall(W, H, 170, 9));
}

/** Rows and rows of closed-up houses, all one colour, and one that a family has moved into. */
export function emptyHouses() {
  const [W, H, rows] = [2400, 760, 6];
  const empty = {
    wall: "#FFE491",
    wallShade: "#F7D166",
    timber: "#C98A00",
    light: "#8F6200",
    roof: "#E6A200",
    roofShade: "#CF8D00",
    roofLine: "#B87900",
    ridge: "#B87900",
    shadow: "#D99A00",
  };
  const home = {
    ...HOUSE,
    wall: "#FFFFFF",
    wallShade: "#FFE9DC",
    roof: "#F23A12",
    roofShade: "#C42704",
    roofLine: "#9E1D00",
    ridge: "#A82000",
    light: "#FFFFFF",
    shadow: "#B87900",
  };
  let s = "";
  for (let row = 0; row < rows; row += 1) {
    const t = row / (rows - 1);
    const k = 0.72 + t * 1.05;
    const y = 118 + 566 * t ** 1.12;
    const step = 146 * k;
    for (let x = -40 + (row % 2) * step * 0.5, i = 0; x < W + 80; x += step, i += 1) {
      s += A.farmhouse(x, y, k, row === 3 && i === 9 ? home : empty);
    }
  }
  return wrap(W, H, "", s);
}
