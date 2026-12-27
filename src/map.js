// Map generation, collision, line of sight, light occlusion and the flow fields the horde follows.
import { rng, clamp, TAU, dist2 } from './util.js';
import { Mesh, M4, shade } from './mesh.js';
import { PROPS, pine, own, L_WALL, L_TOP, L_MET, L_WALL2, L_FLAT } from './props.js';
import { RAYS } from './gl.js';
import { PLACES } from './places.js';
import { docks } from './docks.js';
import { MERCYL } from './mercy.js';
import { ground } from './ground.js';
import { streets, pines, lab, house, roadTiles } from './zones.js';

export const T = 40, C = 20;
export const MOVE = 1, WALL = 2, SHOT = 4, LOW = 8;
const RAD = 13; // body radius used for paths
const N8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

// materials: [ground a, b, c, d, wall, wall top, metal, wood, second wall]
export const THEMES = {
  streets: { name: 'Ashgrove', mats: [0, 1, 7, 3, 8, 11, 13, 16, 9], H: 56, wallCol: 0x9a8f86, topCol: 0xb8b8bd, amb: [.34, .33, .31], moon: [.29, .29, .29], fogC: [.5, .5, .48], fog: [.12, .006, .003, 0], wet: [.9, 1, 3.1, 8.4], grade: [1.030, 1, .93], exp: 1.36, rain: 1, goo: [.5, .8, .15] },
  pines: { name: 'Blackpine', mats: [4, 2, 7, 15, 12, 4, 13, 16, 16], H: 48, wallCol: 0x9a9aa0, topCol: 0x8c9099, amb: [.24, .28, .36], moon: [.22, .26, .35], fogC: [.6, .68, .8], fog: [.24, .010, .004, 0], wet: [0, 0, 0, 0], grade: [.88, .97, 1.13], exp: 1.2, snow: 1, goo: [.5, .8, .15] },
  lab: { name: 'Site Seven', mats: [5, 6, 17, 1, 14, 11, 13, 16, 9], H: 50, wallCol: 0x8d9896, topCol: 0x7d8488, amb: [.32, .37, .39], moon: [.12, .14, .145], fogC: [.35, .46, .42], fog: [.12, .004, .002, 0], wet: [.35, 0, 1.7, 2.2], grade: [.94, 1.03, .98], exp: 1.18, dust: 1, goo: [.35, .95, .25] },
  docks: { name: 'Saltmouth', mats: [1, 6, 7, 2, 10, 11, 13, 16, 9], H: 54, wallCol: 0x5a686c, topCol: 0x868c90, amb: [.39, .41, .41], moon: [.33, .36, .38], fogC: [.42, .54, .6], fog: [.18, .007, .004, 0], wet: [1, 1, 3.1, 8.4], grade: [.97, 1, 1.010], exp: 1.36, rain: .6, sea: 1, goo: [.45, .85, .3] },
  camp: MERCYL,
};

export class GameMap {
  constructor(theme, seed, tw, th, look) {
    this.theme = theme; this.seed = seed; this.th = look || THEMES[theme]; this.tw = tw; this.tH = th; this.w = tw * T; this.h = th * T; this.cw = tw * 2; this.ch = th * 2; this.nC = this.cw * this.ch;
    this.t = new Uint8Array(tw * th).fill(1); // 0 floor, 1 wall, 2 weak wall, 5 water
    this.g = new Uint8Array(tw * th); this.res = new Uint8Array(tw * th); this.wh = new Uint8Array(tw * th).fill(this.th.H);
    this.f = new Uint8Array(this.nC); this.own = new Int16Array(this.nC).fill(-1); this.things = []; this.lights = []; this.fires = []; this.rooms = []; this.lamps = []; this.lows = [];
    this.stat = new Mesh(); this.tall = new Mesh(); this.under = new Mesh(); this.r = rng(seed); this.version = 0;
  }
  ti(x, y) { return y * this.tw + x; }
  isF(x, y) { return x >= 0 && y >= 0 && x < this.tw && y < this.tH && this.t[y * this.tw + x] === 0; }
  rect(x, y, w, h, t, g) { for (let j = Math.max(0, y); j < Math.min(this.tH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.tw, x + w); i++) { this.t[j * this.tw + i] = t; if (g !== undefined) this.g[j * this.tw + i] = g; } }
  reserve(x, y, r) { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < this.tw && j < this.tH) this.res[j * this.tw + i] = 1; }

  // ---- scenery placement. x,y in cells (top-left of the footprint); rot 0..3
  canPut(cx, cy, w, h, pad = 0) { for (let j = cy - pad; j < cy + h + pad; j++) for (let i = cx - pad; i < cx + w + pad; i++) { if (i < 1 || j < 1 || i >= this.cw - 1 || j >= this.ch - 1) return false; if (this.f[j * this.cw + i]) return false; const t = (j >> 1) * this.tw + (i >> 1); if (this.t[t] || this.res[t]) return false; } return true; }
  // Paint, planks and litter that people walk over: moved out of the wall mesh so it can be drawn beneath them
  floorMesh() {
    const v = this.stat.v, U = this.under; let o = 0; for (let i = 0; i < v.length; i += 27) { const z = Math.max(v[i + 2], v[i + 11], v[i + 20]), low = z < 3.5 || (z < 9 && !(this.f[this.cell((v[i] + v[i + 9] + v[i + 18]) / 3, (v[i + 1] + v[i + 10] + v[i + 19]) / 3)] & MOVE)); if (low) { const w = U.room(27); for (let q = 0; q < 27; q++) w[U.n++] = v[i + q]; } else { for (let q = 0; q < 27; q++) v[o + q] = v[i + q]; o += 27; } } this.stat.n = o;
  }
  put(kind, cx, cy, rot = 0, o = {}, pad = 0) {
    const P = PROPS[kind], w = rot & 1 ? P.h : P.w, h = rot & 1 ? P.w : P.h; if (!o.force && !this.canPut(cx, cy, w, h, pad)) return null;
    const x = (cx + w / 2) * C, y = (cy + h / 2) * C, a = rot * Math.PI / 2 + (o.jit ? (this.r() - .5) * o.jit : 0), id = this.things.length;
    if (!P.dec) for (let j = cy; j < cy + h; j++) for (let i = cx; i < cx + w; i++) { this.f[j * this.cw + i] = MOVE | (P.wall ? WALL | SHOT : P.hi ? WALL | SHOT : P.soft ? 0 : SHOT | LOW); if (P.hp) this.own[j * this.cw + i] = id; }
    const th = { id, kind, x, y, a, cx, cy, w, h, hp: P.hp || 0, max: P.hp || 0, dead: false, boom: P.boom, r: Math.max(w, h) * C / 2 };
    if (P.dyn) { th.o = o; this.things.push(th); } else { const M = P.dec ? this.under : this.stat; M.push(M4.t(x, y, 0), M4.rz(a)); P.f(M, own(this.r, kind, o, x, y), this.th.snow ? o : { ...o, bare: 1 }); M.pop().pop(); }
    if (P.lo) this.lows.push({ x, y, hw: w * C / 2 - 3, hh: h * C / 2 - 3, id: P.dyn ? id : -1 });
    if (P.fire) { this.fires.push({ x, y, s: 1 }); this.lights.push({ x, y, z: 26, r: 330, c: [1.5, .72, .25], fl: 'fire' }); }
    if (P.glow) this.lights.push({ x, y, z: 30, r: 150, c: [.22, .85, .38], fl: 'soft', id, ns: 1 });
    if (kind === 'lamp') { const lx = x + Math.cos(a) * 36, ly = y + Math.sin(a) * 36, bad = this.r() < .28; this.lights.push({ x: lx, y: ly, z: 74, r: 370, c: o.c || [1.25, .86, .46], fl: bad ? 'bad' : 0, bulb: 1 }); }
    if (kind === 'flood') this.lights.push({ x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8, z: 66, r: 520, c: [1.5, 1.5, 1.35], dir: a, cone: .95, bulb: 1 });
    return th;
  }
  scatter(kind, n, test, o = {}, pad = 0) { let ok = 0; for (let k = 0; k < n * 14 && ok < n; k++) { const cx = this.r.int(2, this.cw - 8), cy = this.r.int(2, this.ch - 8); if (test && !test(cx >> 1, cy >> 1)) continue; if (this.put(kind, cx, cy, this.r.int(0, 3), typeof o === 'function' ? o() : o, pad)) ok++; } return ok; }

  // ---- turn tiles into collision cells and geometry
  finishTiles() {
    const { tw, tH, t, f, cw } = this;
    for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) { const k = t[y * tw + x]; if (k === 1 || k === 5) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) f[(y * 2 + b) * cw + x * 2 + a] = k === 5 ? MOVE : MOVE | WALL | SHOT; }
  }
  // Anywhere you cannot walk goes black a step past the wall, so the way through is the only thing lit
  far(x, y) { const { tw, tH, t } = this; let d = 9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= tw || j >= tH || t[j * tw + i] === 1) continue; d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); } return d; }
  wallMesh() {
    const { tw, tH, t, wh } = this, m = this.stat, th = this.th, solid = (x, y) => x < 0 || y < 0 || x >= tw || y >= tH || t[y * tw + x] === 1, W = th.wallCol, r = rng(this.seed + 5), rocky = th.rocky ?? this.theme === 'pines';
    for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) {
      if (t[y * tw + x] !== 1 || (this.skip && this.skip[y * tw + x])) continue; const k = y * tw + x, h = wh[k], x0 = x * T, y0 = y * T, x1 = x0 + T, y1 = y0 + T, cab = this.cab && this.cab[k];
      let near = false; for (let b = -3; b <= 3 && !near; b++) for (let a = -3; a <= 3; a++) if (!solid(x + a, y + b)) { near = true; break; } 
      const dk = cab ? 1 : (rocky ? [1, .13, .04] : [1, .3, .1])[this.far(x, y)] * (this.theme === 'camp' && this.tc && this.tc[k] && this.far(x, y) < 2 ? 2.4 : 1) || .02, top = shade(this.tc && this.tc[k] || th.topCol, dk); const side = cab ? 7 : this.wm && this.wm[k] || L_WALL, sc = this.wc && this.wc[k] || (cab ? 0x8a6a48 : W); m.style(side, .3);
      for (const [dx, dy, a, b] of [[1, 0, [x1, y0], [x1, y1]], [-1, 0, [x0, y1], [x0, y0]], [0, 1, [x1, y1], [x0, y1]], [0, -1, [x0, y0], [x1, y0]]]) { const nx = x + dx, ny = y + dy; let nh = 0; if (solid(nx, ny)) { if (nx < 0 || ny < 0 || nx >= tw || ny >= tH) continue; nh = wh[ny * tw + nx]; if (nh >= h) continue; } m.quad([a[0], a[1], nh], [b[0], b[1], nh], [b[0], b[1], h], [a[0], a[1], h], sc, [dx, dy, 0]); }
      if (rocky && !cab) { m.style(L_TOP, .3); const q = (i, j) => { let e = false; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (!solid(a, b) || (this.cab && this.cab[b * tw + a])) e = true; const n = rng(i * 7919 + j * 104729 + this.seed)(); return [i * T + (e ? 0 : (n - .5) * 10), j * T, e ? h : 48 + n * 18]; }; const A = q(x, y), B = q(x + 1, y), Cc = q(x + 1, y + 1), D = q(x, y + 1); m.tri(A, B, Cc, top); m.tri(A, Cc, D, top); }
      else { m.style(cab ? 7 : L_TOP, .12); m.quad([x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h], cab ? 0x5c4a36 : top, [0, 0, 1]); const cp = cab ? 0x7a5c3c : this.theme === 'camp' ? 0x837e5c : this.theme === 'lab' ? 0x6d7a78 : 0x6b6660; m.style(L_FLAT, .15); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!solid(x + dx, y + dy)) m.box(x0 + 20 + dx * 17, y0 + 20 + dy * 17, h + 1.4, dx ? 6 : 40, dy ? 6 : 40, 3.4, shade(cp, .9 + r() * .16), .7); }
      if (this.theme === 'streets' && near && r() < 0 && solid(x + 1, y) && solid(x, y + 1) && solid(x - 1, y) && solid(x, y - 1)) { m.style(L_MET, .4).box(x0 + 20, y0 + 20, h + 8, 30, 26, 16, 0x8d9195, 1.4); m.cyl([x0 + 20, y0 + 20, h + 16], [x0 + 20, y0 + 20, h + 17], 9, 9, 0x2b2f33, 14); }
    }
  }
  groundMaps() {
    const S = 4, w = this.tw * S, h = this.tH * S, a = new Uint8Array(w * h * 4), r = rng(this.seed + 9); this.splatW = w; this.splatH = h;
    const jit = new Float32Array(w * h); for (let i = 0; i < jit.length; i++) jit[i] = r();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const soft = this.soft; let tx = x / S, ty = y / S; if (soft) { tx += (jit[(y >> 1) * w + (x >> 1)] - .5) * 1.3; ty += (jit[(y >> 1) * w + (x >> 1) + 1] - .5) * 1.3; } const g = this.g[clamp(Math.floor(ty), 0, this.tH - 1) * this.tw + clamp(Math.floor(tx), 0, this.tw - 1)]; a[(y * w + x) * 4 + g] = 255; }
    if (this.soft) { const b = a.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) for (let c = 0; c < 4; c++) { const i = (y * w + x) * 4 + c; b[i] = (a[i] * 4 + a[i - 4] * 2 + a[i + 4] * 2 + a[i - w * 4] * 2 + a[i + w * 4] * 2 + a[i - w * 4 - 4] + a[i - w * 4 + 4] + a[i + w * 4 - 4] + a[i + w * 4 + 4]) / 16; } a.set(b); }
    this.splat = a; this.makeAO();
  }
  makeAO() {
    const w = this.cw * 2, h = this.ch * 2, a = new Float32Array(w * h), b = new Float32Array(w * h); this.aoW = w; this.aoH = h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = this.f[(y >> 1) * this.cw + (x >> 1)]; a[y * w + x] = f & WALL ? 1 : f & LOW ? .8 : f & SHOT || (f & MOVE && this.t[(y >> 2) * this.tw + (x >> 2)] !== 5) ? .5 : 0; }
    for (let p = 0; p < 2; p++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += a[y * w + clamp(x + k, 0, w - 1)]; b[y * w + x] = s / 5; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += b[clamp(y + k, 0, h - 1) * w + x]; a[y * w + x] = s / 5; } }
    this.ao = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) this.ao[i] = 255 * clamp(1 - a[i] * 1.25, 0, 1);
  }
  // Straight wall edges, joined up, used to cast shadows.
  buildSegs() {
    const { cw, ch, f } = this, s = this.segs = [], W = (x, y) => x >= 0 && y >= 0 && x < cw && y < ch && (f[y * cw + x] & WALL) !== 0;
    for (let y = 0; y <= ch; y++) for (const d of [0, 1]) { let st = -1; for (let x = 0; x <= cw; x++) { const e = x < cw && (d ? W(x, y - 1) && !W(x, y) : !W(x, y - 1) && W(x, y)); if (e && st < 0) st = x; if (!e && st >= 0) { s.push([st * C, y * C, x * C, y * C, 0, d ? 1 : -1]); st = -1; } } }
    for (let x = 0; x <= cw; x++) for (const d of [0, 1]) { let st = -1; for (let y = 0; y <= ch; y++) { const e = y < ch && (d ? W(x - 1, y) && !W(x, y) : !W(x - 1, y) && W(x, y)); if (e && st < 0) st = y; if (!e && st >= 0) { s.push([x * C, st * C, x * C, y * C, d ? 1 : -1, 0]); st = -1; } } }
    this.version++;
  }
  // Fill one row of the shadow map: nearest wall and nearest low object for each ray.
  polar(out, off, x, y, r, a0, span, chars) {
    const k = RAYS / span; for (let i = 0; i < RAYS; i++) { out[off + i * 2] = 1e5; out[off + i * 2 + 1] = 1e5; }
    const seg = (ax, ay, bx, by, ch) => {
      let t0 = Math.atan2(ay - y, ax - x) - a0, t1 = Math.atan2(by - y, bx - x) - a0; let d = t1 - t0; d -= TAU * Math.round(d / TAU); if (d < 0) { t0 = t1; d = -d; } t0 -= TAU * Math.floor(t0 / TAU); const ex = bx - ax, ey = by - ay, cr = (ax - x) * ey - (ay - y) * ex;
      for (let w = 0; w < 2; w++) { const s0 = t0 - w * TAU; if (s0 > span || s0 + d < 0) continue; let i0 = Math.max(0, Math.floor(s0 * k - .5)), i1 = Math.min(RAYS - 1, Math.ceil((s0 + d) * k - .5)); for (let i = i0; i <= i1; i++) { const a = a0 + (i + .5) / k, dn = Math.cos(a) * ey - Math.sin(a) * ex; if (Math.abs(dn) < 1e-6) continue; const q = cr / dn; if (q > 0 && q < out[off + i * 2 + ch]) out[off + i * 2 + ch] = q; } }
    };
    for (const s of this.segs) { if (s[4] ? (x - s[0]) * s[4] <= 0 || Math.abs(x - s[0]) > r || Math.min(s[1], s[3]) > y + r || Math.max(s[1], s[3]) < y - r : (y - s[1]) * s[5] <= 0 || Math.abs(y - s[1]) > r || Math.min(s[0], s[2]) > x + r || Math.max(s[0], s[2]) < x - r) continue; seg(s[0], s[1], s[2], s[3], 0); }
    for (const b of this.lows) { if (b.dead || Math.abs(b.x - x) > r + 60 || Math.abs(b.y - y) > r + 60) continue; const l = b.x - b.hw, q = b.x + b.hw, t = b.y - b.hh, u = b.y + b.hh; if (x > l && x < q && y > t && y < u) continue; if (x < l) seg(l, t, l, u, 1); if (x > q) seg(q, t, q, u, 1); if (y < t) seg(l, t, q, t, 1); if (y > u) seg(l, u, q, u, 1); }
    if (chars) for (const c of chars) { const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d > r || d < c.r + 4) continue; const w = Math.asin(Math.min(1, c.r * .8 / d)); let t = Math.atan2(dy, dx) - w - a0; t -= TAU * Math.floor(t / TAU); for (let q = 0; q < 2; q++) { const s0 = t - q * TAU; if (s0 > span || s0 + 2 * w < 0) continue; const i0 = Math.max(0, Math.floor(s0 * k)), i1 = Math.min(RAYS - 1, Math.floor((s0 + 2 * w) * k)); for (let i = i0; i <= i1; i++) if (d < out[off + i * 2 + 1]) out[off + i * 2 + 1] = d; } }
  }

  // ---- queries
  cell(x, y) { const i = Math.floor(x / C), j = Math.floor(y / C); return i < 0 || j < 0 || i >= this.cw || j >= this.ch ? -1 : j * this.cw + i; }
  flag(x, y) { const c = this.cell(x, y); return c < 0 ? 7 : this.f[c]; }
  // Walk the grid; returns distance to the first cell with any of the mask bits, and which cell.
  ray(x, y, dx, dy, max, mask) {
    let i = Math.floor(x / C), j = Math.floor(y / C); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = Math.abs(1 / (dx || 1e-9)), iy = Math.abs(1 / (dy || 1e-9)); let tx = (dx > 0 ? (i + 1) * C - x : x - i * C) * ix, ty = (dy > 0 ? (j + 1) * C - y : y - j * C) * iy, d = 0;
    for (let n = 0; n < 200; n++) { if (i < 0 || j < 0 || i >= this.cw || j >= this.ch) { this.hitCell = -1; return Math.min(d, max); } const c = j * this.cw + i; if (this.f[c] & mask && n) { this.hitCell = c; return Math.min(d, max); } if (tx < ty) { d = tx; tx += C * ix; i += sx; this.nx = -sx; this.ny = 0; } else { d = ty; ty += C * iy; j += sy; this.nx = 0; this.ny = -sy; } if (d >= max) { this.hitCell = -2; return max; } }
    this.hitCell = -2; return max;
  }
  los(ax, ay, bx, by, mask = WALL) { const d = Math.hypot(bx - ax, by - ay); if (d < 1) return true; this.ray(ax, ay, (bx - ax) / d, (by - ay) / d, d, mask); return this.hitCell === -2; }
  // Keep a circle out of solid cells. Returns the destructible id it leaned on, or -1.
  collide(e, r) {
    let touch = -1; e.hit = false; for (let pass = 0; pass < 2; pass++) { const x0 = Math.floor((e.x - r) / C), x1 = Math.floor((e.x + r) / C), y0 = Math.floor((e.y - r) / C), y1 = Math.floor((e.y + r) / C); let bd = 1e9, bx = 0, by = 0, bc = -1;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const out = i < 0 || j < 0 || i >= this.cw || j >= this.ch, c = j * this.cw + i; if (!out && !(this.f[c] & MOVE)) continue; const px = clamp(e.x, i * C, i * C + C), py = clamp(e.y, j * C, j * C + C), dx = e.x - px, dy = e.y - py, d = dx * dx + dy * dy; if (d < r * r && d < bd) { bd = d; bx = dx; by = dy; bc = out ? -1 : c; if (d < 1e-6) { bx = e.x - (i + .5) * C; by = e.y - (j + .5) * C; bd = -1; } } }
      if (bd > 1e8) break; e.hit = true; if (bc >= 0 && this.own[bc] >= 0) touch = this.own[bc]; const l = Math.hypot(bx, by) || 1, push = bd < 0 ? r : r - Math.sqrt(bd); e.x += bx / l * push; e.y += by / l * push; } return touch;
  }
  free(x, y, r = 14) { for (let j = Math.floor((y - r) / C); j <= Math.floor((y + r) / C); j++) for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) if (i < 0 || j < 0 || i >= this.cw || j >= this.ch || this.f[j * this.cw + i] & MOVE) return false; return true; }
  nearFree(x, y, r = 14) { if (this.free(x, y, r)) return [x, y]; for (let k = 1; k < 12; k++) for (let a = 0; a < 12; a++) { const px = x + Math.cos(a * .5236) * k * 14, py = y + Math.sin(a * .5236) * k * 14; if (this.free(px, py, r)) return [px, py]; } return [x, y]; }

  // ---- where a body fits. For every cell: a standing spot, and which of the 8 neighbours can be walked to from there.
  // nav treats breakable things as solid; navB pretends they are gone.
  fit(px, py, B) {
    const { cw, ch, f, own } = this; let x = px, y = py; for (let it = 0; it < 5; it++) { let bd = RAD * RAD - .5, bx = 0, by = 0, ov = false; const ci = Math.floor(x / C), cj = Math.floor(y / C); for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { if (i >= 0 && j >= 0 && i < cw && j < ch) { const c = j * cw + i; if (!(f[c] & MOVE) || (B && own[c] >= 0)) continue; } const dx = x - clamp(x, i * C, i * C + C), dy = y - clamp(y, j * C, j * C + C), d = dx * dx + dy * dy; if (d < bd) { bd = d; bx = dx; by = dy; ov = true; } } if (!ov) { this.fx = x; this.fy = y; return Math.abs(x - px) < 8 && Math.abs(y - py) < 8; } const l = Math.sqrt(bd); if (l < .01) return false; x += bx / l * (RAD - l); y += by / l * (RAD - l); } return false;
  }
  buildNav(x0 = 0, y0 = 0, x1 = this.cw - 1, y1 = this.ch - 1) {
    const { cw, ch, f, own, nC } = this; if (!this.nav) { this.nav = [new Uint8Array(nC), new Uint8Array(nC)]; this.nx0 = [new Float32Array(nC), new Float32Array(nC)]; this.ny0 = [new Float32Array(nC), new Float32Array(nC)]; this.ok = [new Uint8Array(nC), new Uint8Array(nC)]; } x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(cw - 1, x1); y1 = Math.min(ch - 1, y1);
    for (let B = 0; B < 2; B++) { const N = this.nav[B], X = this.nx0[B], Y = this.ny0[B], K = this.ok[B]; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const c = j * cw + i, px = (i + .5) * C, py = (j + .5) * C; N[c] = 0; X[c] = px; Y[c] = py; K[c] = 0; if (f[c] & MOVE && !(B && own[c] >= 0)) continue; if (this.fit(px, py, B)) { X[c] = this.fx; Y[c] = this.fy; K[c] = 1; } }
      for (let j = Math.max(0, y0 - 1); j <= Math.min(ch - 1, y1 + 1); j++) for (let i = Math.max(0, x0 - 1); i <= Math.min(cw - 1, x1 + 1); i++) { const c = j * cw + i; let m = 0; for (let n = 0; n < 8; n++) { const a = i + N8[n][0], b = j + N8[n][1]; if (a < 0 || b < 0 || a >= cw || b >= ch) continue; const q = b * cw + a; if (!K[q]) continue; if (!K[c]) { m |= 1 << n; continue; } const dx = X[q] - X[c], dy = Y[q] - Y[c]; if (this.fit(X[c] + dx * .33, Y[c] + dy * .33, B) && this.fit(X[c] + dx * .67, Y[c] + dy * .67, B)) m |= 1 << n; } N[c] = m; } }
  }
  // ---- flow fields (Dial's bucket queue). seeds: [x,y,cost]; extra: per-cell added cost; brk: cost of breaking through
  field(out, seeds, extra, brk = 60, max = 60000) {
    const { cw, own } = this, N = this.nav[brk ? 1 : 0]; out.fill(65535); out.B = brk ? 1 : 0; const B = this._b || (this._b = Array.from({ length: 256 }, () => [])); for (const b of B) b.length = 0; let left = 0;
    for (const [x, y, c] of seeds) { const k = this.cell(x, y); if (k < 0) continue; if (c < out[k]) { out[k] = c; B[c & 255].push(k); left++; } }
    for (let d = 0; left > 0 && d < max; d++) { const b = B[d & 255]; for (let q = 0; q < b.length; q++) { const k = b[q]; left--; if (out[k] !== d) continue; const nb = N[k];
      for (let n = 0; n < 8; n++) { if (!(nb & 1 << n)) continue; const m = k + N8[n][0] + N8[n][1] * cw; let c = d + N8[n][2]; if (brk && own[m] >= 0) c += brk; if (extra) c += extra[m]; if (c < out[m] && c - d < 256) { out[m] = c; B[c & 255].push(m); left++; } } } b.length = 0; }
    return out;
  }
  // Steer downhill on a field. Writes a unit vector to this.vx, this.vy; false when there is no path.
  steer(F, x, y) {
    const { cw, ch } = this, B = F.B ? 1 : 0, i = Math.floor(x / C), j = Math.floor(y / C); this.next = -1; if (i < 0 || j < 0 || i >= cw || j >= ch) return false; const k = j * cw + i, N = this.nav[B][k]; let best = F[k] === 65535 ? 65536 : F[k], bi = -1;
    for (let n = 0; n < 8; n++) if (N & 1 << n) { const m = k + N8[n][0] + N8[n][1] * cw; if (F[m] < best) { best = F[m]; bi = m; } }
    // Squeezed against a wall, off every path: head for the best cell close by.
    if (bi < 0 && F[k] === 65535) for (let b = Math.max(0, j - 2); b <= Math.min(ch - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(cw - 1, i + 2); a++) { const m = b * cw + a; if (F[m] < best && this.ok[B][m] && this.los(x, y, (a + .5) * C, (b + .5) * C, MOVE | WALL)) { best = F[m]; bi = m; } }
    if (bi < 0) { this.vx = this.vy = 0; return F[k] !== 65535; } this.next = bi; const tx = this.nx0[B][bi] - x, ty = this.ny0[B][bi] - y, l = Math.hypot(tx, ty) || 1; this.vx = tx / l; this.vy = ty / l; return true;
  }
  // Remove a broken thing from the world.
  smash(th) { th.dead = true; for (let j = th.cy; j < th.cy + th.h; j++) for (let i = th.cx; i < th.cx + th.w; i++) { const c = j * this.cw + i; if (this.own[c] === th.id) { this.own[c] = -1; this.f[c] = 0; } } for (const l of this.lows) if (l.id === th.id) l.dead = true; for (const l of this.lights) if (l.id === th.id) l.off = true; if (PROPS[th.kind].wall || PROPS[th.kind].hi) this.buildSegs(); else this.version++; if (this.nav) this.buildNav(th.cx - 2, th.cy - 2, th.cx + th.w + 1, th.cy + th.h + 1); }
}

// ================================================================ layouts
function tree(m, tx, ty, dead) { const cx = Math.floor(tx * 2), cy = Math.floor(ty * 2); if (!m.canPut(cx, cy, 1, 1, 1)) return; m.f[cy * m.cw + cx] = MOVE | SHOT | LOW; const x = (cx + .5) * C, y = (cy + .5) * C; m.lows.push({ x, y, hw: 7, hh: 7, id: -1 }); pine(m.stat, m.tall, x, y, m.r, dead, !m.th.snow); }
function rooms(m, o) {
  const r = m.r; for (const R of m.rooms) { const n = Math.floor(R.hall ? (R.w + R.h) / 4 : R.w * R.h / (o.thin ? 15 : 11)) + 1, kit = R.kit || o.any; for (let k = 0; k < n; k++) { const kind = r.pick(kit); for (let q = 0; q < 8; q++) { const edge = r.int(0, 3), P = PROPS[kind], rot = edge < 2 ? (edge ? 2 : 0) : edge === 2 ? 3 : 1, w = rot & 1 ? P.h : P.w, h = rot & 1 ? P.w : P.h, x0 = R.x * 2, y0 = R.y * 2, x1 = x0 + R.w * 2 - w, y1 = y0 + R.h * 2 - h; const cx = edge === 2 ? x0 : edge === 3 ? x1 : r.int(x0, Math.max(x0, x1)), cy = edge === 0 ? y0 : edge === 1 ? y1 : r.int(y0, Math.max(y0, y1)); if (!m.keepDoor(cx, cy, w, h)) continue; if (m.put(kind, cx, cy, rot)) break; } }
    if (r.chance(o.p || .75)) { const c = R.lamp || o.lamp; m.lights.push({ x: (R.x + R.w / 2) * T, y: (R.y + R.h / 2) * T, z: 58, r: Math.min(430, 130 + Math.max(R.w, R.h) * 26), c, fl: r.chance(.3) ? 'bad' : 0, bulb: 1 }); } }
}
// A tree nobody can reach, standing in the solid ground beside the way
const back = (m, x, y, dead) => pine(m.stat, m.tall, x * T, y * T, m.r, dead, !m.th.snow);
const KIT = { house, rooms, tree, pine: back, T, C }, GEN = { streets: (m) => streets(m, KIT), pines: (m) => pines(m, KIT), lab: (m) => lab(m, KIT), docks: (m) => docks(m, KIT), camp: (m) => PLACES.gate.make(m, KIT) };
const SIZE = { streets: [66, 60], pines: [62, 58], lab: [60, 52], docks: [60, 60], camp: [72, 50] }, SMALL = { streets: [66, 43], pines: [62, 40] };

// Build a whole map. need: how many objective sites; wide: the route must fit the rover; small: a shorter one, for the first missions.
// Places no road leads to become solid, so nothing on the map looks open but is not
function fill(m) {
  const { tw, tH, t } = m, P = m.plan && m.plan.path[0]; if (!P) return; const seen = new Uint8Array(tw * tH), q = [P.y * tw + P.x]; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(); for (const n of [k - 1, k + 1, k - tw, k + tw]) if (n >= 0 && n < t.length && !seen[n] && t[n] !== 1 && t[n] !== 5) { seen[n] = 1; q.push(n); } }
  for (let k = 0; k < t.length; k++) if (!seen[k] && t[k] !== 5) t[k] = 1; m.rooms = m.rooms.filter((R) => { for (let y = R.y; y < R.y + R.h; y++) for (let x = R.x; x < R.x + R.w; x++) if (seen[y * tw + x]) return true; return false; });
}
// Gaps between trees or crates that are too tight to stand in are closed off, so nobody gets wedged in one
function pockets(m, F) {
  const B = new Uint16Array(m.nC), key = [m.exit, ...m.sites].map((p) => m.cell(...p)), go = () => { m.buildNav(); m.field(F, [[...m.start, 0]], null, 0); };
  for (let k = 0; k < 4; k++) { m.field(B, [[...m.start, 0]], null, 1); const shut = []; for (let c = 0; c < m.nC; c++) if (B[c] === 65535 && !(m.f[c] & MOVE)) { m.f[c] = MOVE; shut.push(c); } if (!shut.length) return; go(); if (key.some((c) => F[c] === 65535)) { for (const c of shut) m.f[c] = 0; return go(); } }
}
export const lookOf = (theme, place) => PLACES[place] ? { ...THEMES[theme], ...PLACES[place].th } : THEMES[theme];
export function makeMap(theme, seed, need = 5, wide = false, small = false, place = '') {
  const PL = PLACES[place];
  for (let tryN = 0; tryN < 12; tryN++) {
    const S = PL ? [PL.w, PL.h] : small && SMALL[theme] || SIZE[theme], m = new GameMap(theme, seed + tryN * 977, ...S, lookOf(theme, place)); m.small = small && !!SMALL[theme]; m.short = wide; m.vents = []; m.amb = PL && PL.amb; m.isB = (x, y) => m.g[m.ti(x, y)] === 2;
    m.keepDoor = (cx, cy, w, h) => { for (let j = (cy >> 1) - 1; j <= (cy + h - 1 >> 1) + 1; j++) for (let i = (cx >> 1) - 1; i <= (cx + w - 1 >> 1) + 1; i++) { if (!m.isF(i, j)) continue; const a = !m.isF(i - 1, j) && !m.isF(i + 1, j), b = !m.isF(i, j - 1) && !m.isF(i, j + 1), a2 = (!m.isF(i - 1, j) && !m.isF(i + 2, j)) || (!m.isF(i - 2, j) && !m.isF(i + 1, j)), b2 = (!m.isF(i, j - 1) && !m.isF(i, j + 2)) || (!m.isF(i, j - 2) && !m.isF(i, j + 1)); if (a || b || (a2 && !(m.isF(i, j - 2) && m.isF(i, j + 2) && m.isF(i - 1, j - 1))) || (b2 && !(m.isF(i - 2, j) && m.isF(i + 2, j) && m.isF(i - 1, j - 1)))) return false; } return true; };
    m.scatterAt = (k, test) => { for (let q = 0; q < 40; q++) { const cx = m.r.int(4, m.cw - 8), cy = m.r.int(4, m.ch - 8); if (test(cx >> 1, cy >> 1) && m.put(k, cx, cy, 0, {}, 1)) return true; } return false; };
    PL ? PL.make(m, KIT) : GEN[theme](m); fill(m);
    // pick the start and the objective sites on open tiles
    const { tw, tH } = m, open = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!m.isF(x + i, y + j)) return false; return true; };
    const bfs = (sx, sy, test) => { const d = new Int32Array(tw * tH).fill(-1), p = new Int32Array(tw * tH).fill(-1), q = [m.ti(sx, sy)]; d[q[0]] = 0; for (let h = 0; h < q.length; h++) { const k = q[h], x = k % tw, y = (k / tw) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = m.ti(x + a, y + b); if (x + a < 0 || y + b < 0 || x + a >= tw || y + b >= tH || d[n] >= 0 || !test(x + a, y + b)) continue; d[n] = d[k] + 1; p[n] = k; q.push(n); } } return { d, p }; };
    const outs = []; for (let y = 3; y < tH - 3; y++) for (let x = 3; x < tw - 3; x++) if (open(x, y) && m.g[m.ti(x, y)] !== 2) outs.push([x, y]); if (outs.length < 200) continue;
    let st = null, D = null; const P = m.plan; if (P) { st = [P.path[0].x, P.path[0].y]; D = bfs(...st, (x, y) => open(x, y)); } else for (let k = 0; k < 40; k++) { const c = m.r.pick(outs), e = Math.min(c[0], c[1], tw - c[0], tH - c[1]); if (e > 12) continue; const b = bfs(...c, (x, y) => open(x, y)); let n = 0; for (const [x, y] of outs) if (b.d[m.ti(x, y)] >= 0) n++; if (n > outs.length * .5) { st = c; D = b; break; } } if (!st) continue;
    const reach = outs.filter(([x, y]) => D.d[m.ti(x, y)] >= 0).sort((a, b) => D.d[m.ti(...b)] - D.d[m.ti(...a)]); if (reach.length < 120) continue;
    const end = P && P.path[P.path.length - 1], exit = P ? [end.x, end.y] : reach[m.r.int(0, Math.min(25, reach.length - 1))], sites = P ? (P.stops || P.path.slice(1, -1).concat(P.nodes.filter((n) => n.side))).slice(0, need).map((n) => [n.x, n.y]) : []; const far = (p, q, d) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > d * d;
    for (let sep = 17; sites.length < need && sep > 5; sep -= 2) for (let k = 0; k < 60 && sites.length < need; k++) { const c = m.r.pick(reach); if (far(c, st, sep) && far(c, exit, Math.min(sep, 9)) && sites.every((s) => far(c, s, sep))) sites.push(c); }
    let route = []; if (P) route = roadTiles(P); else { for (let k = m.ti(...exit); k >= 0; k = D.p[k]) route.push([k % tw, (k / tw) | 0]); route.reverse(); }
    m.reserve(st[0], st[1], 2); m.reserve(exit[0], exit[1], 2); for (const s of sites) m.reserve(s[0], s[1], 2); for (const [x, y] of route) m.reserve(x, y, 1);
    m.finishTiles(); for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) if (m.t[m.ti(x, y)] === 2) { m.t[m.ti(x, y)] = 0; const rs = m.res[m.ti(x, y)]; m.res[m.ti(x, y)] = 0; m.put('weak', x * 2, y * 2, m.isF(x - 1, y) && m.isF(x + 1, y) ? 1 : 0, { lab: theme === 'lab', H: m.wh[m.ti(x, y)] - 2, force: 1 }); m.res[m.ti(x, y)] = rs; m.t[m.ti(x, y)] = 4; }
    m.dress(); for (let i = 0; i < m.t.length; i++) if (m.t[i] === 4) m.t[i] = 0;
    // everything important must be reachable on foot
    const F = new Uint16Array(m.nC), W = (p) => [(p[0] + .5) * T, (p[1] + .5) * T]; m.start = W(st); m.exit = W(exit); m.hold = P && P.core && W(P.core); m.sites = sites.map(W); m.route = route.map(W); m.buildNav(); m.field(F, [[...m.start, 0]], null, 0); pockets(m, F); if ([m.exit, ...m.sites].some((p) => F[m.cell(...p)] === 65535)) continue;
    m.dist0 = F; m.freeC = []; for (let c = 0; c < m.nC; c++) if (F[c] !== 65535) m.freeC.push(c); m.paint(); m.wallMesh(); m.floorMesh(); ground(m); m.groundMaps(); m.buildSegs(); m.mesh = m.stat; m.layers = [0, 1, 2, 3]; return m;
  }
  throw new Error('map');
}
