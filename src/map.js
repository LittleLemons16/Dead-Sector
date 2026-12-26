// Map generation, collision, line of sight, light occlusion and the flow fields the horde follows.
import { rng, clamp, TAU, dist2 } from './util.js';
import { Mesh, M4, shade } from './mesh.js';
import { PROPS, pine, L_WALL, L_TOP, L_MET, L_WALL2, L_FLAT } from './props.js';
import { RAYS } from './gl.js';
import { docks } from './docks.js';

export const T = 40, C = 20;
export const MOVE = 1, WALL = 2, SHOT = 4, LOW = 8;
const RAD = 13; // body radius used for paths
const N8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

// materials: [ground a, b, c, d, wall, wall top, metal, wood, second wall]
export const THEMES = {
  streets: { name: 'Ashgrove', mats: [0, 1, 7, 3, 8, 11, 13, 16, 9], H: 56, wallCol: 0x9a8f86, topCol: 0xb8b8bd, amb: [.30, .32, .37], moon: [.27, .30, .37], fogC: [.42, .5, .62], fog: [.18, .006, .003, 0], wet: [.9, 1, 3.1, 8.4], grade: [.86, .97, 1.12], exp: 1.32, rain: 1, goo: [.5, .8, .15] },
  pines: { name: 'Blackpine', mats: [4, 2, 7, 15, 12, 4, 13, 16, 16], H: 48, wallCol: 0x9a9aa0, topCol: 0x8c9099, amb: [.24, .28, .36], moon: [.22, .26, .35], fogC: [.6, .68, .8], fog: [.24, .010, .004, 0], wet: [0, 0, 0, 0], grade: [.88, .97, 1.13], exp: 1.2, snow: 1, goo: [.5, .8, .15] },
  lab: { name: 'Site Seven', mats: [5, 6, 17, 1, 14, 11, 13, 16, 9], H: 50, wallCol: 0x8d9896, topCol: 0x7d8488, amb: [.34, .37, .37], moon: [.12, .14, .145], fogC: [.35, .46, .42], fog: [.12, .004, .002, 0], wet: [.35, 0, 1.7, 2.2], grade: [.94, 1.03, .98], exp: 1.32, dust: 1, goo: [.35, .95, .25] },
  docks: { name: 'Saltmouth', mats: [1, 6, 7, 2, 10, 11, 13, 16, 9], H: 54, wallCol: 0x5a686c, topCol: 0x868c90, amb: [.37, .42, .46], moon: [.31, .37, .43], fogC: [.42, .54, .6], fog: [.18, .007, .004, 0], wet: [1, 1, 3.1, 8.4], grade: [.86, 1, 1.1], exp: 1.34, rain: .6, sea: 1, goo: [.45, .85, .3] },
};

export class GameMap {
  constructor(theme, seed, tw, th) {
    this.theme = theme; this.seed = seed; this.th = THEMES[theme]; this.tw = tw; this.tH = th; this.w = tw * T; this.h = th * T; this.cw = tw * 2; this.ch = th * 2; this.nC = this.cw * this.ch;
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
    const v = this.stat.v, w = this.under.v; let o = 0; for (let i = 0; i < v.length; i += 27) { const z = Math.max(v[i + 2], v[i + 11], v[i + 20]), low = z < 3.5 || (z < 9 && !(this.f[this.cell((v[i] + v[i + 9] + v[i + 18]) / 3, (v[i + 1] + v[i + 10] + v[i + 19]) / 3)] & MOVE)); if (low) for (let q = 0; q < 27; q++) w.push(v[i + q]); else { for (let q = 0; q < 27; q++) v[o + q] = v[i + q]; o += 27; } } v.length = o;
  }
  put(kind, cx, cy, rot = 0, o = {}, pad = 0) {
    const P = PROPS[kind], w = rot & 1 ? P.h : P.w, h = rot & 1 ? P.w : P.h; if (!o.force && !this.canPut(cx, cy, w, h, pad)) return null;
    const x = (cx + w / 2) * C, y = (cy + h / 2) * C, a = rot * Math.PI / 2 + (o.jit ? (this.r() - .5) * o.jit : 0), id = this.things.length;
    if (!P.dec) for (let j = cy; j < cy + h; j++) for (let i = cx; i < cx + w; i++) { this.f[j * this.cw + i] = MOVE | (P.wall ? WALL | SHOT : P.hi ? WALL | SHOT : P.soft ? 0 : SHOT | LOW); if (P.hp) this.own[j * this.cw + i] = id; }
    const th = { id, kind, x, y, a, cx, cy, w, h, hp: P.hp || 0, max: P.hp || 0, dead: false, boom: P.boom, r: Math.max(w, h) * C / 2 };
    if (P.dyn) { th.o = o; this.things.push(th); } else { const M = P.dec ? this.under : this.stat; M.push(M4.t(x, y, 0), M4.rz(a)); P.f(M, this.r, o); M.pop().pop(); }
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
  wallMesh() {
    const { tw, tH, t, wh } = this, m = this.stat, th = this.th, solid = (x, y) => x < 0 || y < 0 || x >= tw || y >= tH || t[y * tw + x] === 1, W = th.wallCol, r = rng(this.seed + 5), rocky = this.theme === 'pines';
    for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) {
      if (t[y * tw + x] !== 1 || (this.skip && this.skip[y * tw + x])) continue; const k = y * tw + x, h = wh[k], x0 = x * T, y0 = y * T, x1 = x0 + T, y1 = y0 + T, cab = this.cab && this.cab[k];
      let near = false; for (let b = -3; b <= 3 && !near; b++) for (let a = -3; a <= 3; a++) if (!solid(x + a, y + b)) { near = true; break; } 
      const side = cab ? 7 : L_WALL, sc = cab ? 0x8a6a48 : W; m.style(side, .3);
      for (const [dx, dy, a, b] of [[1, 0, [x1, y0], [x1, y1]], [-1, 0, [x0, y1], [x0, y0]], [0, 1, [x1, y1], [x0, y1]], [0, -1, [x0, y0], [x1, y0]]]) { const nx = x + dx, ny = y + dy; let nh = 0; if (solid(nx, ny)) { if (nx < 0 || ny < 0 || nx >= tw || ny >= tH) continue; nh = wh[ny * tw + nx]; if (nh >= h) continue; } m.quad([a[0], a[1], nh], [b[0], b[1], nh], [b[0], b[1], h], [a[0], a[1], h], sc, [dx, dy, 0]); }
      if (rocky && !cab) { m.style(L_TOP, .3); const q = (i, j) => { let e = false; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (!solid(a, b) || (this.cab && this.cab[b * tw + a])) e = true; const n = rng(i * 7919 + j * 104729 + this.seed)(); return [i * T + (e ? 0 : (n - .5) * 10), j * T, e ? h : 48 + n * 18]; }; const A = q(x, y), B = q(x + 1, y), Cc = q(x + 1, y + 1), D = q(x, y + 1); m.tri(A, B, Cc, th.topCol); m.tri(A, Cc, D, th.topCol); }
      else { m.style(cab ? 7 : L_TOP, .12); m.quad([x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h], cab ? 0x5c4a36 : th.topCol, [0, 0, 1]); const cp = cab ? 0x7a5c3c : this.theme === 'lab' ? 0x6d7a78 : 0x6b6660; m.style(L_FLAT, .15); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!solid(x + dx, y + dy)) m.box(x0 + 20 + dx * 17, y0 + 20 + dy * 17, h + 1.4, dx ? 6 : 40, dy ? 6 : 40, 3.4, shade(cp, .9 + r() * .16), .7); }
      if (this.theme === 'streets' && near && r() < .02 && solid(x + 1, y) && solid(x, y + 1) && solid(x - 1, y) && solid(x, y - 1)) { m.style(L_MET, .4).box(x0 + 20, y0 + 20, h + 8, 30, 26, 16, 0x8d9195, 1.4); m.cyl([x0 + 20, y0 + 20, h + 16], [x0 + 20, y0 + 20, h + 17], 9, 9, 0x2b2f33, 14); }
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
function building(m, x, y, w, h, g, r, o = {}) { // walls with rooms inside
  m.rect(x, y, w, h, 1, g); m.rect(x + 1, y + 1, w - 2, h - 2, 0, g); const rooms = [];
  const split = (a, b, c, d, n) => { if (n && Math.max(c, d) >= 9) { const v = c > d, s = r.int(4, (v ? c : d) - 5); if (v) { m.rect(a + s, b, 1, d, 1); const q = r.int(0, d - 2); m.rect(a + s, b + q, 1, 2, 0); weakAt(a + s, b, 1, d, q); split(a, b, s, d, n - 1); split(a + s + 1, b, c - s - 1, d, n - 1); } else { m.rect(a, b + s, c, 1, 1); const q = r.int(0, c - 2); m.rect(a + q, b + s, 2, 1, 0); weakAt(a, b + s, c, 1, q); split(a, b, c, s, n - 1); split(a, b + s + 1, c, d - s - 1, n - 1); } } else rooms.push({ x: a, y: b, w: c, h: d }); };
  const weakAt = (a, b, c, d, q) => { const len = Math.max(c, d); for (let k = 0; k < 2; k++) { const p = r.int(0, len - 2); if (Math.abs(p - q) < 3) continue; for (let i = 0; i < 2; i++) m.t[m.ti(c > 1 ? a + p + i : a, c > 1 ? b : b + p + i)] = 2; break; } };
  split(x + 1, y + 1, w - 2, h - 2, 2);
  const sides = r.shuffle([0, 1, 2, 3]); let doors = 0; for (const s of sides) { if (doors >= (o.doors || 3)) break; const v = s < 2, len = v ? w : h; for (let k = 0; k < 10; k++) { const p = r.int(2, len - 4); let ok = true; for (let i = 0; i < 2; i++) { const [ax, ay, ox, oy] = s === 0 ? [x + p + i, y, 0, -1] : s === 1 ? [x + p + i, y + h - 1, 0, 1] : s === 2 ? [x, y + p + i, -1, 0] : [x + w - 1, y + p + i, 1, 0]; if (!m.isF(ax + ox, ay + oy) || !m.isF(ax - ox, ay - oy)) ok = false; } if (!ok) continue; for (let i = 0; i < 2; i++) { const [ax, ay] = s === 0 ? [x + p + i, y] : s === 1 ? [x + p + i, y + h - 1] : s === 2 ? [x, y + p + i] : [x + w - 1, y + p + i]; m.t[m.ti(ax, ay)] = doors === 2 ? 2 : 0; } doors++; break; } }
  for (const R of rooms) { R.g = g; R.bld = 1; m.rooms.push(R); } return rooms;
}
function streets(m) {
  const { r, tw, tH } = m; const lines = (n) => { const a = []; let p = r.int(5, 8); while (p < n - 10) { a.push(p); p += r.int(17, 21); } return a; }; const vs = lines(tw), hs = lines(tH), RW = 6;
  m.vs = vs; m.hs = hs; const xs = [2, ...vs.flatMap((v) => [v - 1, v + RW + 1]), tw - 2], ys = [2, ...hs.flatMap((v) => [v - 1, v + RW + 1]), tH - 2];
  for (const v of vs) m.rect(v - 1, 2, RW + 2, tH - 4, 0, 1); for (const h of hs) m.rect(2, h - 1, tw - 4, RW + 2, 0, 1); for (const v of vs) m.rect(v, 2, RW, tH - 4, 0, 0); for (const h of hs) m.rect(2, h, tw - 4, RW, 0, 0);
  const kinds = r.shuffle(['bld', 'park', 'bld', 'lot', 'bld', 'solid', 'bld', 'plaza', 'bld', 'park', 'bld', 'lot', 'solid', 'bld', 'bld', 'solid']); let ki = 0; m.parks = []; m.lots = [];
  for (let j = 0; j < ys.length; j += 2) for (let i = 0; i < xs.length; i += 2) { const x = xs[i], y = ys[j], w = xs[i + 1] - x, h = ys[j + 1] - y; if (w < 3 || h < 3) continue; let k = kinds[ki++ % kinds.length]; if (w < 8 || h < 8) k = 'solid';
    if (k === 'bld') building(m, x, y, w, h, 2, r); else if (k === 'park') { m.rect(x, y, w, h, 0, 3); m.parks.push([x, y, w, h]); } else if (k === 'lot' || k === 'plaza') { m.rect(x, y, w, h, 0, k === 'lot' ? 0 : 1); m.lots.push([x, y, w, h, k]); } else { if (w > 10) { const c = x + r.int(4, w - 6); m.rect(c, y, 2, h, 0, 1); } if (h > 10 && r() < .6) { const c = y + r.int(4, h - 6); m.rect(x, c, w, 2, 0, 1); } for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) m.wh[m.ti(a, b)] = 62; } }
  const R = m.stat; m.paint = () => { R.style(L_MET, .1); const inter = (x, y) => vs.some((v) => x >= v - 1 && x < v + RW + 1) && hs.some((h) => y >= h - 1 && y < h + RW + 1);
    for (const v of vs) for (let y = 3; y < tH - 3; y += 2) if (!inter(v + 1, y) && !inter(v + 1, y + 1)) R.box((v + 3) * T, (y + .5) * T, .2, 4, 38, .3, 0x5c5226, 0); for (const h of hs) for (let x = 3; x < tw - 3; x += 2) if (!inter(x, h + 1) && !inter(x + 1, h + 1)) R.box((x + .5) * T, (h + 3) * T, .2, 38, 4, .3, 0x5c5226, 0);
    for (const v of vs) for (const h of hs) for (let k = 0; k < 7; k++) { const o = (k + .5) * T * RW / 7; for (const yy of [h - .5, h + RW + .5]) R.box(v * T + o, yy * T, .2, 17, 36, .3, 0x5a5850, 0); for (const xx of [v - .5, v + RW + .5]) R.box(xx * T, h * T + o, .2, 36, 17, .3, 0x5a5850, 0); }
    for (const [x, y, w, h, k] of m.lots) if (k === 'lot') for (let i = 0; i <= w; i += 2) for (const yy of [y + 1.2, y + h - 1.2]) R.box((x + i) * T, yy * T, .2, 3, 90, .3, 0x5a5850, 0); for (const v of vs) for (let y = 6; y < tH; y += 14) { R.style(L_MET, .06).cyl([(v + 1.5) * T, y * T, 0], [(v + 1.5) * T, y * T, .6], 14, 14, 0x2a2826, 18); R.cyl([(v + 1.5) * T, y * T, .5], [(v + 1.5) * T, y * T, 1], 11.5, 11.5, 0x1b1a19, 18); for (let k = -2; k <= 2; k++) R.box((v + 1.5) * T, y * T + k * 4.4, 1.1, 2 * Math.sqrt(110 - k * k * 19.4), 1.6, .5, 0x34312e, 0); m.vents.push([(v + 1.5) * T, y * T]); R.style(L_MET, .1); } };
  m.dress = () => {
    for (const v of vs) for (const h of hs) { const q = r.int(0, 3), [a, b, k] = [[v - 1, h - 1, 0], [v + RW, h - 1, 1], [v + RW, h + RW, 2], [v - 1, h + RW, 3]][q]; m.put('lamp', a * 2 + (q === 1 || q === 2 ? 0 : 1), b * 2 + (q > 1 ? 0 : 1), k); }
    for (const v of vs) for (let y = 5; y < tH - 5; y += r.int(9, 12)) { const L = r.chance(.5); m.put('lamp', L ? v * 2 - 1 : (v + RW) * 2, y * 2, L ? 0 : 2); } for (const h of hs) for (let x = 7; x < tw - 5; x += r.int(10, 14)) { const L = r.chance(.5); m.put('lamp', x * 2, L ? h * 2 - 1 : (h + RW) * 2, L ? 1 : 3); }
    const road = (x, y) => m.g[m.ti(x, y)] === 0; const car = () => ({ jit: .34, burnt: r.chance(.22), police: r.chance(.16) }); m.scatter('car', 22, road, car, 0); m.scatter('van', 5, road, () => ({ jit: .24, amb: r.chance(.5) }), 0); m.scatter('barrier', 9, road, { jit: .1 }); m.scatter('sandbag', 5, road); m.scatter('barrel', 12, (x, y) => !m.isB(x, y)); m.scatter('dumpster', 9, (x, y) => m.g[m.ti(x, y)] === 1 && (!m.isF(x - 1, y) || !m.isF(x, y - 1) || !m.isF(x + 1, y) || !m.isF(x, y + 1)));
    m.scatter('trash', 30, (x, y) => m.g[m.ti(x, y)] === 1); m.scatter('hydrant', 7, (x, y) => m.g[m.ti(x, y)] === 1); m.scatter('crate', 14, (x, y) => !road(x, y)); for (const [x, y, w, h] of m.parks) { for (let k = 0; k < w * h / 14; k++) tree(m, x + r() * w, y + r() * h, r.chance(.3)); m.scatter('bench', 3, (a, b) => a >= x && b >= y && a < x + w && b < y + h); }
    rooms(m, { any: ['sofa', 'table', 'crate', 'shelf', 'bed', 'table', 'locker'], lamp: [1.05, .72, .4] }); for (let k = 0; k < 3; k++) { const b = m.things.length; void b; const c = m.scatterAt('fire', road); void c; }
  };
}
function tree(m, tx, ty, dead) { const cx = Math.floor(tx * 2), cy = Math.floor(ty * 2); if (!m.canPut(cx, cy, 1, 1, 1)) return; m.f[cy * m.cw + cx] = MOVE | SHOT | LOW; const x = (cx + .5) * C, y = (cy + .5) * C; m.lows.push({ x, y, hw: 7, hh: 7, id: -1 }); pine(m.stat, m.tall, x, y, m.r, dead); }
function rooms(m, o) {
  const r = m.r; for (const R of m.rooms) { const n = Math.floor(R.w * R.h / 11) + 1, kit = R.kit || o.any; for (let k = 0; k < n; k++) { const kind = r.pick(kit); for (let q = 0; q < 8; q++) { const edge = r.int(0, 3), P = PROPS[kind], rot = edge < 2 ? (edge ? 2 : 0) : edge === 2 ? 3 : 1, w = rot & 1 ? P.h : P.w, h = rot & 1 ? P.w : P.h, x0 = R.x * 2, y0 = R.y * 2, x1 = x0 + R.w * 2 - w, y1 = y0 + R.h * 2 - h; const cx = edge === 2 ? x0 : edge === 3 ? x1 : r.int(x0, Math.max(x0, x1)), cy = edge === 0 ? y0 : edge === 1 ? y1 : r.int(y0, Math.max(y0, y1)); if (!m.keepDoor(cx, cy, w, h)) continue; if (m.put(kind, cx, cy, rot)) break; } }
    if (r.chance(o.p || .75)) { const c = R.lamp || o.lamp; m.lights.push({ x: (R.x + R.w / 2) * T, y: (R.y + R.h / 2) * T, z: 58, r: Math.min(430, 130 + Math.max(R.w, R.h) * 26), c, fl: r.chance(.3) ? 'bad' : 0, bulb: 1 }); } }
}
function pines(m) {
  const { r, tw, tH } = m; const noise = new Float32Array(tw * tH); for (let i = 0; i < noise.length; i++) noise[i] = r() < .40 ? 1 : 0; for (let p = 0; p < 4; p++) { const b = noise.slice(); for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (x + i < 0 || y + j < 0 || x + i >= tw || y + j >= tH) n++; else n += b[(y + j) * tw + x + i]; noise[y * tw + x] = n >= 5 ? 1 : 0; } }
  for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) { const e = Math.min(x, y, tw - 1 - x, tH - 1 - y), k = m.ti(x, y), mid = Math.hypot(x - tw / 2, y - tH / 2) < 9; m.t[k] = e < 3 || (noise[k] && !mid) ? 1 : 0; m.g[k] = 0; m.wh[k] = 46; }
  m.soft = 1; m.cab = new Uint8Array(tw * tH); const pts = [[8, 8], [tw - 9, 9], [tw - 9, tH - 9], [9, tH - 9], [tw >> 1, tH >> 1], [tw >> 1, 8], [tw >> 1, tH - 9], [8, tH >> 1], [tw - 9, tH >> 1]].map(([x, y]) => [x + r.int(-2, 2), y + r.int(-2, 2)]); m.camp = pts;
  const path = (a, b) => { let [x, y] = a; let n = 0; while ((Math.abs(x - b[0]) > 1 || Math.abs(y - b[1]) > 1) && n++ < 300) { const d = Math.atan2(b[1] - y, b[0] - x) + Math.sin(n * .35 + a[0]) * .75; x += Math.cos(d) * .8; y += Math.sin(d) * .8; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = Math.round(x) + i, w = Math.round(y) + j; if (q < 3 || w < 3 || q >= tw - 3 || w >= tH - 3 || i * i + j * j > 5) continue; m.t[m.ti(q, w)] = 0; if (i * i + j * j < 3) { m.g[m.ti(q, w)] = 1; m.res[m.ti(q, w)] = 2; } } } };
  for (let i = 0; i < 4; i++) path(pts[i], pts[4]); path(pts[5], pts[0]); path(pts[5], pts[1]); path(pts[6], pts[2]); path(pts[6], pts[3]); path(pts[7], pts[4]); path(pts[8], pts[4]);
  for (const [x, y] of pts) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 18 && x + i > 2 && y + j > 2 && x + i < tw - 3 && y + j < tH - 3) { m.t[m.ti(x + i, y + j)] = 0; if (i * i + j * j < 9) m.g[m.ti(x + i, y + j)] = 3; }
  for (let i = 0; i < m.res.length; i++) if (m.res[i] === 2) m.res[i] = 0; const spots = r.shuffle([0, 1, 2, 3, 5, 6, 7, 8]).slice(0, 3); m.cabins = spots;
  for (const s of spots) { const w = r.int(8, 10), h = r.int(7, 9), x = clamp(pts[s][0] - (w >> 1), 4, tw - w - 4), y = clamp(pts[s][1] - (h >> 1), 4, tH - h - 4); m.rect(x - 1, y - 1, w + 2, h + 2, 0); const B = m.t.slice(); building(m, x, y, w, h, 2, r, { doors: 3 }); void B; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { m.cab[m.ti(a, b)] = 1; m.wh[m.ti(a, b)] = 48; } }
  m.paint = () => { }; m.dress = () => {
    pts.forEach(([x, y], i) => { if (spots.includes(i)) return; m.put('fire', x * 2 + r.int(-3, 2), y * 2 + r.int(-3, 2), 0); for (const k of ['tent', 'log', 'crate', 'steel', 'woodpile', 'log', 'barrel', 'flood', 'sandbag', 'gen']) for (let q = 0; q < 7; q++) if (m.put(k, x * 2 + r.int(-9, 8), y * 2 + r.int(-9, 8), r.int(0, 3), {}, 1)) break; });
    for (let k = 0; k < tw * tH * .34; k++) { const x = r.range(3, tw - 3), y = r.range(3, tH - 3), k2 = m.ti(x | 0, y | 0); if (m.g[k2] === 0 && m.isF(x | 0, y | 0)) tree(m, x, y, r.chance(.2)); } m.scatter('rock', 26, (x, y) => m.g[m.ti(x, y)] === 0); m.scatter('log', 9, null, { jit: .4 }); m.scatter('woodpile', 6, null, {}, 1); m.scatter('crate', 8, null, {}, 1); m.scatter('barrel', 9); m.scatter('boards', 7); m.scatter('car', 3, (x, y) => m.g[m.ti(x, y)] === 1, { jit: .5, burnt: 1 });
    rooms(m, { any: ['bed', 'table', 'crate', 'shelf', 'sofa', 'woodpile'], lamp: [1.2, .74, .36], p: 1 });
  };
}
function lab(m) {
  const { r, tw, tH } = m; const leaf = []; const KITS = [{ kit: ['desk', 'desk', 'rack', 'shelf'], g: 0, lamp: [.95, 1.1, 1.12] }, { kit: ['tank', 'tank', 'console', 'desk'], g: 0, lamp: [.5, .95, .7] }, { kit: ['crate', 'steel', 'shelf', 'barrel', 'crate'], g: 1, lamp: [1.1, .85, .5] }, { kit: ['gurney', 'gurney', 'shelf', 'desk', 'locker'], g: 0, lamp: [1.05, 1.1, 1.05] }, { kit: ['sofa', 'table', 'locker', 'bed'], g: 2, lamp: [1.1, .8, .5] }, { kit: ['gen', 'steel', 'barrel', 'console'], g: 1, lamp: [1.3, .3, .2] }];
  const split = (x, y, w, h, n) => { if (n > 0 && Math.max(w, h) > 19) { const v = w > h * 1.15 ? true : h > w * 1.15 ? false : r.chance(.5), s = Math.floor((v ? w : h) * r.range(.38, .62)); if (v) { m.rect(x + s - 2, y, 4, h, 0, 3); split(x, y, s - 2, h, n - 1); split(x + s + 2, y, w - s - 2, h, n - 1); } else { m.rect(x, y + s - 2, w, 4, 0, 3); split(x, y, w, s - 2, n - 1); split(x, y + s + 2, w, h - s - 2, n - 1); } } else leaf.push([x, y, w, h]); };
  split(2, 2, tw - 4, tH - 4, 5); m.rect(2, 2, tw - 4, 3, 0, 3); m.rect(2, tH - 5, tw - 4, 3, 0, 3); m.rect(2, 2, 3, tH - 4, 0, 3); m.rect(tw - 5, 2, 3, tH - 4, 0, 3);
  for (let [x, y, w, h] of leaf) { if (x === 2) { x += 3; w -= 3; } if (y === 2) { y += 3; h -= 3; } if (x + w === tw - 2) w -= 3; if (y + h === tH - 2) h -= 3; if (w < 5 || h < 5) { m.rect(x, y, w, h, 0, 3); continue; } const n0 = m.rooms.length; building(m, x, y, w, h, 0, r, { doors: 3 }); for (let i = n0; i < m.rooms.length; i++) { const R = m.rooms[i], K = r.pick(KITS); R.kit = K.kit; R.lamp = K.lamp; m.rect(R.x, R.y, R.w, R.h, 0, K.g); for (let b = R.y; b < R.y + R.h; b++) for (let a = R.x; a < R.x + R.w; a++) void a; } }
  m.paint = () => { const R = m.stat; for (let y = 3; y < tH - 3; y++) for (let x = 3; x < tw - 3; x++) { if (m.g[m.ti(x, y)] !== 3 || !m.isF(x, y)) continue; if ((x * 7 + y * 13) % 61 === 0) { R.style(L_MET, .5).box((x + .5) * T, (y + .5) * T, .3, 32, 32, .6, 0x3a4044, 0); for (let i = 0; i < 5; i++) R.box((x + .5) * T - 12 + i * 6, (y + .5) * T, .8, 3, 28, .3, 0x101213, 0); m.vents.push([(x + .5) * T, (y + .5) * T]); } if (!m.isF(x - 1, y) && m.isF(x + 1, y) && y % 2) R.style(L_FLAT, .1).box(x * T + 5, (y + .5) * T, .2, 4, 26, .3, 0xb8952c, 0); if (!m.isF(x, y - 1) && m.isF(x, y + 1) && x % 2) R.style(L_FLAT, .1).box((x + .5) * T, y * T + 5, .2, 26, 4, .3, 0xb8952c, 0); } };
  m.dress = () => { rooms(m, { any: ['desk', 'crate', 'shelf'], lamp: [.95, 1.1, 1.12], p: .88 }); const hall = (x, y) => m.g[m.ti(x, y)] === 3; for (let k = 0, n = 0; k < 900 && n < 22; k++) { const x = r.int(3, tw - 4), y = r.int(3, tH - 4); if (!hall(x, y) || !m.isF(x, y) || m.lights.some((l) => dist2(l.x, l.y, x * T, y * T) < 300 ** 2)) continue; const red = r.chance(.33); m.lights.push({ x: (x + .5) * T, y: (y + .5) * T, z: 52, r: red ? 260 : 330, c: red ? [1.3, .12, .08] : [.9, 1.05, 1.05], fl: red ? 'pulse' : r.chance(.35) ? 'bad' : 0, bulb: 1 }); n++; }
    m.scatter('gurney', 6, hall); m.scatter('crate', 10, hall); m.scatter('barrel', 9, hall); m.scatter('boards', 6, hall); m.scatter('steel', 6, hall); m.scatter('trash', 10, hall); };
}
const GEN = { streets, pines, lab, docks: (m) => docks(m, { building, rooms, T, C }) };

// Build a whole map. need: how many objective sites; wide: the route must fit the rover.
export function makeMap(theme, seed, need = 5, wide = false) {
  for (let tryN = 0; tryN < 12; tryN++) {
    const S = theme === 'lab' ? 52 : 60, m = new GameMap(theme, seed + tryN * 977, S, S); m.vents = []; m.isB = (x, y) => m.g[m.ti(x, y)] === 2;
    m.keepDoor = (cx, cy, w, h) => { for (let j = (cy >> 1) - 1; j <= (cy + h - 1 >> 1) + 1; j++) for (let i = (cx >> 1) - 1; i <= (cx + w - 1 >> 1) + 1; i++) { if (!m.isF(i, j)) continue; const a = !m.isF(i - 1, j) && !m.isF(i + 1, j), b = !m.isF(i, j - 1) && !m.isF(i, j + 1), a2 = (!m.isF(i - 1, j) && !m.isF(i + 2, j)) || (!m.isF(i - 2, j) && !m.isF(i + 1, j)), b2 = (!m.isF(i, j - 1) && !m.isF(i, j + 2)) || (!m.isF(i, j - 2) && !m.isF(i, j + 1)); if (a || b || (a2 && !(m.isF(i, j - 2) && m.isF(i, j + 2) && m.isF(i - 1, j - 1))) || (b2 && !(m.isF(i - 2, j) && m.isF(i + 2, j) && m.isF(i - 1, j - 1)))) return false; } return true; };
    m.scatterAt = (k, test) => { for (let q = 0; q < 40; q++) { const cx = m.r.int(4, m.cw - 8), cy = m.r.int(4, m.ch - 8); if (test(cx >> 1, cy >> 1) && m.put(k, cx, cy, 0, {}, 1)) return true; } return false; };
    GEN[theme](m);
    // pick the start and the objective sites on open tiles
    const { tw, tH } = m, open = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!m.isF(x + i, y + j)) return false; return true; };
    const bfs = (sx, sy, test) => { const d = new Int32Array(tw * tH).fill(-1), p = new Int32Array(tw * tH).fill(-1), q = [m.ti(sx, sy)]; d[q[0]] = 0; for (let h = 0; h < q.length; h++) { const k = q[h], x = k % tw, y = (k / tw) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = m.ti(x + a, y + b); if (x + a < 0 || y + b < 0 || x + a >= tw || y + b >= tH || d[n] >= 0 || !test(x + a, y + b)) continue; d[n] = d[k] + 1; p[n] = k; q.push(n); } } return { d, p }; };
    const outs = []; for (let y = 3; y < tH - 3; y++) for (let x = 3; x < tw - 3; x++) if (open(x, y) && m.g[m.ti(x, y)] !== 2) outs.push([x, y]); if (outs.length < 200) continue;
    let st = null, D = null; for (let k = 0; k < 40; k++) { const c = m.r.pick(outs), e = Math.min(c[0], c[1], tw - c[0], tH - c[1]); if (e > 12) continue; const b = bfs(...c, (x, y) => open(x, y)); let n = 0; for (const [x, y] of outs) if (b.d[m.ti(x, y)] >= 0) n++; if (n > outs.length * .5) { st = c; D = b; break; } } if (!st) continue;
    const reach = outs.filter(([x, y]) => D.d[m.ti(x, y)] >= 0).sort((a, b) => D.d[m.ti(...b)] - D.d[m.ti(...a)]); if (reach.length < 120) continue;
    const exit = reach[m.r.int(0, Math.min(25, reach.length - 1))], sites = []; const far = (p, q, d) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > d * d;
    for (let sep = 17; sites.length < need && sep > 5; sep -= 2) for (let k = 0; k < 60 && sites.length < need; k++) { const c = m.r.pick(reach); if (far(c, st, sep) && sites.every((s) => far(c, s, sep))) sites.push(c); }
    const route = []; for (let k = m.ti(...exit); k >= 0; k = D.p[k]) route.push([k % tw, (k / tw) | 0]); route.reverse();
    m.reserve(st[0], st[1], 2); m.reserve(exit[0], exit[1], 2); for (const s of sites) m.reserve(s[0], s[1], 2); if (wide) for (const [x, y] of route) m.reserve(x, y, 1);
    m.finishTiles(); for (let y = 0; y < tH; y++) for (let x = 0; x < tw; x++) if (m.t[m.ti(x, y)] === 2) { m.t[m.ti(x, y)] = 0; const rs = m.res[m.ti(x, y)]; m.res[m.ti(x, y)] = 0; m.put('weak', x * 2, y * 2, m.isF(x - 1, y) && m.isF(x + 1, y) ? 1 : 0, { lab: theme === 'lab', H: m.wh[m.ti(x, y)] - 2, force: 1 }); m.res[m.ti(x, y)] = rs; m.t[m.ti(x, y)] = 4; }
    m.dress(); for (let i = 0; i < m.t.length; i++) if (m.t[i] === 4) m.t[i] = 0;
    // everything important must be reachable on foot
    const F = new Uint16Array(m.nC), W = (p) => [(p[0] + .5) * T, (p[1] + .5) * T]; m.start = W(st); m.exit = W(exit); m.sites = sites.map(W); m.route = route.map(W); m.buildNav(); m.field(F, [[...m.start, 0]], null, 0); if ([m.exit, ...m.sites].some((p) => F[m.cell(...p)] === 65535)) continue;
    m.dist0 = F; m.freeC = []; for (let c = 0; c < m.nC; c++) if (F[c] !== 65535) m.freeC.push(c); m.paint(); m.wallMesh(); m.floorMesh(); m.groundMaps(); m.buildSegs(); m.mesh = m.stat; m.layers = [0, 1, 2, 3]; return m;
  }
  throw new Error('map');
}
