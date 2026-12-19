import { cp, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { artwork } from './daily-art.mjs';

const out = '_output';
const budget = 950_000_000; // Leave room for the Pages artifact and file headers.
const featured = ['frost', 'spirit1', 'spirit2', 'cartoon1', 'cartoon2', 'gold'];
const devices = {
  phone: { width: 2200, height: 4780, thumb: 400 },
  desktop: { width: 3840, height: 2160, thumb: 720 }
};
const dayMs = 86_400_000;
const today = Math.floor((Date.now() + 8 * 3600000 - Date.UTC(2026, 11, 19)) / dayMs);
const seeds = [today, today - 1, today + 1].filter(d => d >= 0).flatMap(d => [d * 2, d * 2 + 1]);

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

async function prepare(id, seed, device) {
  const { width, height, thumb } = devices[device];
  const source = seed == null
    ? join('web', 'art', id, device + '.jpg')
    : Buffer.from(artwork(seed, device), 'utf8');
  const original = sharp(source, { failOn: 'warning', limitInputPixels: 100000000 });
  const meta = await original.metadata();
  if (seed != null && (meta.format !== 'svg' || meta.width !== width || meta.height !== height))
    throw Error('Unexpected vector canvas for ' + id);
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

const { items } = JSON.parse(await readFile('web/gallery.json', 'utf8'));
if (!Array.isArray(items) || items.some(item => typeof item?.id !== 'string' ||
    !/^[a-z0-9-]{3,50}$/.test(item.id) || /^dream-\d+$/.test(item.id))) {
  throw Error('Invalid or reserved gallery id');
}
const known = new Set(items.map(item => item.id));
if (known.size !== items.length) throw Error('Duplicate gallery id');
const queue = new Map();
for (const id of featured) if (known.has(id)) queue.set(id, null);
for (const seed of seeds) queue.set('dream-' + seed, seed);
for (const { id } of items.slice(0, 80)) queue.set(id, null);

// Mirrors live in fresh build output, while the original local archive stays untouched.
await cp('web', out, { recursive: true });
let used = await diskBytes(out);
if (used >= budget) throw Error('The source archive itself has reached its Pages storage budget.');
const direct = [];
for (const [id, seed] of queue) {
  const batch = [];
  for (const device of Object.keys(devices)) {
    const { image, preview } = await prepare(id, seed, device);
    const { width, height, thumb } = devices[device];
    batch.push([join(out, 'files', id, device + '.jpg'), image, 'jpeg', width, height]);
    batch.push([join(out, 'thumbs', id, device + '.webp'), preview, 'webp', thumb, Math.round(thumb * height / width)]);
  }
  const bytes = batch.reduce((sum, [, data]) => sum + data.length, 0);
  if (used + bytes + 16384 > budget) {
    if (seed != null || featured.includes(id)) throw Error('Not enough storage for the required daily and featured pairs');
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
const total = await diskBytes(out);
if (total >= budget) throw Error('Pages output exceeds configured storage limit');
console.log('Gallery:', items.length, 'source pairs,', direct.length, 'download pairs including',
  seeds.length, 'daily illustrations. Total:', total, 'bytes (' + (total / 1e6).toFixed(2) + ' MB).');
