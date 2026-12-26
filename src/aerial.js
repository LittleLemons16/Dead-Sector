// Builds a mission's real map away from the screen, so the menu stays smooth while its picture is made.
import { makeMap } from './map.js';
export function survey(c) {
  const m = makeMap(c.theme, c.seed, 7, c.type === 'escort', !!c.sm, c.place), P = (p) => [p[0], p[1]];
  return { key: c.key, theme: c.theme, look: c.place ? { mats: m.th.mats, rocky: m.th.rocky, sea: m.th.seaC, top: m.th.topCol } : null, tw: m.tw, th: m.tH, v: Float32Array.from(m.stat.v), g: m.g, t: m.t, start: P(m.start), exit: P(m.exit), sites: m.sites.map(P), lights: m.lights.filter((l) => !l.off).map((l) => [l.x, l.y, l.r, ...l.c]), fires: (m.fires || []).map((f) => [f.x, f.y]) };
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = (e) => { try { const s = survey(e.data); postMessage(s, [s.v.buffer]); } catch (x) { postMessage({ key: e.data.key, bad: 1 }); } };
