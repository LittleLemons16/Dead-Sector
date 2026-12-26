// Co-op rooms: phones connect straight to each other. A small matchmaking service only introduces them.
import { COOP } from './config.js';
const PRE = 'dead-sector-room-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rid = (n) => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map((v) => ABC[v % ABC.length]).join(''); };
export const can = !!COOP.ws && typeof RTCPeerConnection !== 'undefined' && !globalThis.claude, MAX = 4;
// role: host, guest or null. peers: everyone we have a line to, by their player number (the host is 0).
export const Room = { role: null, code: '', me: 0, peers: new Map(), state: 'off', on: { change() { }, msg() { }, fast() { }, join() { }, left() { }, lost() { } } };
let ws = null, id = '', tok = '', beat = 0, again = 0, by = new Map(), next = 1, gen = 0;
const url = () => `${COOP.ws}?key=peerjs&id=${encodeURIComponent(id)}&token=${tok}&version=1.5.4`;
const sig = (type, dst, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); };
function socket(g, ready, fail) {
  let s; try { s = ws = new WebSocket(url()); } catch (e) { return fail('net'); }
  s.onmessage = (e) => { if (g !== gen) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type === 'OPEN') { clearInterval(beat); beat = setInterval(() => sig('HEARTBEAT'), 5000); ready && ready(); ready = null; } else if (m.type === 'ID-TAKEN') fail('taken'); else if (m.type === 'ERROR' || m.type === 'INVALID-KEY') fail('net'); else heard(m, fail); };
  s.onclose = () => { if (g !== gen) return; if (ready) return fail('net'); if (Room.role === 'host') { clearTimeout(again); again = setTimeout(() => { if (g === gen) socket(g, () => { }, () => { }); }, 4000); } };
}
function heard(m, fail) {
  const P = m.payload || {}; if (Room.role === 'host') {
    if (m.type === 'OFFER') { if (Room.peers.size >= MAX - 1) return sig('ANSWER', m.src, { full: 1 }); const c = line(m.src, next++); c.pc.ondatachannel = (e) => wire(c, e.channel); c.pc.setRemoteDescription(P.sdp).then(() => { drain(c); return c.pc.createAnswer(); }).then((a) => c.pc.setLocalDescription(a)).then(() => sig('ANSWER', m.src, { sdp: c.pc.localDescription })).catch(() => drop(c)); return; }
  } else if (m.type === 'EXPIRE') return fail('none'); const c = by.get(m.src); if (!c) return;
  if (m.type === 'ANSWER') { if (P.full) return fail('full'); c.pc.setRemoteDescription(P.sdp).then(() => drain(c)).catch(() => fail('net')); } else if (m.type === 'CANDIDATE' && P.c) { if (c.pc.remoteDescription) c.pc.addIceCandidate(P.c).catch(() => { }); else c.q.push(P.c); }
}
const drain = (c) => { for (const q of c.q.splice(0)) c.pc.addIceCandidate(q).catch(() => { }); };
function line(who, pid) {
  const c = { who, pid, pc: new RTCPeerConnection({ iceServers: COOP.ice }), q: [], r: null, u: null, up: 0 }; by.set(who, c); c.pc.onicecandidate = (e) => e.candidate && sig('CANDIDATE', who, { c: e.candidate });
  c.pc.onconnectionstatechange = () => { const s = c.pc.connectionState; clearTimeout(c.dt); if (s === 'failed' || s === 'closed') drop(c); else if (s === 'disconnected') c.dt = setTimeout(() => drop(c), 9000); }; return c;
}
function wire(c, ch) {
  ch.binaryType = 'arraybuffer'; c[ch.label] = ch; const open = () => { if (c.up || !c.r || !c.u || c.r.readyState !== 'open' || c.u.readyState !== 'open') return; c.up = 1; Room.peers.set(c.pid, c); if (Room.role === 'guest' && Room.up) Room.up(); Room.on.join(c.pid); };
  ch.onopen = open; ch.onclose = () => drop(c); ch.onmessage = (e) => { if (ch.label === 'r') { let m; try { m = JSON.parse(e.data); } catch (x) { return; } Room.on.msg(c.pid, m); } else Room.on.fast(c.pid, e.data); }; open();
}
function drop(c) { if (c.gone) return; c.gone = 1; clearTimeout(c.dt); by.delete(c.who); try { c.pc.close(); } catch (e) { /* closed */ } const had = Room.peers.get(c.pid) === c; if (had) Room.peers.delete(c.pid); if (!had) return; if (Room.role === 'host') Room.on.left(c.pid); else if (Room.role === 'guest') { leave(); Room.on.lost(); } }
export function leave() { gen++; clearInterval(beat); clearTimeout(again); const L = [...by.values()]; Room.role = null; Room.code = ''; Room.me = 0; Room.state = 'off'; Room.peers.clear(); by.clear(); for (const c of L) { c.gone = 1; try { c.pc.close(); } catch (e) { /* closed */ } } if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(); } catch (e) { /* closed */ } ws = null; } Room.on.change(); }
export function host() {
  leave(); const g = gen; Room.role = 'host'; Room.state = 'busy'; Room.on.change(); let n = 0; return new Promise((ok, no) => { const go = () => { Room.code = rid(5); id = PRE + Room.code; tok = rid(10); socket(g, () => { Room.state = 'on'; Room.on.change(); ok(Room.code); }, (w) => { if (g !== gen) return; if (w === 'taken' && n++ < 4) return go(); leave(); no(new Error('Could not reach the co-op service. Check your connection and try again.')); }); }; go(); });
}
export function join(code) {
  leave(); const g = gen; code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); Room.role = 'guest'; Room.code = code; Room.state = 'busy'; id = PRE + 'g-' + rid(12); tok = rid(10); Room.on.change();
  return new Promise((ok, no) => {
    let done = 0; const SAY = { none: 'No room with that code. Check it with your friend.', full: 'That room is full.', net: 'Could not reach the co-op service. Check your connection and try again.', slow: 'Could not connect to that room. Try again, or put both phones on Wi-Fi.' }, fail = (w) => { if (done || g !== gen) return; done = 1; clearTimeout(t); leave(); no(new Error(SAY[w] || SAY.net)); }; const t = setTimeout(() => fail('slow'), 20000);
    socket(g, () => { const c = line(PRE + code, 0); wire(c, c.pc.createDataChannel('r')); wire(c, c.pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); Room.up = () => { if (done) return; done = 1; clearTimeout(t); Room.state = 'on'; Room.on.change(); ok(); }; c.pc.createOffer().then((o) => c.pc.setLocalDescription(o)).then(() => sig('OFFER', c.who, { sdp: c.pc.localDescription })).catch(() => fail('net')); }, fail);
  });
}
// to: a player number, or null for everyone
export const send = (to, m) => { const s = JSON.stringify(m); for (const [p, c] of Room.peers) if ((to === null || p === to) && c.r.readyState === 'open') try { c.r.send(s); } catch (e) { /* closing */ } };
export const fast = (to, b) => { for (const [p, c] of Room.peers) if ((to === null || p === to) && c.u.readyState === 'open' && c.u.bufferedAmount < 60000) try { c.u.send(b); } catch (e) { /* closing */ } };
export const kick = (p) => { const c = Room.peers.get(p); if (c) drop(c); };
