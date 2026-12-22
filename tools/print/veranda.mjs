import * as A from "./strokes.mjs";
import { father, mother, girl, boy, cat } from "./people.mjs";
const f = (n) => Math.round(n * 10) / 10;
/** The veranda in the view's 2400 x 1350 frame: boards, the family and the cat. Clear above the floor. */
export function veranda({ W = 2400, H = 1350, edge = 1078, fx = 1545, k = 4.1, people = true } = {}) {
  const r = A.rng(19);
  let defs =
    A.gradient("fl", [
      [0, "#FFD79B"],
      [0.12, "#F2AE66"],
      [0.5, "#D98842"],
      [1, "#B4632B"],
    ]) +
    A.gradient("fe", [
      [0, "#8A4A20"],
      [1, "#4C2510"],
    ]);
  defs += `<radialGradient id="gl" cx=".5" cy="0" r="1" gradientTransform="translate(.5 0) scale(1 1) translate(-.5 0)"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".95"/><stop offset=".5" stop-color="#FFC46B" stop-opacity=".45"/><stop offset="1" stop-color="#FFC46B" stop-opacity="0"/></radialGradient>`;
  let s = `<rect x="0" y="${edge}" width="${W}" height="${H - edge}" fill="url(#fl)"/>`;
  // Boards run along the veranda and get wider towards us.
  const ys = [];
  let y = edge,
    h = 17;
  while (y < H) {
    ys.push([y, h]);
    y += h;
    h *= 1.42;
  }
  for (const [y0, h0] of ys) {
    let grain = "";
    for (let i = 0; i < 16; i += 1) {
      const gx = r() * W,
        gw = 120 + r() * 420,
        gy = y0 + h0 * (0.15 + r() * 0.7);
      grain += `M${f(gx)},${f(gy)}q${f(gw * 0.25)},${f((r() - 0.5) * h0 * 0.18)} ${f(gw * 0.5)},0t${f(gw * 0.5)},0`;
    }
    s += `<path d="${grain}" fill="none" stroke="#8F4B1E" stroke-width="${f(Math.max(1, h0 * 0.025))}" opacity=".32"/>`;
    s += `<rect x="0" y="${f(y0)}" width="${W}" height="${f(Math.max(1.6, h0 * 0.045))}" fill="#7A3C16" opacity=".75"/><rect x="0" y="${f(y0 + Math.max(1.6, h0 * 0.045))}" width="${W}" height="${f(Math.max(1.4, h0 * 0.04))}" fill="#FFE2AE" opacity=".8"/>`;
    const jx = r() * W;
    s += `<rect x="${f(jx)}" y="${f(y0)}" width="2.4" height="${f(h0)}" fill="#7A3C16" opacity=".6"/><rect x="${f((jx + W * 0.55) % W)}" y="${f(y0)}" width="2.4" height="${f(h0)}" fill="#7A3C16" opacity=".6"/>`;
  }
  s += `<path d="M${fx - 660},${edge}H${fx + 660}Q${fx + 520},${H} ${fx},${H}T${fx - 660},${edge}Z" fill="url(#gl)"/>`;
  s += `<rect x="0" y="${edge - 9}" width="${W}" height="11" fill="#FFE7B8"/><rect x="0" y="${edge + 2}" width="${W}" height="4" fill="#8A4A20"/>`;
  if (people) {
    const base = edge + 26;
    const sh = (x, w, l) =>
      `<path d="M${f(x - w)},${base}L${f(x + w)},${base}L${f(x + w * 1.35 + (x - fx) * 0.24)},${f(base + l)}Q${f(x + (x - fx) * 0.24)},${f(base + l * 1.12)} ${f(x - w * 1.35 + (x - fx) * 0.24)},${f(base + l)}Z" fill="#5A2509" opacity=".34"/>`;
    const at = [fx - 62 * k, fx - 14 * k, fx + 24 * k, fx + 66 * k, fx + 128 * k];
    s +=
      sh(at[0], 22 * k, 52 * k) +
      sh(at[1], 15 * k, 38 * k) +
      sh(at[2], 13 * k, 31 * k) +
      sh(at[3], 21 * k, 49 * k) +
      sh(at[4], 9 * k, 17 * k);
    s +=
      father(at[0], base, k) +
      girl(at[1], base + 2, k, -2) +
      mother(at[3], base, k, -3) +
      boy(at[2], base + 4, k, 3) +
      cat(at[4], base + 3, k);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${s}</svg>`;
}

/** The cat alone, for the top edge of the chat. */
export function catPicture() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" width="150" height="150">${cat(62, 144, 3.9)}</svg>`;
}

/** The family alone on an open sky, for the small browser window in "How it works". */
export function familyPicture() {
  const [W, H, base, k] = [900, 620, 520, 5];
  const defs =
    A.gradient("s", [
      [0, "#1F92E6"],
      [0.5, "#9BE0F4"],
      [0.86, "#FFF3CF"],
    ]) +
    A.gradient("w", [
      [0, "#F2AE66"],
      [1, "#C8743A"],
    ]);
  const at = [270, 510, 710, 920].map((x) => x - 140);
  const people =
    father(at[0], base + 14, k) + girl(at[1], base + 16, k, -2) + mother(at[3], base + 14, k, -3) + boy(at[2], base + 18, k, 3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="url(#s)"/><circle cx="480" cy="300" r="190" fill="#FF3F18"/><rect y="${base - 8}" width="${W}" height="8" fill="#FFE7B8"/><rect y="${base}" width="${W}" height="${H - base}" fill="url(#w)"/>${people}</svg>`;
}
