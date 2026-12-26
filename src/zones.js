// Level plans for the city, the forest and the lab. Every map is a wide main road through a row of open areas, in the order you
// visit them, with rooms along the way and one or two shortcuts. The harbour has its own plan in docks.js.
import { L_MET, L_FLAT } from './props.js';

const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// Places on a grid, and the road through them. Starts in a corner and ends as far along as it can
export function plan(m, cols, rows, sx, sy, ox, oy) {
  const r = m.r, N = cols * rows, at = (i, j) => j * cols + i, want = N < 7 || m.short ? 6 : 8, nb = (k) => r.shuffle([0, 1, 2, 3]).map((d) => [k % cols + DIR[d][0], (k / cols | 0) + DIR[d][1]]).filter(([i, j]) => i >= 0 && j >= 0 && i < cols && j < rows).map(([i, j]) => at(i, j));
  let best = [], bs = 0; for (let q = 0; q < 80; q++) { const p = [r.pick([0, cols - 1, at(0, rows - 1), N - 1])]; for (;;) { const o = nb(p[p.length - 1]).filter((k) => !p.includes(k)); if (!o.length || p.length >= want) break; o.sort((a, b) => nb(a).filter((k) => !p.includes(k)).length - nb(b).filter((k) => !p.includes(k)).length); p.push(r.chance(.75) ? o[0] : r.pick(o)); } const e = p[p.length - 1], sc = p.length * 10 + Math.abs(p[0] % cols - e % cols) + Math.abs((p[0] / cols | 0) - (e / cols | 0)); if (sc > bs) { bs = sc; best = p; } }
  const nodes = []; for (let k = 0; k < N; k++) nodes.push({ k, i: k % cols, j: k / cols | 0, x: ox + (k % cols) * sx, y: oy + (k / cols | 0) * sy, n: best.indexOf(k), on: [] });
  const edges = [], link = (a, b, main) => { const d = DIR.findIndex(([x, y]) => nodes[a].i + x === nodes[b].i && nodes[a].j + y === nodes[b].j); nodes[a].on[d] = nodes[b].on[(d + 2) % 4] = main ? 2 : 1; edges.push({ a: nodes[a], b: nodes[b], main }); };
  for (let i = 1; i < best.length; i++) link(best[i - 1], best[i], 1); for (const n of nodes) if (n.n < 0) { const o = nb(n.k).filter((k) => nodes[k].n > 0 && nodes[k].n < best.length - 1); if (o.length) { link(n.k, o[0], 1); n.side = 1; } }
  // shortcuts: never straight to the end, and never past half the map
  let c = N > 6 ? 2 : 1; for (const k of r.shuffle(best.slice())) for (const q of nb(k)) { const a = nodes[k], b = nodes[q]; if (!c || a.n < 0 || b.n < 0 || b.n - a.n < 3 || b.n - a.n > 5 || b.n === best.length - 1 || edges.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) continue; link(k, q, 0); c--; }
  m.plan = { nodes, edges, path: best.map((k) => nodes[k]), cols, rows, sx, sy }; return m.plan;
}
// Follow the middle of the road, one tile at a time
export function roadTiles(P) { const o = []; for (let i = 1; i < P.path.length; i++) { const a = P.path[i - 1], b = P.path[i], dx = b.x - a.x, dy = b.y - a.y, n = Math.max(Math.abs(dx), Math.abs(dy)); for (let k = 0; k < n; k++) o.push([Math.round(a.x + dx * k / n), Math.round(a.y + dy * k / n)]); } const e = P.path[P.path.length - 1]; o.push([e.x, e.y]); return o; }

// One building: a big room, or two with a wide way through. Doors are three tiles wide and never blocked
export function house(m, x, y, w, h, g, o = {}) {
  const r = m.r, R0 = m.rooms.length, keep = (a, b, c, d) => { for (let j = b; j < b + d; j++) for (let i = a; i < a + c; i++) if (m.isF(i, j)) m.res[m.ti(i, j)] = 1; }; m.rect(x, y, w, h, 1, g); m.rect(x + 1, y + 1, w - 2, h - 2, 0, g); const A = [x + 1, y + 1, w - 2, h - 2], add = (a, b, c, d) => m.rooms.push({ x: a, y: b, w: c, h: d, g, bld: 1 }); let cut = -9;
  const v = w >= h; if (Math.max(w, h) >= 13) { const s = r.int(5, (v ? w : h) - 7); cut = s; if (v) { m.rect(x + s, y + 1, 1, h - 2, 1); const q = y + 1 + r.int(0, h - 5); m.rect(x + s, q, 1, 3, 0); keep(x + s - 1, q, 3, 3); add(A[0], A[1], s - 1, A[3]); add(x + s + 1, A[1], w - s - 2, A[3]); } else { m.rect(x + 1, y + s, w - 2, 1, 1); const q = x + 1 + r.int(0, w - 5); m.rect(q, y + s, 3, 1, 0); keep(q, y + s - 1, 3, 3); add(A[0], A[1], A[2], s - 1); add(A[0], y + s + 1, A[2], h - s - 2); } } else add(...A);
  let n = 0; for (const s of o.sides || r.shuffle([0, 1, 2, 3])) { if (n >= (o.doors || 3)) break; const hor = s < 2, len = hor ? w : h, L = []; for (let p = 1; p <= len - 4; p++) { if (hor === v && p <= cut && p + 2 >= cut) continue; let ok = true; for (let i = 0; i < 3 && ok; i++) { const [a, b] = s === 0 ? [x + p + i, y - 1] : s === 1 ? [x + p + i, y + h] : s === 2 ? [x - 1, y + p + i] : [x + w, y + p + i]; if (!m.isF(a, b)) ok = false; } if (ok) L.push(p); } if (!L.length) continue; L.sort((a, b) => Math.abs(a + 1.5 - len / 2) - Math.abs(b + 1.5 - len / 2)); const p = L[r.int(0, Math.min(3, L.length - 1))];
    const D = hor ? [x + p, s ? y + h - 1 : y, 3, 1] : [s === 2 ? x : x + w - 1, y + p, 1, 3]; if (n === 2) { m.t[m.ti(D[0] + (hor ? 1 : 0), D[1] + (hor ? 0 : 1))] = 2; } else { m.rect(...D, 0); if (hor) keep(D[0], D[1] - 1, 3, 3); else keep(D[0] - 1, D[1], 3, 3); } n++; }
  if (!n) { m.rooms.length = R0; m.rect(x, y, w, h, 1, g); } return n;
}

// ---------------------------------------------------------------- Ashgrove: a road through town
export function streets(m, { tree, rooms, T }) {
  const { r, tw, tH } = m, P = plan(m, 3, m.small ? 2 : 3, 19, 17, 14, 13); m.parks = []; m.lots = []; m.paving = [];
  for (const n of P.nodes) m.rect(n.x - 4, n.y - 4, 8, 8, 0, 1); const legs = [];
  for (const e of P.edges) { const x = Math.min(e.a.x, e.b.x), y = Math.min(e.a.y, e.b.y), h = e.a.y === e.b.y, w = e.main ? 4 : 2; if (h) m.rect(x, y - w, P.sx, w * 2, 0, 1); else m.rect(x - w, y, w * 2, P.sy, 0, 1); if (e.main) legs.push([x, y, h]); }
  // the road surface runs on past the first and last place, so it reads as one road
  for (const n of P.nodes) if (n.n >= 0 || n.side) m.rect(n.x - 3, n.y - 3, 6, 6, 0, 0); for (const [x, y, h] of legs) if (h) m.rect(x, y - 3, P.sx, 6, 0, 0); else m.rect(x - 3, y, 6, P.sy, 0, 0);
  // blocks between the roads: open ground next to the places you go, buildings elsewhere
  const X = [2], Y = [2]; for (let i = 0; i < P.cols; i++) X.push(14 + i * P.sx - 4, 14 + i * P.sx + 4); X.push(tw - 2); for (let j = 0; j < P.rows; j++) Y.push(13 + j * P.sy - 4, 13 + j * P.sy + 4); Y.push(tH - 2); const B = {}; for (let j = 0; j <= P.rows; j++) for (let i = 0; i <= P.cols; i++) B[i + ',' + j] = { x: X[i * 2], y: Y[j * 2], w: X[i * 2 + 1] - X[i * 2], h: Y[j * 2 + 1] - Y[j * 2] };
  const K = r.shuffle(['park', 'lot', 'plaza', 'park', 'lot', 'plaza', 'lot', 'park']); P.path.forEach((n, i) => { const o = r.shuffle([[0, 0], [1, 0], [0, 1], [1, 1]]).map(([a, b]) => B[(n.i + a) + ',' + (n.j + b)]).filter((b) => !b.k && b.w > 5 && b.h > 5); for (const b of o.slice(0, i === P.path.length - 1 ? 2 : i % 2 ? 1 : 0)) b.k = K[i % K.length]; });
  for (const b of Object.values(B)) { const { x, y, w, h } = b; if (b.k === 'park') { m.rect(x, y, w, h, 0, 3); m.parks.push([x, y, w, h]); } else if (b.k) { m.rect(x, y, w, h, 0, b.k === 'lot' ? 0 : 1); m.lots.push([x, y, w, h, b.k]); } }
  for (const b of Object.values(B)) if (!b.k) { const { x, y, w, h } = b; if (w >= 7 && h >= 6 && house(m, x, y, w, h, 2)) continue; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m.wh[m.ti(i, j)] = 62; }
  // where two places next to each other have no road between them, a building stands in the gap, open to one side only
  for (const a of P.nodes) for (const d of [0, 1]) { const b = P.nodes.find((q) => q.i === a.i + DIR[d][0] && q.j === a.j + DIR[d][1]); if (b && !a.on[d]) house(m, ...(d ? [a.x - 4, a.y + 4, 8, P.sy - 8] : [a.x + 4, a.y - 4, P.sx - 8, 8]), 2, { sides: [(d ? [1, 0] : [3, 2])[a.n >= 0 && (b.n < 0 || a.n < b.n) ? 1 : 0]], doors: 1 }); }
  m.paint = () => {
    const R = m.stat; R.style(L_MET, .1); for (const [x, y, h] of legs) { const len = h ? P.sx : P.sy; for (let k = 5; k < len - 4; k += 2) h ? R.box((x + k) * T, y * T, .2, 38, 5, .3, 0x8a7a34, 0) : R.box(x * T, (y + k) * T, .2, 5, 38, .3, 0x8a7a34, 0); for (const q of [3.500, len - 3.500]) for (let k = 0; k < 7; k++) { const o = (k - 3) * T * 6 / 7; h ? R.box((x + q) * T, y * T + o, .2, 36, 17, .3, 0x6a675e, 0) : R.box(x * T + o, (y + q) * T, .2, 17, 36, .3, 0x6a675e, 0); } }
    for (const [x, y, w, h, k] of m.lots) if (k === 'lot') for (let i = 0; i <= w; i += 2) for (const yy of [y + 1.2, y + h - 1.2]) R.box((x + i) * T, yy * T, .2, 3, 90, .3, 0x6a675e, 0);
    for (const [x, y, h] of legs) { const a = (h ? x + P.sx / 2 : x + 1.500) * T, b = (h ? y + 1.500 : y + P.sy / 2) * T; R.style(L_MET, .06).cyl([a, b, 0], [a, b, .6], 14, 14, 0x2a2826, 18); R.cyl([a, b, .5], [a, b, 1], 11.500, 11.500, 0x1b1a19, 18); for (let k = -2; k <= 2; k++) R.box(a, b + k * 4.400, 1.100, 2 * Math.sqrt(110 - k * k * 19.400), 1.600, .5, 0x34312e, 0); m.vents.push([a, b]); }
  };
  m.dress = () => {
    // street lights on both sides of the road, all the way along
    for (const [x, y, h] of legs) for (const [q, s] of [[.3, 0], [.7, 1]]) h ? m.put('lamp', Math.round((x + P.sx * q) * 2), s ? (y + 3) * 2 : (y - 3) * 2 - 1, s ? 3 : 1) : m.put('lamp', s ? (x + 3) * 2 : (x - 3) * 2 - 1, Math.round((y + P.sy * q) * 2), s ? 2 : 0); for (const n of P.nodes) m.put('lamp', (n.x - 4) * 2 + 1, (n.y - 4) * 2 + 1, 0);
    // cars stand at the kerb, along the road, so the middle is always open
    for (const [x, y, h] of legs) for (const s of [-1, 1]) if (r.chance(.55)) { const q = r.int(5, 9), van = r.chance(.2), o = { jit: .12, burnt: r.chance(.25), police: r.chance(.16), amb: r.chance(.5) }; h ? m.put(van ? 'van' : 'car', (x + q) * 2, s < 0 ? (y - 3) * 2 : (y + 3) * 2 - 3, 0, o) : m.put(van ? 'van' : 'car', s < 0 ? (x - 3) * 2 : (x + 3) * 2 - 3, (y + q) * 2, 1, o); }
    const walk = (x, y) => m.g[m.ti(x, y)] === 1, off = (x, y) => !walk(x, y) && m.g[m.ti(x, y)] !== 2; for (const [x, y, w, h, k] of m.lots) if (k === 'lot') for (let i = 0; i < w - 2; i += 2) if (r.chance(.3)) m.put('car', (x + i) * 2, r.chance(.5) ? y * 2 : (y + h) * 2 - 5, 1, { jit: .06, burnt: r.chance(.2) });
    m.scatter('dumpster', 5, (x, y) => walk(x, y) && (!m.isF(x - 1, y) || !m.isF(x, y - 1) || !m.isF(x + 1, y) || !m.isF(x, y + 1))); m.scatter('barrel', 7, off); m.scatter('sandbag', 3, off); m.scatter('crate', 5, walk); m.scatter('trash', 26, walk); m.scatter('hydrant', 6, walk);
    for (const [x, y, w, h] of m.parks) { for (let k = 0; k < w * h / 16; k++) { const a = r(), b = r(); tree(m, x + (r.chance(.5) ? a * w : (a < .5 ? a * 3 : w - (1 - a) * 3)), y + b * h, r.chance(.3)); } m.scatter('bench', 2, (a, b) => a >= x && b >= y && a < x + w && b < y + h); }
    rooms(m, { any: ['sofa', 'table', 'crate', 'shelf', 'bed', 'table', 'locker'], lamp: [1.050, .72, .4], thin: 1 }); for (let k = 0; k < 2; k++) m.scatterAt('fire', off);
  };
}

// ---------------------------------------------------------------- Blackpine: a cleared trail between camps
export function pines(m, { tree, rooms }) {
  const { r, tw, tH } = m, P = plan(m, 3, m.small ? 2 : 3, 20, 18, 11, 11), D = new Float32Array(tw * tH).fill(99); m.soft = 1; m.cab = new Uint8Array(tw * tH);
  const near = (x, y, rad) => { for (let j = Math.floor(y - rad - 4); j <= y + rad + 4; j++) for (let i = Math.floor(x - rad - 4); i <= x + rad + 4; i++) if (i > 1 && j > 1 && i < tw - 2 && j < tH - 2) { const k = m.ti(i, j), d = Math.hypot(i - x, j - y) - rad; if (d < D[k]) D[k] = d; } };
  for (const e of P.edges) { const dx = Math.sign(e.b.x - e.a.x), dy = Math.sign(e.b.y - e.a.y), L = Math.max(Math.abs(e.b.x - e.a.x), Math.abs(e.b.y - e.a.y)), ph = r() * 6; for (let k = 0; k <= L; k++) { const b = Math.sin(k * .5 + ph) * .8; near(e.a.x + dx * k + dy * b, e.a.y + dy * k + dx * b, e.main ? 3.200 : 1.900); } }
  const last = P.path[P.path.length - 1]; for (const n of P.nodes) near(n.x, n.y, n === last ? 7.200 : 5.800);
  for (let k = 0; k < D.length; k++) { m.t[k] = D[k] > 1.300 ? 1 : 0; m.g[k] = D[k] < -1 ? 1 : 0; m.wh[k] = 46; }
  for (const n of P.nodes) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 10) m.g[m.ti(n.x + i, n.y + j)] = 3;
  // cabins stand beside a camp, with the door facing it
  let c = 0; for (const n of r.shuffle(P.nodes.slice())) { if (c >= 3) break; for (const d of r.shuffle([0, 1, 2, 3])) { if (n.on[d]) continue; const [dx, dy] = DIR[d], w = dx ? 8 : 9, h = dx ? 8 : 7, x = Math.round(n.x + dx * (6 + w / 2) - w / 2), y = Math.round(n.y + dy * (6 + h / 2) - h / 2); if (x < 2 || y < 2 || x + w > tw - 2 || y + h > tH - 2) continue; let ok = true; for (let j = y; j < y + h && ok; j++) for (let i = x; i < x + w; i++) if (D[m.ti(i, j)] < -1.500) { ok = false; break; } if (!ok || !house(m, x, y, w, h, 2, { sides: [[2, 0, 3, 1][d]], doors: 1 })) continue; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { m.cab[m.ti(i, j)] = 1; m.wh[m.ti(i, j)] = 48; } c++; break; } }
  m.paint = () => { }; m.dress = () => {
    P.nodes.forEach((n) => { const a0 = r() * 6; ['tent', 'fire', 'log', 'flood', 'crate', 'woodpile', 'barrel', 'log', 'gen'].forEach((k, i) => { if (r.chance(.25)) return; for (let q = 0; q < 6; q++) { const a = a0 + i * .7 + q * .15, d = 4.400; if (m.put(k, Math.round((n.x + Math.cos(a) * d) * 2) - 1, Math.round((n.y + Math.sin(a) * d) * 2) - 1, r.int(0, 3), {}, 0)) break; } }); });
    // trees line the trail and never stand on it
    for (let k = 0; k < tw * tH * .5; k++) { const x = r.range(2, tw - 2), y = r.range(2, tH - 2), q = m.ti(x | 0, y | 0); if (D[q] > -.2 && m.g[q] === 0 && m.isF(x | 0, y | 0)) tree(m, x, y, r.chance(.2)); } const side = (x, y) => { const d = D[m.ti(x, y)]; return d > -1.200 && m.g[m.ti(x, y)] === 0; }; m.scatter('rock', 12, side); m.scatter('log', 4, side); m.scatter('woodpile', 3, side); m.scatter('barrel', 4, side); m.scatter('trash', 8);
    // lamps on the trail, so it can be followed in the dark
    for (const e of P.edges) if (e.main) { const x = (e.a.x + e.b.x) / 2, y = (e.a.y + e.b.y) / 2; m.lights.push({ x: x * 40, y: y * 40, z: 62, r: 330, c: [1.050, .8, .5], fl: r.chance(.2) ? 'bad' : 0, bulb: 1 }); }
    rooms(m, { any: ['bed', 'table', 'crate', 'shelf', 'sofa', 'woodpile'], lamp: [1.200, .74, .36], p: 1, thin: 1 });
  };
}

// ---------------------------------------------------------------- Site Seven: halls joined by wide corridors
const KITS = [{ kit: ['desk', 'desk', 'rack', 'shelf'], g: 0, lamp: [.95, 1.1, 1.12] }, { kit: ['tank', 'tank', 'console', 'desk'], g: 0, lamp: [.5, .95, .7] }, { kit: ['crate', 'steel', 'shelf', 'barrel', 'crate'], g: 1, lamp: [1.1, .85, .5] }, { kit: ['gurney', 'gurney', 'shelf', 'desk', 'locker'], g: 0, lamp: [1.050, 1.1, 1.050] }, { kit: ['sofa', 'table', 'locker', 'bed'], g: 2, lamp: [1.1, .8, .5] }, { kit: ['gen', 'steel', 'barrel', 'console'], g: 1, lamp: [1.3, .6, .4] }];
export function lab(m, { rooms, T }) {
  const { r, tw, tH } = m, P = plan(m, 3, 3, 20, 17, 10, 9), last = P.path[P.path.length - 1], order = r.shuffle([0, 1, 2, 3, 5, 0, 1, 2, 3]);
  for (const e of P.edges) { const x = Math.min(e.a.x, e.b.x), y = Math.min(e.a.y, e.b.y), w = e.main ? 2 : 1; e.a.y === e.b.y ? m.rect(x, y - w, P.sx, w * 2 + 1, 0, 3) : m.rect(x - w, y, w * 2 + 1, P.sy, 0, 3); }
  P.nodes.forEach((n, i) => { const K = KITS[order[i]], w = n === last ? 7 : 6, h = n === last ? 6 : 5; m.rect(n.x - w, n.y - h, w * 2 + 1, h * 2 + 1, 0, K.g); m.rect(n.x - 2, n.y - 2, 5, 5, 0, 3); m.rooms.push({ x: n.x - w, y: n.y - h, w: w * 2 + 1, h: h * 2 + 1, g: K.g, kit: K.kit, lamp: K.lamp, hall: 1 }); });
  // the corridor's own floor carries on through the halls: follow it and you are on the right way
  for (const e of P.edges) if (e.main) { const x = Math.min(e.a.x, e.b.x), y = Math.min(e.a.y, e.b.y); e.a.y === e.b.y ? m.rect(x, y - 1, P.sx, 3, 0, 3) : m.rect(x - 1, y, 3, P.sy, 0, 3); }
  // rooms off the corridors
  for (const e of P.edges) { const H = e.a.y === e.b.y, x = Math.min(e.a.x, e.b.x), y = Math.min(e.a.y, e.b.y), o = e.main ? 3 : 2; for (const s of [0, 1]) { if (r.chance(.2)) continue; const w = H ? 7 : 7, h = H ? 7 : 6, a = H ? x + 7 : s ? e.a.x + o : e.a.x - o - w + 1, b = H ? s ? e.a.y + o : e.a.y - o - h + 1 : y + 6; let ok = a > 1 && b > 1 && a + w < tw - 1 && b + h < tH - 1; for (let j = b; j < b + h && ok; j++) for (let i = a; i < a + w; i++) if (m.t[m.ti(i, j)] !== 1) { ok = false; break; } if (!ok) continue; const n0 = m.rooms.length, K = r.pick(KITS); if (house(m, a, b, w, h, K.g, { sides: [H ? s ? 0 : 1 : s ? 2 : 3], doors: 1 })) for (let i = n0; i < m.rooms.length; i++) { m.rooms[i].kit = K.kit; m.rooms[i].lamp = K.lamp; } } }
  const hall = (x, y) => m.g[m.ti(x, y)] === 3;
  m.paint = () => { const R = m.stat; for (let y = 2; y < tH - 2; y++) for (let x = 2; x < tw - 2; x++) { if (!hall(x, y) || !m.isF(x, y)) continue; if ((x * 7 + y * 13) % 61 === 0) { R.style(L_MET, .5).box((x + .5) * T, (y + .5) * T, .3, 32, 32, .6, 0x3a4044, 0); for (let i = 0; i < 5; i++) R.box((x + .5) * T - 12 + i * 6, (y + .5) * T, .8, 3, 28, .3, 0x101213, 0); m.vents.push([(x + .5) * T, (y + .5) * T]); } if (!m.isF(x - 1, y) && m.isF(x + 1, y) && y % 2) R.style(L_FLAT, .1).box(x * T + 5, (y + .5) * T, .2, 4, 26, .3, 0xb8952c, 0); if (!m.isF(x, y - 1) && m.isF(x, y + 1) && x % 2) R.style(L_FLAT, .1).box((x + .5) * T, y * T + 5, .2, 26, 4, .3, 0xb8952c, 0); }
    // a painted line from the lift to the last hall
    R.style(L_FLAT, .1); for (const [x, y] of roadTiles(P)) if ((x + y) % 2) R.box((x + .5) * T, (y + .5) * T, .25, 13, 13, .3, 0xb8952c, 0); };
  m.dress = () => { rooms(m, { any: ['desk', 'crate', 'shelf'], lamp: [.95, 1.1, 1.12], p: 1, thin: 1 }); for (const e of P.edges) { m.lights.push({ x: ((e.a.x + e.b.x) / 2 + .5) * T, y: ((e.a.y + e.b.y) / 2 + .5) * T, z: 52, r: e.main ? 350 : 260, c: e.main ? [.95, 1.1, 1.1] : [1.3, .3, .2], fl: e.main ? r.chance(.2) ? 'bad' : 0 : 'pulse', bulb: 1 }); }
    const edge = (x, y) => hall(x, y) && (!m.isF(x - 1, y) || !m.isF(x + 1, y) || !m.isF(x, y - 1) || !m.isF(x, y + 1)); m.scatter('gurney', 4, edge); m.scatter('crate', 5, edge); m.scatter('barrel', 5, edge); m.scatter('trash', 10, hall); };
}
