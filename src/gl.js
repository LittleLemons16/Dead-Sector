// WebGL2 renderer: g-buffer -> shadowed lights -> combine -> particles -> bloom -> screen.
import * as S from './shaders.js';
import { clamp } from './util.js';

export const Z0 = 760, RAYS = 512, ROWS = 64, FLOATS = 16;

// A growable list of instances, 16 floats each.
export class Batch {
  constructor(cap = 256) { this.a = new Float32Array(cap * FLOATS); this.n = 0; }
  reset() { this.n = 0; }
  add(x, y, z, rot, u, v, uw, uh, r, g, b, al, e0, e1, e2, e3) {
    let i = this.n++ * FLOATS, a = this.a;
    if (i + FLOATS > a.length) { const b2 = new Float32Array(a.length * 2); b2.set(a); a = this.a = b2; }
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = rot; a[i + 4] = u; a[i + 5] = v; a[i + 6] = uw; a[i + 7] = uh;
    a[i + 8] = r; a[i + 9] = g; a[i + 10] = b; a[i + 11] = al; a[i + 12] = e0; a[i + 13] = e1; a[i + 14] = e2; a[i + 15] = e3;
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!globalThis.__shot });
    if (!gl) throw new Error('nogl');
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.quality = 2; this.scale = 1; this.cam = [0, 0, 0.002, 0.004]; this.viewW = 900; this.viewH = 500;
    this.low = new Batch(1024); this.mid = new Batch(512); this.high = new Batch(64); this.part = new Batch(2048); this.stamps = new Batch(256); this.lights = new Batch(64);
    this.shData = new Float32Array(RAYS * ROWS * 2); this.objs = [];
    const P = (vs, fs) => this.prog(vs, fs);
    this.p = {
      mat: P(S.FULL_VS, S.MAT_FS), matn: P(S.FULL_VS, S.MATN_FS), ground: P(S.GROUND_VS, S.GROUND_FS), mesh: P(S.MESH_VS, S.MESH_FS), bake: P(S.BAKE_VS, S.BAKE_FS), bdown: P(S.FULL_VS, S.BAKE_DOWN_FS),
      sprite: P(S.SPRITE_VS, S.SPRITE_FS), light: P(S.LIGHT_VS, S.LIGHT_FS), comp: P(S.FULL_VS, S.COMP_FS), part: P(S.PART_VS, S.PART_FS), stamp: P(S.STAMP_VS, S.STAMP_FS), fade: P(S.FULL_VS, S.FADE_FS), down: P(S.FULL_VS, S.DOWN_FS), up: P(S.FULL_VS, S.UP_FS), final: P(S.FULL_VS, S.FINAL_FS),
    };
    this.empty = gl.createVertexArray();
    const q = this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
    this.ibuf = gl.createBuffer(); this.ivao = gl.createVertexArray(); gl.bindVertexArray(this.ivao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null);
    this.shTex = this.tex(RAYS, ROWS, gl.RG32F, gl.RG, gl.FLOAT, gl.NEAREST);
    this.bakeT = null; this.atlas = null; this.fx = { shock: [0, 0, 0, 0], hurt: 0, ab: .006, flash: 0 };
    this.env = { amb: [.1, .12, .16], moon: [.12, .15, .22], fogC: [.5, .55, .6], fog: [0, 0, 0, 0], wet: [0, 0, 0, 0], grade: [.92, .98, 1.08], exp: 1.15, goo: [.3, .9, .2] };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onlost && this.onlost(); });
  }
  prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p[t] = h; }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader: ' + (gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || gl.getProgramInfoLog(p)) + fs.slice(0, 200));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  tex(w, h, inf, f, t, filt, data = null, wrap) {
    const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, f, t, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); wrap = wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return x;
  }
  texArray(size, layers, mips) {
    const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, x); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mips ? Math.floor(Math.log2(size)) + 1 : 1, gl.RGBA8, size, size, layers);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return x;
  }
  fbo(texs, depth, w, h) {
    const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    texs.forEach((t, i) => Array.isArray(t) ? gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t[0], 0, t[1]) : gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (texs.length > 1) gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (depth) { f.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, f.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.d); }
    return f;
  }
  bindTex(unit, t, arr) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t); }
  use(name, un = {}) {
    const gl = this.gl, { p, u } = this.p[name]; gl.useProgram(p);
    for (const k in un) { const l = u[k]; if (!l) continue; const v = un[k]; if (typeof v === 'number') (k === 'uId' || k === 'uSide' || k === 'uTaps' || k === 'uSS' || SAMP.has(k)) ? gl.uniform1i(l, v) : gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v); }
    return u;
  }
  full() { const gl = this.gl; gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // ---- materials used by one map theme
  setMaterials(ids) {
    const gl = this.gl, N = this.quality ? 512 : 256; if (this.matC) { gl.deleteTexture(this.matC); gl.deleteTexture(this.matN); }
    this.matC = this.texArray(N, ids.length, true); this.matN = this.texArray(N, ids.length, true);
    for (const t of [this.matC, this.matN]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    const a = this.tex(N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST), b = this.tex(N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST), f = this.fbo([a, b]);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, N, N);
    ids.forEach((id, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); this.use('mat', { uId: id }); this.full();
      const g = this.fbo([[this.matC, i], [this.matN, i]]); this.bindTex(0, a); this.bindTex(1, b); this.use('matn', { uC: 0, uH: 1, uStr: (N / 512) * 5.5 }); this.full(); gl.deleteFramebuffer(g);
    });
    gl.deleteFramebuffer(f); gl.deleteTexture(a); gl.deleteTexture(b);
    for (const t of [this.matC, this.matN]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
    this.matIds = ids;
  }
  // ---- map textures: splat weights, ambient occlusion, decal layer
  setMap(m) {
    const gl = this.gl; for (const k of ['splat', 'ao', 'decal']) if (this[k]) gl.deleteTexture(this[k]);
    this.splat = this.tex(m.splatW, m.splatH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, m.splat); this.setAO(m);
    const D = this.quality > 1 ? 2048 : 1024; this.decal = this.tex(D, D, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); if (this.decF) gl.deleteFramebuffer(this.decF); this.decF = this.fbo([this.decal]); this.decSize = D;
    gl.viewport(0, 0, D, D); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.decA = this.decT = 0;
    this.map4 = [0, 0, m.w, m.h]; this.lay4 = m.layers; if (this.floor) this.freeMesh(this.floor); this.floor = m.under.v.length ? this.mesh(m.under.chunk(320, m.w, m.h)) : null; m.under.v = null; if (this.world) this.freeMesh(this.world); this.world = this.mesh(m.mesh.chunk(320, m.w, m.h)); m.mesh.v = null; if (this.tall) this.freeMesh(this.tall); this.tall = m.tall.v.length ? this.mesh(m.tall.chunk(320, m.w, m.h)) : null; m.tall.v = null;
  }
  setAO(m) { const gl = this.gl; if (this.ao) gl.deleteTexture(this.ao); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); this.ao = this.tex(m.aoW, m.aoH, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR, m.ao); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
  mesh(m) {
    const gl = this.gl, { buf, n } = m.pack(), { vao, vb } = this.shape(); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, vb, n, ch: m.chunks, cs: m.cs };
  }
  shape() {
    const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    return { vao, vb };
  }
  // Draw a model that is needed only once, in pieces through one small buffer: big uploads are slow
  pass(m) {
    const gl = this.gl, K = 24e3, O = this._pass || (this._pass = { ...this.shape(), ab: new ArrayBuffer(K * 24) }), u = new Uint8Array(O.ab), n = m.n / 9; gl.bindVertexArray(O.vao); gl.bindBuffer(gl.ARRAY_BUFFER, O.vb);
    for (let i = 0; i < n; i += K) { const c = Math.min(K, n - i); m.pack(i, c, O.ab); gl.bufferData(gl.ARRAY_BUFFER, u.subarray(0, c * 24), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, c); } gl.bindVertexArray(null);
  }
  freeMesh(m) { this.gl.deleteVertexArray(m.vao); this.gl.deleteBuffer(m.vb); }

  // ---- sprite atlas (albedo + normal), filled by baking meshes
  initAtlas(layers) {
    const N = this.aSize = 2048; this.atA = this.texArray(N, layers, false); this.atN = this.texArray(N, layers, false); this.aLayers = layers; this.aF = [];
    const gl = this.gl; for (let i = 0; i < layers; i++) { this.aF.push(this.fbo([[this.atA, i], [this.atN, i]])); gl.viewport(0, 0, N, N); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  }
  bakeTarget(S2) {
    if (this.bakeT && this.bakeT.s === S2) return this.bakeT; const gl = this.gl; this._bt = this._bt || {}; if (!this._bt[S2]) { const a = this.tex(S2, S2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST), n = this.tex(S2, S2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); this._bt[S2] = { s: S2, a, n, f: this.fbo([a, n], true, S2, S2) }; } return this.bakeT = this._bt[S2];
  }
  // Draw a mesh from above into cell px,py (size s) of the atlas. ext = half width in world units.
  bake(mesh, layer, px, py, s, ext, grime = [.3, 1, 1, 0], cx = 0, cy = 0, shape = 0) {
    const gl = this.gl, q = this.quality ? 3 : 2, t = this.bakeTarget(s * q);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, s * q, s * q); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.use('bake', { uView: [cx, cy, 1 / ext, 1 / ext], uSide: 0, uGrime: grime }); this.pass(mesh); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.aF[layer]); gl.viewport(px, py, s, s); this.bindTex(0, t.a); this.bindTex(1, t.n); this.use('bdown', { uA: 0, uN: 1, uSS: q, uLit: [px, py, s * q / (ext * 2), shape ? -1 : 0] }); this.full();
  }
  // Draw a mesh from the side into a canvas; used for menu pictures.
  icon(mesh, w, h, cx, cz, halfW, grime = [0, 1, 0, 0], side = 1) {
    const gl = this.gl, q = Math.max(w, h) > 700 ? 2 : 3, S2 = Math.max(w, h) * q, t = this.bakeTarget(S2);
    if (!this._ic || this._ic.s !== S2 / q) { const a = this.tex(S2 / q, S2 / q, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST), n = this.tex(S2 / q, S2 / q, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); if (this._ic) { for (const t of this._ic.t) gl.deleteTexture(t); gl.deleteFramebuffer(this._ic.f); } this._ic = { s: S2 / q, t: [a, n], f: this.fbo([a, n]) }; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, S2, S2); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const k = 1 / (halfW * Math.max(w, h) / w); this.use('bake', { uView: [cx, cz, k, k], uSide: side, uGrime: grime }); this.pass(mesh); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this._ic.f); const s = S2 / q; gl.viewport(0, 0, s, s); this.bindTex(0, t.a); this.bindTex(1, t.n); this.use('bdown', { uA: 0, uN: 1, uSS: q, uLit: [0, 0, S2 * k / 2, 1] }); this.full();
    const px = new Uint8Array(w * h * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels((s - w) / 2, (s - h) / 2, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0); return c;
  }
  // Gives back the room a very large picture needed
  dropIcon(s) { const S2 = s * (s > 700 ? 2 : 3), gl = this.gl, B = this._bt && this._bt[S2]; if (B) { gl.deleteTexture(B.a); gl.deleteTexture(B.n); gl.deleteFramebuffer(B.f); delete this._bt[S2]; if (this.bakeT === B) this.bakeT = null; } if (this._ic && this._ic.s === s) { for (const t of this._ic.t) gl.deleteTexture(t); gl.deleteFramebuffer(this._ic.f); this._ic = null; } }
  setParticleTexture(canvas) { const gl = this.gl, t = this.ptex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }

  // ---- size
  resize(cw, ch, dpr, scale, viewH) {
    const gl = this.gl; this.canvas.width = Math.round(cw * dpr); this.canvas.height = Math.round(ch * dpr);
    const w = Math.max(320, Math.round(this.canvas.width * scale)) & ~1, h = Math.max(180, Math.round(this.canvas.height * scale)) & ~1; this.viewH = viewH; this.viewW = viewH * cw / ch;
    if (this.w === w && this.h === h) return; this.w = w; this.h = h;
    if (this.g) for (const t of this.g.t) gl.deleteTexture(t); if (this.g) for (const f of this.g.f) { if (f.d) gl.deleteRenderbuffer(f.d); gl.deleteFramebuffer(f); }
    const T = (W, H2, hdr, f = gl.LINEAR) => hdr && this.hdr ? this.tex(W, H2, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, f) : this.tex(W, H2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f);
    const g = this.g = { t: [], f: [] }, F = (tx, d, W, H2) => { const f = this.fbo(tx, d, W, H2); g.f.push(f); g.t.push(...tx); return f; };
    g.al = T(w, h, 0); g.nr = T(w, h, 0); g.gf = F([g.al, g.nr], true, w, h); const ls = this.quality > 1 ? 1 : this.quality ? .66 : .5; g.lw = Math.round(w * ls); g.lh = Math.round(h * ls); g.li = T(g.lw, g.lh, 1); g.lf = F([g.li]); g.sc = T(w, h, 1); g.sf = F([g.sc]);
    if (this.hdr && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.hdr = false; this.w = 0; return this.resize(cw, ch, dpr, scale, viewH); }
    g.b = []; let bw = w >> 1, bh = h >> 1; for (let i = 0; i < 5; i++) { bw = Math.max(4, bw >> 1); bh = Math.max(4, bh >> 1); const t = T(bw, bh, 1); g.b.push({ t, w: bw, h: bh, f: F([t]) }); }
  }
  setCam(x, y) { this.cam = [x, y, 2 / this.viewW, 2 / this.viewH]; }
  begin() { for (const b of [this.low, this.mid, this.high, this.part, this.lights]) b.reset(); this.objs.length = 0; }
  inst(b) { const gl = this.gl; if (!b.n) return; gl.bindVertexArray(this.ivao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n * FLOATS), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); }

  drawChunks(m) { // merges neighbouring visible chunks into one draw call
    const gl = this.gl, [x, y] = this.cam, hw = this.viewW / 2 + 70, hh = this.viewH / 2 + 70; gl.bindVertexArray(m.vao); let st = -1, n = 0;
    for (const [cx, cy, a, c] of m.ch) { const vis = c && cx < x + hw && cx + m.cs > x - hw && cy < y + hh && cy + m.cs > y - hh; if (vis) { if (st < 0) st = a; n += c; } else if (st >= 0 && c) { gl.drawArrays(gl.TRIANGLES, st, n); st = -1; n = 0; } } if (st >= 0) gl.drawArrays(gl.TRIANGLES, st, n);
  }
  // Marks on the ground wash out: the heaviest are gone in about six seconds, a splash in two or three
  flushStamps(t) {
    const gl = this.gl, n = this.stamps.n; if (n) this.decT = t; if (!(t >= this.decA)) this.decA = t; if (t - this.decA > .1) { const k = Math.min(255, Math.round((t - this.decA) * 42)) / 255; this.decA = t; if (t - this.decT < 7) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.decF); gl.viewport(0, 0, this.decSize, this.decSize); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFunc(gl.ONE, gl.ONE); this.use('fade', { uGoo: [k, k, k, 0] }); this.full(); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); } }
    if (!n) return; gl.bindFramebuffer(gl.FRAMEBUFFER, this.decF); gl.viewport(0, 0, this.decSize, this.decSize); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.bindTex(0, this.ptex); this.use('stamp', { uTex: 0, uMap: this.map4 }); this.inst(this.stamps); this.stamps.reset(); gl.disable(gl.BLEND);
  }
  render(t, rows) {
    const gl = this.gl, g = this.g, e = this.env, cam = this.cam, inv = this.hdr ? 1 : 4; if (this.lost || !g || !this.world) return;
    this.flushStamps(t);
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.gf); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    // ground
    gl.disable(gl.DEPTH_TEST); this.bindTex(0, this.matC, 1); this.bindTex(1, this.matN, 1); this.bindTex(2, this.splat); this.bindTex(3, this.ao); this.bindTex(4, this.decal);
    this.use('ground', { uCam: cam, uMatC: 0, uMatN: 1, uSplat: 2, uAO: 3, uDecal: 4, uLay: this.lay4, uMap: this.map4, uWet: e.wet, uT: t, uGoo: e.goo, uSea: e.sea || 0, uSeaC: e.seaC || [1, 1, 1] }); this.full();
    // things lying on the floor and characters
    const sprites = (b) => { if (!b.n) return; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); this.bindTex(0, this.atA, 1); this.bindTex(1, this.atN, 1); this.use('sprite', { uCam: cam, uA: 0, uN: 1 }); this.inst(b); gl.disable(gl.BLEND); };
    const solid = () => { gl.enable(gl.DEPTH_TEST); this.bindTex(0, this.matC, 1); this.bindTex(1, this.matN, 1); return this.use('mesh', { uCam: cam, uMatC: 0, uMatN: 1, uObj: [0, 0, 0, 1], uObjZ: 0, uTint: [1, 1, 1, 1] }); };
    if (this.floor) { solid(); this.drawChunks(this.floor); gl.disable(gl.DEPTH_TEST); }
    sprites(this.low);
    const mu = solid();
    this.drawChunks(this.world);
    for (const o of this.objs) { gl.uniform4f(mu.uObj, o.x, o.y, o.r, o.s); gl.uniform1f(mu.uObjZ, o.z); gl.uniform4f(mu.uTint, o.c[0], o.c[1], o.c[2], 1); gl.bindVertexArray(o.m.vao); gl.drawArrays(gl.TRIANGLES, 0, o.m.n); }
    gl.disable(gl.DEPTH_TEST); sprites(this.mid); 
    if (this.tall) { solid(); this.drawChunks(this.tall); gl.disable(gl.DEPTH_TEST); }
    sprites(this.high);
    // lights
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.lf); gl.viewport(0, 0, g.lw, g.lh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (rows) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RAYS, Math.min(rows, ROWS), gl.RG, gl.FLOAT, this.shData); }
    if (this.lights.n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.bindTex(0, g.al); this.bindTex(1, g.nr); this.bindTex(2, this.shTex); this.use('light', { uAl: 0, uNr: 1, uSh: 2, uCam: cam, uRes: [g.lw, g.lh], uHalf: 1 / inv, uTaps: this.quality > 1 ? 5 : this.quality ? 4 : 3 }); this.inst(this.lights); gl.disable(gl.BLEND); }
    // combine
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.sf); gl.viewport(0, 0, this.w, this.h); this.bindTex(0, g.al); this.bindTex(1, g.nr); this.bindTex(2, g.li);
    this.use('comp', { uAl: 0, uNr: 1, uLi: 2, uCam: cam, uAmb: e.amb, uMoon: e.moon, uFogC: e.fogC, uFog: e.fog, uT: t, uInv: inv, uFlash: this.fx.flash }); this.full();
    if (this.part.n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.bindTex(0, this.ptex); this.bindTex(1, g.li); this.use('part', { uCam: cam, uTex: 0, uLi: 1, uAmb: e.amb, uInv: inv }); this.inst(this.part); gl.disable(gl.BLEND); }
    // bloom
    let src = g.sc, sw = this.w, sh = this.h; const nb = this.quality ? 5 : 4;
    for (let i = 0; i < nb; i++) { const b = g.b[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); this.bindTex(0, src); this.use('down', { uS: 0, uPx: [1 / sw, 1 / sh], uTh: i ? 0 : .62 }); this.full(); src = b.t; sw = b.w; sh = b.h; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = nb - 1; i > 0; i--) { const a = g.b[i], b = g.b[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); this.bindTex(0, a.t); this.use('up', { uS: 0, uPx: [.5 / a.w, .5 / a.h], uK: .8 }); this.full(); }
    gl.disable(gl.BLEND);
    // screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); this.bindTex(0, g.sc); this.bindTex(1, g.b[0].t); const f = this.fx;
    this.use('final', { uS: 0, uB: 1, uPx: [1 / this.w, 1 / this.h], uT: t % 100, uHurt: clamp(f.hurt, 0, 1), uExp: e.exp * (this.bright || 1), uAb: f.ab, uGrade: e.grade, uShock: f.shock }); this.full();
  }
}
const SAMP = new Set(['uC', 'uH', 'uMatC', 'uMatN', 'uSplat', 'uAO', 'uDecal', 'uA', 'uN', 'uAl', 'uNr', 'uSh', 'uLi', 'uTex', 'uS', 'uB']);
