// Beijing 09:00 is 01:00 UTC. A single date rule drives the gallery and the digest.
export const start = '2026-12-19';
export const issue = (ms = Date.now()) => new Date(Math.max(Date.parse(start), ms - 3600000)).toISOString().slice(0,10);
const libraryOnly = new Set(['gold','frost','spirit1','spirit2','cartoon1']);
const rank = ["haiqin","purin","yun","cinnamoroll","ink","shin","fengling","kuromi","crane","blade","sanrio","vinyl","pearl","pochacco","iris","morning"];
const order = id => rank.includes(id) ? rank.indexOf(id) : rank.length;
export const retired = id => id === 'cartoon2' || id.startsWith('dream-');
const rotate = (list,n) => {
  if (!list.length) return [];
  const off = n % list.length;
  return list.slice(off).concat(list.slice(0,off));
};
/** @template {{id:string,day:string,tag:string}} T
 * @param {T[]} items @param {string} day */
export function lineup(items, day) {
  const n = Math.max(0, Math.round((Date.parse(day) - Date.parse(start)) / 86400000));
  const all = [...new Map(items.filter(e => !retired(e.id) && e.day <= day).map(e => [e.id,e])).values()]
    .sort((a,b) => b.day.localeCompare(a.day) || order(a.id) - order(b.id) || a.id.localeCompare(b.id));
  const eligible = all.filter(e => !libraryOnly.has(e.id));
  const group = eligible.filter(e => e.day === day).slice(0,12);
  const older = eligible.filter(e => e.day !== day);
  // Even if creation is unavailable, mix the styles and rotate the first image.
  const tags = rotate([...new Set(older.map(e => e.tag))],n);
  const queues = tags.map((tag,i) => rotate(older.filter(e => e.tag === tag), n + i * 2));
  const represented = new Set(group.map(e => e.tag));
  for (const bucket of queues) {
    if (group.length < 12 && !represented.has(bucket[0].tag)) group.push(bucket.shift());
  }
  while (group.length < 12 && queues.some(q => q.length)) {
    for (const bucket of queues) if (bucket.length && group.length < 12) group.push(bucket.shift());
  }
  return {all, group, heroes:group.slice(0,5)};
}

