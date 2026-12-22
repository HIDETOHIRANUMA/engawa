// Scenery for Engawa in a modern woodblock-print style, drawn by code.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => (Math.round(n * 10) / 10).toString();
export const pt = (x, y) => `${f(x)},${f(y)}`;
export function smooth(points, move = true) {
  let d = move ? `M${pt(...points[0])}` : "";
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)],
      p1 = points[i],
      p2 = points[i + 1],
      p3 = points[Math.min(points.length - 1, i + 2)];
    d += `C${pt(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${pt(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${pt(...p2)}`;
  }
  return d;
}
export const line = (points, move = true) => points.map((p, i) => `${i || !move ? "L" : "M"}${pt(...p)}`).join("");
/** A jagged ridge between points by midpoint displacement. */
export function ridge(points, rough, depth, r) {
  let list = points;
  for (let k = 0; k < depth; k += 1) {
    const next = [];
    for (let i = 0; i < list.length - 1; i += 1) {
      const [a, b] = [list[i], list[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      next.push(a, [(a[0] + b[0]) / 2 + (r() - 0.5) * len * rough * 0.5, (a[1] + b[1]) / 2 + (r() - 0.5) * len * rough]);
    }
    next.push(list[list.length - 1]);
    list = next;
  }
  return list;
}
export function gradient(id, stops, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
}
/** Suyari-gasumi: the flat bands of mist of old picture scrolls. */
export function mist(x, y, w, h, fill, seed, rows = 3) {
  const r = rng(seed);
  const band = h * 0.62;
  let d = "";
  // Each row is two or three separate bands, so the trees show between them.
  for (let i = 0; i < rows; i += 1) {
    const ry = y + i * h * 0.98;
    let rx = x + w * r() * 0.16;
    while (rx < x + w * 0.86) {
      const rw = Math.max(h * 3, w * (0.1 + r() * 0.2));
      d += `M${pt(rx + band / 2, ry)}h${f(rw - band)}a${f(band / 2)},${f(band / 2)} 0 0 1 0,${f(band)}h${f(-(rw - band))}a${f(band / 2)},${f(band / 2)} 0 0 1 0,${f(-band)}Z`;
      rx += rw + w * (0.12 + r() * 0.2);
    }
  }
  return `<path d="${d}" fill="${fill}" fill-opacity="0.72"/>`;
}
/** A cedar with drooping tiers; light on the left. */
export function cedar(x, y, h, c, r, snow = null) {
  const w = h * (0.3 + r() * 0.05),
    tiers = Math.max(4, Math.round(h / 16));
  const left = [],
    right = [];
  for (let i = 0; i <= tiers; i += 1) {
    const t = i / tiers,
      half = w * (0.08 + 0.92 * t) * (0.9 + r() * 0.18),
      yy = y - h + h * 0.94 * t;
    left.push([x - half, yy + h * 0.02], [x - half * 0.58, yy + h * 0.015]);
    right.push([x + half, yy + h * 0.02], [x + half * 0.58, yy + h * 0.015]);
  }
  const all = [[x, y - h * 1.04], ...right, [x + w * 0.1, y - h * 0.04], [x - w * 0.1, y - h * 0.04], ...left.slice().reverse()];
  let s = `<path d="M${pt(x - h * 0.02, y - h * 0.08)}h${f(h * 0.04)}V${f(y)}h${f(-h * 0.04)}Z" fill="${c[2]}"/><path d="${line(all)}Z" fill="${c[1]}"/>`;
  s += `<path d="${line([[x, y - h * 1.04], [x + w * 0.05, y - h * 0.5], [x - w * 0.05, y - h * 0.05], ...left.slice().reverse()])}Z" fill="${c[0]}"/>`;
  if (snow) {
    let d = "";
    for (let i = 0; i < tiers; i += 1) {
      const t = (i + 0.6) / tiers,
        half = w * (0.1 + 0.8 * t),
        yy = y - h + h * 0.94 * t;
      d += `M${pt(x - half, yy)}Q${pt(x - half * 0.4, yy - h * 0.055)} ${pt(x + half * 0.25, yy - h * 0.02)}Q${pt(x - half * 0.3, yy + h * 0.012)} ${pt(x - half, yy)}Z`;
    }
    s += `<path d="${d}M${pt(x, y - h * 1.05)}l${f(w * 0.16)},${f(h * 0.12)}q${f(-w * 0.16)},${f(-h * 0.02)} ${f(-w * 0.32)},0Z" fill="${snow}"/>`;
  }
  return s;
}
/** A farmhouse: deep hip-and-gable roof, plaster walls, timber frame, lit windows. */
export function farmhouse(x, y, s, o) {
  const w = 120 * s,
    wall = 34 * s,
    roof = 46 * s;
  const X = (k) => f(x + k * s),
    Y = (k) => f(y + k * s);
  let g = `<ellipse cx="${f(x)}" cy="${f(y + 2 * s)}" rx="${f(w * 0.62)}" ry="${f(6 * s)}" fill="${o.shadow}" opacity=".35"/>`;
  g += `<rect x="${X(-50)}" y="${Y(-34)}" width="${f(100 * s)}" height="${f(wall)}" fill="${o.wall}"/><rect x="${X(18)}" y="${Y(-34)}" width="${f(32 * s)}" height="${f(wall)}" fill="${o.wallShade}"/>`;
  for (const k of [-50, -26, -2, 20, 47])
    g += `<rect x="${X(k)}" y="${Y(-34)}" width="${f(3 * s)}" height="${f(wall)}" fill="${o.timber}"/>`;
  g += `<rect x="${X(-50)}" y="${Y(-12)}" width="${f(100 * s)}" height="${f(2.4 * s)}" fill="${o.timber}"/>`;
  g += `<rect x="${X(-22)}" y="${Y(-29)}" width="${f(19 * s)}" height="${f(27 * s)}" fill="${o.light}"/><path d="M${X(-12.5)},${Y(-29)}v${f(27 * s)}M${X(-22)},${Y(-20)}h${f(19 * s)}" stroke="${o.timber}" stroke-width="${f(1.3 * s)}"/>`;
  g += `<rect x="${X(25)}" y="${Y(-27)}" width="${f(18 * s)}" height="${f(12 * s)}" fill="${o.light}"/><path d="M${X(34)},${Y(-27)}v${f(12 * s)}" stroke="${o.timber}" stroke-width="${f(1.3 * s)}"/>`;
  g += `<path d="M${X(-64)},${Y(-31)}Q${X(-46)},${Y(-44)} ${X(-34)},${Y(-31 - 46)}H${X(30)}Q${X(44)},${Y(-46)} ${X(64)},${Y(-31)}Q0 0 0 0Z" fill="none"/>`;
  g += `<path d="M${X(-66)},${Y(-30)}Q${X(-44)},${Y(-46)} ${X(-36)},${Y(-76)}H${X(36)}Q${X(44)},${Y(-46)} ${X(66)},${Y(-30)}Q${X(0)},${Y(-37)} ${X(-66)},${Y(-30)}Z" fill="${o.roof}"/>`;
  g += `<path d="M${X(14)},${Y(-76)}H${X(36)}Q${X(44)},${Y(-46)} ${X(66)},${Y(-30)}Q${X(46)},${Y(-33)} ${X(26)},${Y(-34)}Q${X(22)},${Y(-56)} ${X(14)},${Y(-76)}Z" fill="${o.roofShade}"/>`;
  for (let i = 1; i < 7; i += 1) {
    const t = i / 7;
    g += `<path d="M${X(-36 - 20 * t * t)},${Y(-76 + 41 * t)}Q${X(0)},${Y(-79 + 41 * t)} ${X(36 + 20 * t * t)},${Y(-76 + 41 * t)}" fill="none" stroke="${o.roofLine}" stroke-width="${f(0.9 * s)}" opacity=".55"/>`;
  }
  g += `<rect x="${X(-40)}" y="${Y(-81)}" width="${f(80 * s)}" height="${f(7 * s)}" rx="${f(3 * s)}" fill="${o.ridge}"/>`;
  if (o.snow)
    g += `<path d="M${X(-67)},${Y(-31)}Q${X(-46)},${Y(-50)} ${X(-41)},${Y(-80)}Q${X(-20)},${Y(-93)} ${X(0)},${Y(-90)}T${X(41)},${Y(-80)}Q${X(48)},${Y(-50)} ${X(67)},${Y(-31)}q${f(-6 * s)},${f(7 * s)} ${f(-13 * s)},${f(1 * s)}q${f(-9 * s)},${f(8 * s)} ${f(-18 * s)},${f(-2 * s)}q${f(-11 * s)},${f(7 * s)} ${f(-22 * s)},0q${f(-14 * s)},${f(7 * s)} ${f(-28 * s)},0q${f(-13 * s)},${f(7 * s)} ${f(-25 * s)},${f(1 * s)}q${f(-9 * s)},${f(8 * s)} ${f(-28 * s)},0Z" fill="${o.snow}"/><path d="M${X(16)},${Y(-88)}Q${X(34)},${Y(-86)} ${X(41)},${Y(-80)}Q${X(48)},${Y(-50)} ${X(67)},${Y(-31)}q${f(-6 * s)},${f(7 * s)} ${f(-13 * s)},${f(1 * s)}q${f(-9 * s)},${f(8 * s)} ${f(-22 * s)},${f(-2 * s)}Q${X(28)},${Y(-60)} ${X(16)},${Y(-88)}Z" fill="${o.snowShade}"/>`;
  return `<g>${g}</g>`;
}
/** Tea rows on a hill between a top edge and a bottom edge, scalloped bushes. */
export function tea(top, bottom, rows, x0, x1, c, seed, close = 1) {
  const r = rng(seed);
  const at = (curve, x) => curve(x);
  let s = "";
  for (let i = 0; i < rows; i += 1) {
    const t = (i / rows) ** 1.35,
      t2 = ((i + 1) / rows) ** 1.35;
    const size = (9 + 40 * t) * close;
    const y = (x) => at(top, x) + (at(bottom, x) - at(top, x)) * t;
    const y2 = (x) => at(top, x) + (at(bottom, x) - at(top, x)) * t2;
    const gap = y2((x0 + x1) / 2) - y((x0 + x1) / 2);
    let d = "",
      x = x0 - r() * size,
      hi = "";
    d += `M${pt(x, y(x) + gap)}L${pt(x, y(x))}`;
    while (x < x1) {
      const w = size * (0.8 + r() * 0.5),
        nx = x + w,
        up = gap * (0.34 + r() * 0.14);
      d += `Q${pt(x + w * 0.08, y(x + w * 0.3) - up)} ${pt(x + w / 2, y(x + w / 2) - up)}T${pt(nx, y(nx))}`;
      hi += `M${pt(x + w * 0.2, y(x + w * 0.3) - up * 0.55)}Q${pt(x + w * 0.45, y(x + w * 0.45) - up * 1.05)} ${pt(x + w * 0.74, y(x + w * 0.7) - up * 0.55)}`;
      x = nx;
    }
    d += `L${pt(x, y(x) + gap * 1.2)}`;
    for (let k = 8; k >= 0; k -= 1) {
      const xx = x0 + ((x - x0) * k) / 8;
      d += `L${pt(xx, y(xx) + gap * 1.2)}`;
    }
    s += `<path d="${d}Z" fill="${c.row[i % c.row.length]}"/><path d="${hi}" fill="none" stroke="${c.light}" stroke-width="${f(Math.max(1.4, gap * 0.13))}" stroke-linecap="round"/>`;
    // The furrow: a dark line under each row.
    const fur = [];
    for (let k = 0; k <= 10; k += 1) {
      const xx = x0 + ((x1 - x0) * k) / 10;
      fur.push([xx, y(xx) + gap * 0.52]);
    }
    s += `<path d="${smooth(fur)}" fill="none" stroke="${c.furrow}" stroke-width="${f(gap * 0.2)}" opacity=".85"/>`;
  }
  return s;
}
/** A snow peak: lit left face, shaded right face, rock ribs. */
export function peak(x, y, w, h, c, seed, lean = 0) {
  const r = rng(seed);
  const top = [x + lean, y - h];
  const L = ridge([[x - w * 0.5, y], [x - w * 0.2 + lean * 0.4, y - h * 0.52], top], 0.16, 4, r);
  const R = ridge([top, [x + w * 0.17 + lean * 0.4, y - h * 0.6], [x + w * 0.5, y]], 0.16, 4, r);
  const mid = ridge([top, [x + w * 0.05 + lean * 0.7, y - h * 0.62], [x - w * 0.03, y - h * 0.3], [x + w * 0.04, y]], 0.42, 4, r);
  let s = `<path d="${line([...L, ...R])}Z" fill="${c.lit}"/><path d="${line([...mid.slice().reverse().slice(0, -1), ...R])}Z" fill="${c.shade}"/>`;
  let ribs = "";
  for (let i = 0; i < 11; i += 1) {
    const t = 0.18 + r() * 0.62,
      side = r() < 0.62 ? 1 : -1;
    const px = x + lean * (1 - t) + side * w * 0.42 * t * (0.15 + r() * 0.75),
      py = y - h * (1 - t),
      len = h * (0.08 + r() * 0.15);
    ribs += `M${pt(px, py)}l${f(side * len * 0.3)},${f(len * 0.5)}l${f(-side * len * 0.12)},${f(len * 0.12)}l${f(side * len * 0.4)},${f(len * 0.55)}l${f(-side * len * 0.5)},${f(-len * 0.42)}Z`;
  }
  s += `<path d="${ribs}" fill="${c.rock}"/>`;
  return s;
}
/** A line of swell with a foam edge that breaks to one side. */
export function swell(x0, x1, y, amp, n, c, seed, foam = 1, bottom = 400) {
  const r = rng(seed);
  const crest = [];
  const step = (x1 - x0) / n;
  let body = `M${pt(x0, y + bottom)}L${pt(x0, y)}`,
    foamPath = "",
    inner = "",
    spray = "";
  for (let i = 0; i < n; i += 1) {
    const x = x0 + i * step,
      a = amp * (0.65 + r() * 0.6);
    const px = x + step * 0.62,
      py = y - a;
    body += `C${pt(x + step * 0.22, y + a * 0.1)} ${pt(x + step * 0.36, py + a * 0.05)} ${pt(px, py)}C${pt(px + step * 0.12, py + a * 0.04)} ${pt(px + step * 0.17, py + a * 0.5)} ${pt(px + step * 0.05, py + a * 0.55)}C${pt(px + step * 0.12, y - a * 0.02)} ${pt(px + step * 0.24, y + a * 0.04)} ${pt(x + step, y)}`;
    crest.push([px, py, a]);
    // Foam: rounded lobes along the crest.
    const lobes = 9;
    for (let k = 0; k < lobes; k += 1) {
      const t = k / (lobes - 1),
        ang = Math.PI * (0.93 - t * 1.22),
        rad = step * 0.2;
      const fx = px - step * 0.06 + Math.cos(ang) * rad * (0.8 + r() * 0.2),
        fy = py + a * 0.24 - Math.sin(ang) * a * 0.32;
      const q = a * (0.1 + 0.07 * Math.sin(Math.PI * t) + r() * 0.03);
      foamPath += `M${pt(fx - q, fy)}a${f(q)},${f(q)} 0 1 0 ${f(q * 2)},0a${f(q)},${f(q)} 0 1 0 ${f(-q * 2)},0Z`;
    }
    for (let k = 0; k < 9 * foam; k += 1)
      spray += `<circle cx="${f(px - step * 0.16 + r() * step * 0.42)}" cy="${f(py - r() * a * 0.55 + a * 0.05)}" r="${f(1.4 + r() * a * 0.035)}"/>`;
    for (let k = 1; k <= 4; k += 1)
      inner += `M${pt(x + step * (0.1 + k * 0.075), y + a * (0.18 + k * 0.03))}C${pt(x + step * (0.26 + k * 0.05), y - a * 0.02)} ${pt(x + step * (0.4 + k * 0.03), py + a * (0.2 + k * 0.1))} ${pt(px - step * 0.01, py + a * (0.26 + k * 0.1))}`;
  }
  body += `L${pt(x1, y + bottom)}Z`;
  return `<path d="${body}" fill="${c.body}"/><path d="${inner}" fill="none" stroke="${c.line}" stroke-width="${f(amp * 0.055)}" stroke-linecap="round" opacity=".9"/>${foam ? `<path d="${foamPath}" fill="${c.foam}"/><g fill="${c.foam}">${spray}</g>` : ""}`;
}
export function ripples(x0, x1, y0, y1, n, color, seed) {
  const r = rng(seed);
  let d = "";
  for (let i = 0; i < n; i += 1) {
    const t = r() ** 1.2,
      y = y0 + (y1 - y0) * t,
      w = 14 + 90 * t * (0.5 + r()),
      x = x0 + r() * (x1 - x0);
    d += `M${pt(x, y)}q${f(w * 0.25)},${f(-3 - 5 * t)} ${f(w * 0.5)},0t${f(w * 0.5)},0`;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>`;
}
export function boat(x, y, s, sail, hull) {
  const X = (k) => f(x + k * s),
    Y = (k) => f(y + k * s);
  return `<g><path d="M${X(-3)},${Y(-8)}V${Y(-62)}" stroke="#4A2A18" stroke-width="${f(2.4 * s)}"/><path d="M${X(-28)},${Y(-58)}Q${X(-4)},${Y(-52)} ${X(24)},${Y(-58)}Q${X(32)},${Y(-34)} ${X(22)},${Y(-11)}Q${X(-4)},${Y(-5)} ${X(-26)},${Y(-11)}Q${X(-18)},${Y(-34)} ${X(-28)},${Y(-58)}Z" fill="${sail}"/><path d="M${X(4)},${Y(-55)}Q${X(16)},${Y(-56)} ${X(24)},${Y(-58)}Q${X(32)},${Y(-34)} ${X(22)},${Y(-11)}Q${X(12)},${Y(-8)} ${X(5)},${Y(-7.6)}Q${X(12)},${Y(-32)} ${X(4)},${Y(-55)}Z" fill="#F2D9B8"/><path d="M${X(-13)},${Y(-55)}Q${X(-6)},${Y(-32)} ${X(-12)},${Y(-8.5)}" fill="none" stroke="#E3C39B" stroke-width="${f(1.4 * s)}"/><path d="M${X(-42)},${Y(-10)}Q${X(0)},${Y(-1)} ${X(44)},${Y(-12)}Q${X(36)},${Y(7)} ${X(24)},${Y(8)}H${X(-24)}Q${X(-36)},${Y(6)} ${X(-42)},${Y(-10)}Z" fill="${hull}"/><path d="M${X(-39)},${Y(-6)}Q${X(0)},${Y(3)} ${X(41)},${Y(-7)}" fill="none" stroke="#FFF3DC" stroke-width="${f(1.8 * s)}"/></g>`;
}
export function lighthouse(x, y, s) {
  const X = (k) => f(x + k * s),
    Y = (k) => f(y + k * s);
  return `<g><path d="M${X(-15)},${Y(0)}L${X(-10)},${Y(-78)}H${X(10)}L${X(15)},${Y(0)}Z" fill="#FFFDF7"/><path d="M${X(3)},${Y(0)}L${X(2)},${Y(-78)}H${X(10)}L${X(15)},${Y(0)}Z" fill="#D8E2EE"/><path d="M${X(-13.6)},${Y(-22)}L${X(-12.2)},${Y(-44)}H${X(12.2)}L${X(13.6)},${Y(-22)}Z" fill="#EE3F1E"/><rect x="${X(-14)}" y="${Y(-83)}" width="${f(28 * s)}" height="${f(5 * s)}" rx="${f(2 * s)}" fill="#1B2A4A"/><rect x="${X(-8)}" y="${Y(-97)}" width="${f(16 * s)}" height="${f(14 * s)}" fill="#FFD24A"/><path d="M${X(-11)},${Y(-97)}Q${X(0)},${Y(-112)} ${X(11)},${Y(-97)}Z" fill="#EE3F1E"/></g>`;
}
