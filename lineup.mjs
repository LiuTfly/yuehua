// The 09:00 Beijing issue and its order are shared with the public daily digest.
export const start = '2026-12-19';
export const issue = (ms = Date.now()) => new Date(Math.max(Date.parse(start), ms - 3600000)).toISOString().slice(0,10);
const libraryOnly = new Set(["pearl","pochacco","iris","morning","haiqin","purin","yun","cinnamoroll","ink","shin","fengling","kuromi","crane","blade","sanrio","vinyl","gold","frost","spirit1","spirit2","cartoon1"]);
const rank = ["dusk","sapphire","fox","rouge","nocturne","peony","onyx","whale","heart","muse","violin","ribbon","lantern","branch","azure","swan"];
const order = id => rank.includes(id) ? rank.indexOf(id) : rank.length;
export const retired = id => id === 'cartoon2' || id.startsWith('dream-');
/** @template {{id:string,day:string}} T
 * @param {T[]} items @param {string} day */
export function lineup(items, day) {
  const n = Math.max(0, Math.round((Date.parse(day) - Date.parse(start)) / 86400000));
  const all = [...new Map(items.filter(e => !retired(e.id) && e.day <= day).map(e => [e.id,e])).values()]
    .sort((a,b) => b.day.localeCompare(a.day) || order(a.id) - order(b.id) || (a.id<b.id?-1:a.id>b.id?1:0));
  const eligible = all.filter(e => !libraryOnly.has(e.id));
  const current = eligible.filter(e => e.day === day).slice(0,12);
  const earlier = eligible.filter(e => e.day < day);
  // Spread new pictures through a single list. Select returning pictures without sectioning by topic.
  let state = (n + 17) * 2654435761 >>> 0;
  for (let i = earlier.length - 1; i > 0; i--) {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    const k = Math.floor((state / 4294967296) * (i+1));
    [earlier[i],earlier[k]] = [earlier[k],earlier[i]];
  }
  const size = Math.min(12,eligible.length);
  const group = [];
  let next = 0, past = 0;
  for (let i = 0; i < size; i++) {
    const fresh = next < current.length && i === Math.floor(next * size / current.length);
    group.push(fresh ? current[next++] : earlier[past++]);
  }
  return {all, group, heroes:group.slice(0,5)};
}
