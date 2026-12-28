// Email accounts and the online copy of the save, over Firebase's plain web API (no library to load).
// The save on the device always comes first. The online copy follows it, and is never overwritten blindly.
import { FIREBASE } from './config.js';
import * as It from './items.js';
const KEY = 'dead-sector-account-1', AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:', API = 'https://firestore.googleapis.com/v1/', DOCS = `projects/${FIREBASE.projectId}/databases/(default)/documents`, DOC = API + DOCS + '/saves/';
export const ready = !!(FIREBASE.apiKey && FIREBASE.projectId) && !globalThis.claude;
// me: uid, email, rt (sign-in token), base (version of the online copy we last saw), at (save time it held), sent (save time last sent)
export let me = null, status = 'off', other = null;
export const on = { change() { }, take() { }, clash() { }, free: () => true, menu: () => true };
let tok = null, exp = 0, timer = 0, busy = null, again = false;
const keep = () => { try { if (me) localStorage.setItem(KEY, JSON.stringify(me)); else localStorage.removeItem(KEY); } catch (e) { /* storage can be blocked */ } };
const set = (s) => { status = s; on.change(); };
const SAY = { EMAIL_EXISTS: 'That email already has an account. Log in instead.', INVALID_EMAIL: 'That email does not look right.', MISSING_EMAIL: 'Type your email first.', MISSING_PASSWORD: 'Type your password.', INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.', INVALID_PASSWORD: 'Wrong email or password.', EMAIL_NOT_FOUND: 'Wrong email or password.', WEAK_PASSWORD: 'Use at least 6 characters for the password.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Pick a stronger password.', USER_DISABLED: 'This account has been turned off.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Log out and in again first, then delete.', NET: 'No connection. Try again in a moment.' };
class Bad extends Error { constructor(code, http, stat) { super(SAY[code] || 'That did not work. Try again in a moment.'); this.code = code; this.http = http; this.stat = stat; } }
async function call(url, o = {}) {
  let r; try { r = await fetch(url, { ...o, signal: o.keepalive ? undefined : AbortSignal.timeout(15000) }); } catch (e) { throw new Bad('NET', 0); }
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = j.error || {}; throw new Bad(String(e.message || '').split(' ')[0], r.status, e.status); } return j;
}
const post = (what, body) => call(AUTH + what + '?key=' + FIREBASE.apiKey, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
async function token() {
  if (tok && Date.now() < exp) return tok;
  const who = me; try { const j = await call('https://securetoken.googleapis.com/v1/token?key=' + FIREBASE.apiKey, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: who.rt }) }); if (me !== who) throw new Bad('GONE', 0); tok = j.id_token; exp = Date.now() + (j.expires_in - 120) * 1000; me.rt = j.refresh_token; keep(); return tok; } catch (e) { if (/TOKEN|USER/.test(e.code)) e.expired = 1; throw e; }
}

// ---------------------------------------------------------------- account
async function enter(what, email, pw) { const j = await post(what, { email: email.trim(), password: pw, returnSecureToken: true }); tok = j.idToken; exp = Date.now() + (j.expiresIn - 120) * 1000; const old = me; me = { uid: j.localId, email: j.email, rt: j.refreshToken, base: null, at: 0, sent: 0 }; if (old && old.uid === me.uid) { me.base = old.base; me.at = old.at; me.sent = old.sent; } other = null; keep(); await sync(); }
export const signUp = (e, p) => enter('signUp', e, p), logIn = (e, p) => enter('signInWithPassword', e, p);
export const forgot = (email) => post('sendOobCode', { requestType: 'PASSWORD_RESET', email: email.trim() }).catch((e) => { if (e.code !== 'EMAIL_NOT_FOUND') throw e; });
const drop = () => { clearTimeout(timer); me = tok = other = null; keep(); set('off'); };
export async function logOut() { if (!other) await sync(); drop(); }
export async function erase() { const t = await token(), u = me.uid; clearTimeout(timer); await post('delete', { idToken: t }); await call(API + DOCS + '/scores/' + u, { method: 'DELETE', headers: { authorization: 'Bearer ' + t } }).catch(() => { }); await call(DOC + u, { method: 'DELETE', headers: { authorization: 'Bearer ' + t } }).catch(() => { }); drop(); }

// ---------------------------------------------------------------- the online copy
async function read() { try { const d = await call(DOC + me.uid, { headers: { authorization: 'Bearer ' + await token() } }), f = d.fields || {}; return { u: d.updateTime, t: +((f.t || {}).integerValue || 0), s: (f.s || {}).stringValue || '' }; } catch (e) { if (e.http === 404) return null; throw e; } }
async function write(base, quick) {
  const who = me, t = It.save.t, txt = JSON.stringify(It.save), body = JSON.stringify({ writes: [{ update: { name: DOCS + '/saves/' + who.uid, fields: { t: { integerValue: String(t) }, s: { stringValue: txt } } }, currentDocument: base ? { updateTime: base } : { exists: false } }] }), a = quick ? tok : await token(); who.sent = t; keep();
  const d = await call(API + DOCS + ':commit', { method: 'POST', headers: { authorization: 'Bearer ' + a, 'content-type': 'application/json' }, body, keepalive: !!quick && body.length < 6e4 }); if (me !== who) return; who.base = d.writeResults[0].updateTime; who.at = t; keep();
}
const lost = (e) => /FAILED_PRECONDITION|ABORTED|ALREADY_EXISTS|NOT_FOUND/.test(e.stat);
async function step() {
  const dirty = It.save.t !== me.at; if (me.base && dirty) { try { return await write(me.base); } catch (e) { if (!lost(e)) throw e; } }
  const R = await read(); if (!me) return; if (!R) return write(null);
  if (R.u === me.base) return dirty ? write(R.u) : undefined;
  if (R.t === It.save.t) { me.base = R.u; me.at = R.t; return keep(); }
  const s = It.parseSave(R.s); if (!s || R.t === me.sent) return write(R.u); // our own last upload, whose answer never came back
  if (!on.menu()) { again = 'menu'; return; }
  if (!me.base && !It.save.st.runs || It.save.t === me.at) return take(R, s);
  if (!s.st.runs && It.save.st.runs) return write(R.u); // nothing played online yet
  other = { R, s }; on.clash();
}
function take(R, s) { me.base = R.u; me.at = R.t; keep(); It.adopt(s, R.t); on.take(); }
export function sync() {
  if (!ready || !me || other) return Promise.resolve(); if (busy) { again = again || 1; return busy; } clearTimeout(timer); again = false; set('saving');
  return busy = step().then(() => { if (me) set(other ? 'clash' : 'on'); }, (e) => { if (!me) return; if (e.expired) set('expired'); else { set('offline'); timer = setTimeout(sync, 30000); } }).then(() => { busy = null; if (again === 1 && me) { again = false; return sync(); } });
}
export function choose(mine) { const o = other; other = null; if (!o || !me) return; if (mine) { me.base = o.R.u; me.at = 0; keep(); } else take(o.R, o.s); return sync(); }
// ---------------------------------------------------------------- the leaderboard
// One line per player: a made-up name, their soldier and their best numbers. Never the email. 'off' means the new rules are not in Firebase yet
const BOSS = ['foreman', 'antler', 'choir', 'dredger', 'undertow', 'surgeon', 'ironclad'], LINE = DOCS + '/scores/'; let shown = {};
export const NAME = /^[A-Za-z0-9 _-]{3,14}$/;
const line = () => { const s = It.save, L = s.lb, m = It.man(), o = {}, put = (k, v, lo, hi) => { if (v >= lo && v <= hi) o[k] = { integerValue: String(Math.round(v)) }; }; if (!L || !s.nick || !NAME.test(s.nick)) return null; put('w', L.w, 1, 999); put('r', L.r, 900, 360000); for (const k of BOSS) put(k, L.b[k], 60, 60000); if (!Object.keys(o).length) return null; return { n: { stringValue: s.nick }, c: { stringValue: m.cls }, l: { integerValue: String(m.lvl) }, ...o }; };
const denied = (e) => { if (e.http === 403) e.off = 1; throw e; };
export async function sendScore() {
  if (!ready || !me || other) return; const f = line(), txt = f && JSON.stringify(f), who = me; if (!f || who.sc === txt) return;
  await call(API + LINE + who.uid, { method: 'PATCH', headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json' }, body: JSON.stringify({ fields: f }) }).catch(denied); if (me === who) { me.sc = txt; keep(); shown = {}; }
}
export async function dropScore() { await call(API + LINE + me.uid, { method: 'DELETE', headers: { authorization: 'Bearer ' + await token() } }).catch(denied); me.sc = ''; keep(); shown = {}; }
// The best lines for one column, kept for a minute so looking around costs nothing
export async function board(col) {
  const c = shown[col]; if (c && Date.now() - c.at < 60000) return c.L; const D = await call(API + DOCS + ':runQuery', { method: 'POST', headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: col }, direction: col === 'w' ? 'DESCENDING' : 'ASCENDING' }], limit: 25 } }) }).catch(denied);
  const L = (Array.isArray(D) ? D : []).filter((q) => q.document).map(({ document: d }) => { const f = d.fields || {}, n = (k) => +((f[k] || {}).integerValue || 0); return { me: d.name.endsWith('/' + me.uid), n: String((f.n || {}).stringValue || '').slice(0, 14), c: (f.c || {}).stringValue, l: n('l'), v: n(col) }; }); shown[col] = { at: Date.now(), L }; return L;
}
// The game is being hidden or closed: send what we have right now, without waiting for anything
export function flush() { if (!ready || !me || other || busy || !me.base || !tok || Date.now() > exp || It.save.t === me.at) return; clearTimeout(timer); const who = me; busy = write(me.base, 1).catch(() => { }).then(() => { busy = null; if (me === who) set(me.at === It.save.t ? 'on' : 'offline'); }); }
export function start() {
  if (!ready) return; try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* not signed in */ } if (me && !me.rt) me = null;
  It.onStore.f = () => { if (!me || !on.free()) return; clearTimeout(timer); timer = setTimeout(sync, 1500); }; addEventListener('online', () => on.free() && sync()); return sync();
}
