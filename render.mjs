import { cp, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { DAILY_COUNT, start, issue, lineup, retired } from './lineup.mjs';

const out = '_output';
const budget = 950_000_000; // Leave room for the Pages artifact and file headers.
const featured = ["eclipse","apex","pool","abyss","couture","noir","bloom","lily","shadow","zip","garnet","velvet","mirror","hourglass","inkfish","frame","censer","runway","encore","moth","orbit","cameo","mare","wisteria","glasswing","latte","mask","silkroad","balcony","hush","compass","plum","snowveil","cloud","lace","cameofox","dusk","sapphire","fox","rouge","nocturne","peony","onyx","whale","heart","muse","violin","ribbon","lantern","branch","azure","swan","pearl","pochacco","iris","morning","haiqin","purin","yun","cinnamoroll","ink","shin","fengling","kuromi","crane","blade","sanrio","vinyl","gold","frost","spirit1","spirit2","cartoon1"];
const devices = {
  phone: { width: 2200, height: 4780, thumb: 400 },
  desktop: { width: 3840, height: 2160, thumb: 720 }
};
const dayMs = 86_400_000;
// Limit peak memory on a runner. There is only one active 4K encode at a time.
sharp.concurrency(2);
sharp.cache({ memory: 64, files: 16, items: 48 });

async function diskBytes(root) {
  let size = 0;
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) size += await diskBytes(path);
    else if (entry.isFile()) size += (await stat(path)).size;
    else throw Error('Unsupported entry in the public output directory');
  }
  return size;
}

async function prepare(id, device) {
  const { width, height, thumb } = devices[device];
  const source = join('web', 'art', id, device + '.jpg');
  const original = sharp(source, { failOn: 'warning', limitInputPixels: 100000000 });
  const image = await original.autoOrient()
    .resize({ width, height, fit: 'cover', position: 'centre', kernel: sharp.kernel.lanczos3 })
    .flatten({ background: '#ffffff' }).toColourspace('srgb')
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4', progressive: true })
    .toBuffer();
  const preview = await sharp(image)
    .resize({ width: thumb, kernel: sharp.kernel.lanczos3 })
    .webp({ quality: 85, effort: 4 }).toBuffer();
  return { image, preview };
}

async function verify(path, format, width, height) {
  const meta = await sharp(path).metadata();
  if (meta.format !== format || meta.width !== width || meta.height !== height)
    throw Error('Incorrect output dimensions or format for ' + path);
}

const items = JSON.parse(await readFile('web/gallery.json', 'utf8')).items.filter(e => e.day <= issue());
if (!Array.isArray(items) || items.some(item => typeof item?.id !== 'string' ||
    !/^[a-z0-9-]{3,50}$/.test(item.id) || retired(item.id))) {
  throw Error('Invalid or reserved gallery id');
}
const known = new Set(items.map(item => item.id));
if (known.size !== items.length) throw Error('Duplicate gallery id');
const daily = {};
for (let t = Date.parse(start); t <= Date.parse(issue()); t += dayMs) {
  const date = new Date(t).toISOString().slice(0,10);
  daily[date] = lineup(items, date).group.map(e => e.id);
  if (daily[date].length !== DAILY_COUNT || new Set(daily[date]).size !== DAILY_COUNT)
    throw Error('Incomplete daily selection for ' + date);
}
const queue = new Set([...featured, ...daily[issue()], ...items.slice(0,80).map(e => e.id)]);

// Mirrors live in fresh build output, while the original local archive stays untouched.
await cp('web', out, { recursive: true, filter: path => {
  const parts = path.split(/[\\/]/);
  return parts[1] !== 'art' || !parts[2] || known.has(parts[2]);
} });
let used = await diskBytes(out);
if (used >= budget) throw Error('The source archive itself has reached its Pages storage budget.');
const direct = [];
for (const id of queue) {
  const batch = [];
  for (const device of Object.keys(devices)) {
    const { image, preview } = await prepare(id, device);
    const { width, height, thumb } = devices[device];
    batch.push([join(out, 'files', id, device + '.jpg'), image, 'jpeg', width, height]);
    batch.push([join(out, 'thumbs', id, device + '.webp'), preview, 'webp', thumb, Math.round(thumb * height / width)]);
  }
  const bytes = batch.reduce((sum, [, data]) => sum + data.length, 0);
  if (used + bytes + 16384 > budget) {
    if (featured.includes(id)) throw Error('Not enough storage for the required daily and featured pairs');
    console.warn('::warning::Storage budget reached. Older originals are retained without extra 4K exports.');
    break;
  }
  await mkdir(join(out, 'files', id), { recursive: true });
  await mkdir(join(out, 'thumbs', id), { recursive: true });
  for (const [path, data, format, width, height] of batch) {
    await writeFile(path, data);
    await verify(path, format, width, height);
  }
  used += bytes;
  direct.push(id);
  console.log('Verified', id, '2200x4780 + 3840x2160 with WebP previews,', bytes, 'bytes');
}
await writeFile(join(out, 'gallery.json'), JSON.stringify({ items, direct }) + '\n');
await writeFile(join(out, 'daily.json'), JSON.stringify(daily) + '\n');
const total = await diskBytes(out);
if (total >= budget) throw Error('Pages output exceeds configured storage limit');
console.log('Gallery:', items.length, 'source pairs,', direct.length, 'download pairs. Total:', total, 'bytes (' + (total / 1e6).toFixed(2) + ' MB).');
