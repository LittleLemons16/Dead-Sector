// Saltmouth: a container port at night. Quay, warehouses, a canal with bridges, and a moored ship you can walk onto.
import { M4, shade } from './mesh.js';
import { PROPS, L_WALL, L_TOP, L_MET, L_WALL2, L_FLAT } from './props.js';

const PAINT = [0x7d3426, 0x2f5a6b, 0x5b6b40, 0xa27a34, 0x7b7f80, 0x3a4a63, 0x8a4a26];
// A shipping container, lying along x unless v is set. Middle at x, y.
export function container(m, r, x, y, T, H, v, col) {
  const L = 5 * T - 4, W = T - 3, c = shade(col, r.range(.86, 1.12)), d = shade(c, .62), e = r.chance(.5) ? 1 : -1; m.push(M4.t(x, y, 0), M4.rz(v ? Math.PI / 2 : 0)); m.style(L_WALL, .34).box(0, 0, H / 2 + 1, L - 4, W - 3, H - 3, c, 0); m.style(L_WALL, .3).box(0, 0, H - 1, L - 8, W - 8, 1.6, shade(c, 1.08), 0);
  m.style(L_MET, .4); for (const s of [-1, 1]) { m.box(0, s * (W / 2 - 1.6), H - .6, L, 3.4, 3.4, d, .4); m.box(0, s * (W / 2 - 1.2), 2.4, L, 3, 4.6, d, .4); m.box(s * (L / 2 - 1.6), 0, H - .6, 3.4, W, 3.4, d, .4); for (const q of [-1, 1]) { m.box(s * (L / 2 - 2), q * (W / 2 - 2), H / 2, 4.6, 4.6, H, d, .4); m.box(s * (L / 2 - 3), q * (W / 2 - 3), H + 1.4, 6.4, 6, 2, 0x34383b, .4); } }
  for (const q of [-9, -3, 3, 9]) m.cyl([e * (L / 2 + .4), q, 3], [e * (L / 2 + .4), q, H - 3], .9, .9, 0xa7aaa6, 5); m.style(L_FLAT, .15); const k = r.int(0, 3); if (k === 0) m.box(r.range(-40, 40), 0, H + .1, 34, 9, .5, 0xc9c6b8, 0); else if (k === 1) for (const q of [-4, 4]) m.box(-e * 60, q, H + .1, 40, 3, .5, 0xc9c6b8, 0); if (r.chance(.45)) m.ell(r.range(-70, 70), r.range(-7, 7), H - .2, r.range(8, 20), r.range(5, 9), .7, 0x4a2a1a, 9); m.pop().pop();
}

export function docks(m, { building, rooms, T, C }) {
  const { r, tw, tH } = m, fx = r.chance(.5), fy = r.chance(.5), X = (x, w = 1) => fx ? tw - x - w : x, Y = (y, h = 1) => fy ? tH - y - h : y, R = (x, y, w, h, t, g) => m.rect(X(x, w), Y(y, h), w, h, t, g), at = (x, y) => m.ti(X(x), Y(y)), wx = (x) => fx ? m.w - x : x, wy = (y) => fy ? m.h - y : y;
  const turn = (q) => q & 1 ? (fy ? 4 - q : q) : fx ? (q + 2) % 4 : q; // a quarter turn after mirroring
  const P = (k, cx, cy, q = 0, o = {}, pad = 0) => { const D = PROPS[k], w = q & 1 ? D.h : D.w, h = q & 1 ? D.w : D.h; return m.put(k, fx ? m.cw - cx - w : cx, fy ? m.ch - cy - h : cy, turn(q), o, pad); };
  m.skip = new Uint8Array(tw * tH); m.edge = new Uint8Array(tw * tH); const box = [];
  const S = tH - r.int(16, 18), I = r.int(26, 29), A = r.int(5, 9), L = r.int(36, 40), Q = S + 2; // quay edge, canal, ship
  R(2, 2, tw - 4, S - 2, 0, 0); R(0, S, tw, tH - S, 5, 3); const top = r.int(13, 16); R(I, top, 6, S - top, 5, 3);
  // bridges over the canal
  const br = [S - 8, r.int(top + 6, S - 15)]; for (const y of br) { R(I - 1, y, 8, 3, 0, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { m.edge[at(I + i, y + j)] = 2; m.res[at(I + i, y + j)] = 1; } }
  // the ship, with a pointed bow, a deckhouse and two gangways
  R(A, Q, L, 9, 0, 1); for (let i = 0; i < 4; i++) { const n = [4, 3, 2, 1][3 - i]; for (let j = 0; j < 9; j++) if (Math.abs(j - 4) > 4 - n + (i === 3 ? 0 : 0)) R(A + L - 4 + i, Q + j, 1, 1, 5, 3); } for (let j = 0; j < 9; j++) for (let i = 0; i < L; i++) if (m.t[at(A + i, Q + j)] === 0) m.edge[at(A + i, Q + j)] = 1;
  building(m, X(A + 1, 8), Y(Q + 1, 7), 8, 7, 2, r, { doors: 2 }); for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) m.wh[at(A + 1 + i, Q + 1 + j)] = 62; const house = m.rooms.length;
  const gang = [A + r.int(10, 12), A + L - r.int(9, 11)]; for (const x of gang) { R(x, S, 3, 2, 0, 1); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { m.edge[at(x + i, S + j)] = 2; m.res[at(x + i, S + j)] = 1; m.res[at(x + i, S - 1 - j)] = 1; m.res[at(x + i, Q + j)] = 1; } }
  // containers: a block of w by h tiles of them, lying along x or y
  const boxes = (x, y, n, v) => { for (let k = 0; k < n; k++) { const bx = v ? x + k : x, by = v ? y : y + k, w = v ? 1 : 5, h = v ? 5 : 1, H = r.pick([48, 50, 52, 56]); R(bx, by, w, h, 1, 0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = at(bx + i, by + j); m.skip[q] = 1; m.wh[q] = H; } box.push([(X(bx, w) + w / 2) * T, (Y(by, h) + h / 2) * T, H, v, r.pick(PAINT)]); } };
  for (const [i, n] of [[A + 13 + r.int(0, 1), 2], [A + 21 + r.int(0, 1), r.int(1, 2)]]) if (i + 5 < A + L - 6 && gang.every((g) => g + 3 <= i || g >= i + 5)) boxes(i, Q + 1 + r.int(2, 4), n, 0); else boxes(i, Q + 6, 1, 0);
  // buildings on land
  const N = r.int(9, 11); building(m, X(4, I - 8), Y(3, N), I - 8, N, 2, r, { doors: 3 }); const off = m.rooms.length; const ex = I + 9, ew = tw - 4 - ex; building(m, X(ex, ew), Y(4, 15), ew, 15, 2, r, { doors: 4 }); const wa = m.rooms.length;
  // the container yard fills the rest
  const y0 = N + 6; for (const [a, b, y1] of [[4, I - 3, S - 10], [ex - 1, tw - 4, S - 10]]) { let y = a === 4 ? y0 : 22; while (y + 2 <= y1) { const v = y + 5 <= y1 && r.chance(.45), h = v ? 5 : r.int(2, 3); if (y + h > y1) break; let x = a + r.int(0, 2); while (x + 5 <= b) { if (r.chance(.8)) { if (v) { const n = r.int(2, 3); boxes(x, y, n, 1); x += n + r.int(3, 4); } else { boxes(x, y, h - (r.chance(.3) ? 1 : 0), 0); x += 5 + r.int(3, 4); } } else x += r.int(4, 6); } y += h + r.int(3, 4); } }
  m.rooms.forEach((q, i) => { q.kit = i < house ? ['bed', 'locker', 'table', 'console', 'crate'] : i < off ? ['desk', 'locker', 'shelf', 'table', 'crate', 'sofa'] : i < wa ? ['pallet', 'crate', 'shelf', 'steel', 'pallet', 'reel', 'forklift', 'barrel'] : null; q.lamp = i < house ? [1.2, .8, .42] : i < off ? [1, 1.02, .92] : [1.25, .82, .4]; });
  m.sea = { S, I, top, A, L, Q, fx, fy };

  const cranes = [A + 15, A + L - 5].filter((x) => x + 5 < tw - 3 && (x + 5 < I - 1 || x > I + 7)); if (!cranes.length) cranes.push(I - 9 > 4 ? I - 9 : I + 8);
  m.dress = () => {
    for (const x of cranes) for (const a of [0, 4]) for (const y of [S - 7, S - 2]) { const cx = (x + a) * 2, cy = y * 2; for (let j = 0; j < 1; j++) { const px = fx ? m.cw - cx - 1 : cx, py = fy ? m.ch - cy - 1 : cy; m.f[py * m.cw + px] = 1 | 4 | 8; m.lows.push({ x: (px + .5) * C, y: (py + .5) * C, hw: 8, hh: 8, id: -1 }); } }
    for (let x = 4; x < tw - 4; x += r.int(7, 9)) if (x < I - 1 || x > I + 7) P('lamp', x * 2, S * 2 - 1, 3, { c: [1.42, .82, .34] }); for (let y = 6; y < S - 9; y += r.int(8, 10)) for (const [a, q] of [[I * 2 - 1, 2], [(I + 6) * 2, 0]]) if (y > top) P('lamp', a, y * 2, q, { c: [1.42, .82, .34] });
    for (let k = 0, n = 0; k < 400 && n < 9; k++) { const x = r.int(3, tw - 4), y = r.int(3, S - 9); if (m.t[at(x, y)] || m.g[at(x, y)] || m.lights.some((l) => (l.x - (X(x) + .5) * T) ** 2 + (l.y - (Y(y) + .5) * T) ** 2 < 330 ** 2)) continue; if (P(r.chance(.35) ? 'flood' : 'lamp', x * 2, y * 2, r.int(0, 3), { c: [1.42, .82, .34] })) n++; }
    for (const [x, y] of [[A + 11, Q + .6], [A + L - 6, Q + 8.4], [A + 20, Q + 8.4]]) m.lights.push({ x: wx(x * T), y: wy(y * T), z: 58, r: 330, c: [.95, 1.1, 1.2], fl: r.chance(.25) ? 'bad' : 0, bulb: 1 });
    const yard = (x, y) => m.g[m.ti(x, y)] === 0, deck = (x, y) => m.g[m.ti(x, y)] === 1, dry = (x, y) => m.g[m.ti(x, y)] !== 2; m.scatter('hatch', 1, deck, {}, 1); m.scatter('van', 2, yard, () => ({ jit: .3 })); m.scatter('car', 3, yard, () => ({ jit: .4, burnt: r.chance(.4) })); m.scatter('forklift', 4, yard, { jit: .5 }, 1); m.scatter('reel', 7, dry); m.scatter('pallet', 20, dry, { jit: .2 }); m.scatter('crate', 12, dry); m.scatter('barrel', 13, dry); m.scatter('steel', 6, yard); m.scatter('barrier', 7, yard, { jit: .12 }); m.scatter('sandbag', 3, yard); m.scatter('net', 14, dry, { jit: 1 }); m.scatter('trash', 12, yard); m.scatter('dumpster', 3, yard);
    rooms(m, { any: ['pallet', 'crate', 'shelf', 'steel', 'reel'], lamp: [1.2, .8, .42], p: 1 }); for (let k = 0; k < 2; k++) m.scatterAt('fire', yard);
  };
  m.paint = () => {
    const M = m.stat, U = m.tall, wet = (x, y) => x < 0 || y < 0 || x >= tw || y >= tH || m.t[m.ti(x, y)] === 5, line = (x, y, w, h, c) => M.box(x, y, .2, w, h, .3, c, 0); for (const b of box) container(M, r, b[0], b[1], T, b[2], b[3], b[4]);
    // edges against the water
    for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) if (m.t[m.ti(x, y)] === 0 || m.t[m.ti(x, y)] === 4) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!wet(x + dx, y + dy) || x + dx < 0 || y + dy < 0 || x + dx >= tw || y + dy >= tH) continue; const e = m.edge[m.ti(x, y)], px = (x + .5) * T, py = (y + .5) * T, B = (o, z, w, h, c, l = T) => M.box(px + dx * (T / 2 + o), py + dy * (T / 2 + o), z, dx ? w : l, dy ? w : l, h, c, 0), k = (x * 3 + y * 5) % 4;
      if (e === 1) { M.style(L_MET, .4); B(9, 1, 20, 3, 0x5a2119, T + 14); B(5, 6, 9, 12, 0x1d2529, T + 6); B(3, 12.6, 6, 2.4, 0xa9a69a, T + 4); if (k === 0) { M.style(L_FLAT, .05).cyl([px + dx * 38, py + dy * 38, 1], [px + dx * 38, py + dy * 38, 7], 8, 8, 0x0d0e0f, 14); M.cyl([px + dx * 38, py + dy * 38, 7], [px + dx * 38, py + dy * 38, 7.4], 4, 4, 0x24282a, 12); } }
      else if (e === 2) { M.style(L_MET, .5); B(3, 2, 8, 5, 0x3a4146, T); B(4, 19, 2.6, 2.6, 0xb8942e, T); B(4, 11, 1.6, 1.6, 0x6f757a, T); for (const q of [-.5, 0]) { const a = q * T; M.cyl([px + dx * 24 + (dx ? 0 : a), py + dy * 24 + (dy ? 0 : a), 0], [px + dx * 24 + (dx ? 0 : a), py + dy * 24 + (dy ? 0 : a), 20], 1.5, 1.5, 0xb8942e, 6); } }
      else { M.style(L_WALL2, .2); B(1, 2.6, 15, 5.2, 0xc6c2b4, T); M.style(L_FLAT, .1); B(4.4, 5.3, 3, .4, k & 1 ? 0xb8942e : 0x1f2022, T); if (k === 2) { M.style(L_FLAT, .05); for (const q of [-9, 9]) M.cyl([px + dx * 32 + (dx ? 0 : q), py + dy * 32 + (dy ? 0 : q), 0], [px + dx * 32 + (dx ? 0 : q), py + dy * 32 + (dy ? 0 : q), 3.4], 7, 6.4, 0x111213, 12); } if (k === 0) { const qx = px + dx * 14, qy = py + dy * 14; M.style(L_MET, .5).cyl([qx, qy, 4], [qx, qy, 13], 4, 3.4, 0x2b2f33, 12); M.cyl([qx, qy, 13], [qx, qy, 16], 6, 6, 0x3b4146, 12); } }
      if (e !== 1 && !(m.edge[m.ti(x, y)] === 2)) { const ax = px - dx * 8, ay = py - dy * 8; if (m.free(ax, ay, 12)) m.vents.push([ax, ay]); }
    }
    // mooring lines from the quay to the ship
    M.style(L_FLAT, .1); for (const x of [A + 3, A + 17, A + 27, A + L - 6]) { const a = [wx(x * T), wy(S * T - 6), 13], b = [wx((x + 1.6) * T), wy(Q * T + 4), 14], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 7]; if (x > I - 1 && x < I + 6) continue; M.cyl(a, c, 1.3, 1.3, 0xb5a988, 5); M.cyl(c, b, 1.3, 1.3, 0xb5a988, 5); }
    // crane rails, the crane itself, and lanes on the ground
    M.style(L_MET, .5); for (const y of [S - 6.75, S - 1.75]) for (const [a, b] of [[2, I - 1], [I + 7, tw - 2]]) { const x0 = wx(a * T), x1 = wx(b * T), yy = wy(y * T); line((x0 + x1) / 2, yy, Math.abs(x1 - x0), 5, 0x4a4f53); line((x0 + x1) / 2, yy, Math.abs(x1 - x0), 1.4, 0x121415); }
    for (const x of cranes) { const w = 4.25, ys = [S - 6.75, S - 1.75], c = 0xa8482a, z = 100; for (const a of [0, 1]) for (const y of ys) { const lx = wx((x + .25 + a * (w - .25)) * T), ly = wy(y * T); M.style(L_MET, .4).box(lx, ly, 5, 24, 16, 9, 0x26292c, 1); M.box(lx, ly, 34, 10, 10, 58, c, .8); U.style(L_MET, .4).box(lx, ly, 80, 9, 9, 40, c, .8); m.lights.push({ x: lx, y: ly + 1, z: 50, r: 1, c: [0, 0, 0], off: true }); }
      const X0 = wx((x + .25) * T), X1 = wx((x + w) * T), Yb = wy((S - 9) * T), Ye = wy((Q + 10) * T), my = (Yb + Ye) / 2, len = Math.abs(Ye - Yb); U.style(L_MET, .4); for (const y of ys) U.box((X0 + X1) / 2, wy(y * T), z - 2, Math.abs(X1 - X0) + 8, 7, 7, shade(c, .8), .6); const mx = (X0 + X1) / 2; for (const s of [-1, 1]) U.box(mx + s * 26, my, z + 4, 6, len, 7, c, .6); for (let q = 0; q <= len; q += 58) { const yy = Math.min(Yb, Ye) + q; U.box(mx, yy, z + 4, 50, 3.4, 4, shade(c, .8), .3); if (q + 58 <= len) { U.push(M4.t(mx, yy + 29, z + 4), M4.rz(q / 58 & 1 ? .84 : -.84)); U.box(0, 0, 0, 76, 2, 2.4, shade(c, .7), 0); U.pop().pop(); } }
      const ty = wy((Q + 4) * T); U.box(mx, ty, z + 9, 46, 30, 8, 0x3a4146, 1); for (const s of [-1, 1]) U.cyl([mx + s * 12, ty, z - 36], [mx + s * 12, ty, z + 4], .7, .7, 0x15181a, 4); U.box(mx, ty, z - 38, 44, 15, 5, 0xb8942e, .8); m.lights.push({ x: mx, y: wy((S - 4) * T), z: 78, r: 470, c: [1.5, 1.05, .56], fl: 0, bulb: 1 }, { x: mx, y: wy((Q + 1.5) * T), z: 78, r: 400, c: [1.3, .92, .5], fl: 0, bulb: 1 }); }
    M.style(L_FLAT, .1); for (let x = 3; x < tw - 3; x += 2) for (const y of [S - 9.2]) { const k = m.ti(X(x), Y(y | 0)); if (!m.t[k] && !m.g[k]) line((X(x) + .5) * T, wy(y * T), 34, 3, 0x6a5a2a); }
    // boats, buoys and the sea beyond
    const boat = (x, y, a, o) => { M.push(M4.t(wx(x * T), wy(y * T), 0), M4.rz(a)); PROPS.boat.f(M, r, o); M.pop().pop(); }; boat(I + 1.5, top + 3.4, Math.PI / 2 + r.range(-.1, .1), { c: 0x2f5a6b }); boat(I + 4.4, top + r.range(9, 12), -Math.PI / 2 + r.range(-.2, .2), { c: 0x7d3426, up: r.chance(.5) }); if (A + L + 5 < tw - 1) boat(A + L + 5, S + 1.6, r.range(-.1, .1), { c: 0x5b6b40, big: 1 }); boat(r.int(8, 40), Q + 11.7, r.range(-.5, .5), { c: 0xa27a34 });
    for (const [x, y] of [[A + L + 3, Q + 8], [A - 2, Q + 11], [I + 3, S + .9]]) { const bx = wx(x * T), by = wy(y * T); M.style(L_MET, .4).cyl([bx, by, 0], [bx, by, 7], 12, 10, 0x9c2f1c, 16); M.cyl([bx, by, 7], [bx, by, 26], 5, 2, 0x9c2f1c, 10); M.style(L_FLAT, 0).ell(bx, by, 28, 3, 3, 3, 0xff5030, 8); m.lights.push({ x: bx, y: by, z: 30, r: 210, c: [1.4, .16, .08], fl: 'pulse' }); }
  };
}
void L_TOP;
