// The 09:00 Beijing issue and its order are shared with the public daily digest.
export const DAILY_COUNT = 20;
export const start = '2026-12-19';
export const issue = (ms = Date.now()) => new Date(Math.max(Date.parse(start), ms - 3600000)).toISOString().slice(0,10);
const libraryOnly = new Set(["dusk","sapphire","fox","rouge","nocturne","peony","onyx","whale","heart","muse","violin","ribbon","pearl","pochacco","iris","morning","haiqin","purin","yun","cinnamoroll","ink","shin","fengling","kuromi","crane","blade","sanrio","vinyl","gold","frost","spirit1","spirit2","cartoon1"]);
const rank = ["eclipse","apex","pool","abyss","couture","noir","bloom","lily","shadow","zip","garnet","velvet","mirror","hourglass","inkfish","frame","censer","runway","encore","moth","mask","cameo","mare","wisteria","branch","glasswing","lantern","latte","silkroad","balcony","azure","hush","compass","plum","snowveil","cloud","swan","lace","cameofox","orbit"];
const order = id => rank.includes(id) ? rank.indexOf(id) : rank.length;
export const retired = id => id === 'cartoon2' || id.startsWith('dream-');
/** @template {{id:string,day:string}} T
 * @param {T[]} items @param {string} day */
export function lineup(items, day) {
  const n = Math.max(0, Math.round((Date.parse(day) - Date.parse(start)) / 86400000));
  const all = [...new Map(items.filter(e => !retired(e.id) && e.day <= day).map(e => [e.id,e])).values()]
    .sort((a,b) => b.day.localeCompare(a.day) || order(a.id) - order(b.id) || (a.id<b.id?-1:a.id>b.id?1:0));
  const eligible = all.filter(e => !libraryOnly.has(e.id));
  // Prefer the least recently shown work when a day has fewer than 20 new pairs.
  // Replay by publication date, with reproducible tie breaking on both sites.
  function shuffle(list, seed) {
    let state = (seed + 17) * 2654435761 >>> 0;
    for (let i = list.length - 1; i > 0; i--) {
      state = (Math.imul(state,1664525) + 1013904223) >>> 0;
      const k = Math.floor((state / 4294967296) * (i+1));
      [list[i],list[k]] = [list[k],list[i]];
    }
    return list;
  }
  const releases = new Map();
  for (const e of eligible) {
    if (!releases.has(e.day)) releases.set(e.day,[]);
    releases.get(e.day).push(e);
  }
  let group = [];
  const past = [], recent = new Map();
  for (let index = 0; index <= n; index++) {
    const date = new Date(Date.parse(start) + index * 86400000).toISOString().slice(0,10);
    const fresh = releases.get(date) || [];
    group = fresh.slice(0,DAILY_COUNT);
    if (group.length < DAILY_COUNT) {
      const older = shuffle(past.slice(), index)
        .sort((a,b) => (recent.get(a.id) ?? -1) - (recent.get(b.id) ?? -1));
      group.push(...older.slice(0,DAILY_COUNT-group.length));
    }
    if (index > 1) shuffle(group,index + 38);
    for (const e of group) recent.set(e.id,index);
    past.push(...fresh);
  }
  return {all, group, heroes:group.slice(0,5)};
}
