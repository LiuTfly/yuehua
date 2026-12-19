import { retired } from './lineup.mjs';
import { appendFile, lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const origin = 'https://yuehua-wallpapers.curvedcroissant2.chatgpt.site';
const catalog = 'web/gallery.json';
const library = 'web/art';
const kinds = ['desktop', 'phone'];
const idPattern = /^[a-z0-9-]{3,50}$/;
const maxBytes = 32 * 1024 * 1024;
const publicURL = origin + '/api/gallery';

function cleanItem(item) {
  const { id, title, tag, day } = item || {};
  if (typeof id !== 'string' || !idPattern.test(id) ||
      ![title, tag].every(v => typeof v === 'string' && v.trim() && v.length <= 120 &&
        !/[<>\u0000-\u001f\u007f]/.test(v)) ||
      typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) {
    throw Error('Invalid catalog record');
  }
  return { id, title, tag, day };
}

async function checkJPEG(bytes, kind) {
  if (bytes.length < 1024 || bytes.length > maxBytes ||
      !bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
      bytes.at(-2) !== 255 || bytes.at(-1) !== 217) throw Error('Invalid JPEG');
  const image = sharp(bytes, { failOn: 'warning', limitInputPixels: 100000000 });
  const info = await image.metadata();
  const { width: w, height: h } = info.autoOrient || info;
  const ratio = w / h;
  if (info.format !== 'jpeg' || !(kind === 'desktop'
    ? w >= 1280 && h >= 720 && ratio >= 1.60 && ratio <= 1.95
    : w >= 720 && h >= 1440 && ratio >= 0.40 && ratio <= 0.58)) {
    throw Error('Invalid JPEG dimensions');
  }
  // Decode once to catch truncation. Only the original JPEG bytes are stored.
  await image.resize(16, 16).raw().toBuffer();
}

async function download(page, id, kind) {
  const path = '/api/art/' + id + '/' + kind + '.jpg';
  const base64 = await page.evaluate(async ({ path, maxBytes }) => {
    const response = await fetch(path, {
      credentials: 'omit', mode: 'same-origin', redirect: 'error',
      cache: 'no-store', signal: AbortSignal.timeout(45000)
    });
    const mime = response.headers.get('content-type')?.split(';')[0].toLowerCase();
    if (response.status !== 200 || mime !== 'image/jpeg' ||
        Number(response.headers.get('content-length')) > maxBytes) throw Error('Unexpected JPEG response');
    const parts = [];
    const reader = response.body.getReader();
    let length = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) { await reader.cancel(); throw Error('File too large'); }
      parts.push(value);
    }
    // Only explicit, awaited operations run here. The page's own JS is disabled.
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) { bytes.set(part, offset); offset += part.length; }
    if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
    let encoded = '';
    for (let i = 0; i < length; i += 24576) {
      encoded += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
    }
    return encoded;
  }, { path, maxBytes });
  const bytes = Buffer.from(base64, 'base64');
  await checkJPEG(bytes, kind);
  return bytes;
}

async function savePair(page, id) {
  const target = join(library, id);
  const exists = await lstat(target).catch(err => {
    if (err.code !== 'ENOENT') throw err;
    return null;
  });
  if (exists) throw Error('Existing art will not be overwritten');
  const stage = await mkdtemp(join(library, '.incoming-'));
  try {
    for (const kind of kinds) {
      const bytes = await download(page, id, kind);
      await writeFile(join(stage, kind + '.jpg'), bytes, { flag: 'wx' });
    }
    await rename(stage, target);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function sync(seen, added) {
  // Never pass runner variables, credentials or a personal browser profile to Chrome.
  const browser = await chromium.launch({
    channel: 'chrome', chromiumSandbox: true,
    env: { PATH: process.env.PATH, LANG: 'en_US.UTF-8' }
  });
  try {
    const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' });
    const page = await context.newPage();
    const allowed = new Set([publicURL]);
    await page.route('**/*', route => {
      const r = route.request();
      return r.method() === 'GET' && allowed.has(r.url()) ? route.continue() : route.abort();
    });
    const response = await page.goto(publicURL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    if (response?.status() !== 200 || page.url() !== publicURL ||
        !/^application\/json\b/i.test(response.headers()['content-type'] || '')) throw Error('No catalog');
    const remote = await response.json();
    if (!Array.isArray(remote?.items) || !remote.items.length || remote.degraded) throw Error('Empty catalog');
    for (const record of remote.items) {
      let item;
      try { item = cleanItem(record); }
      catch { console.warn('::warning::Ignored an invalid wallpaper entry.'); continue; }
      if (retired(item.id) || seen.has(item.id)) continue;
      for (const kind of kinds) allowed.add(origin + '/api/art/' + item.id + '/' + kind + '.jpg');
      try {
        await savePair(page, item.id);
        seen.add(item.id);
        added.push(item);
        console.log('Verified desktop and phone originals:', item.id);
      } catch {
        console.warn('::warning::Incomplete or invalid image pair for ' + item.id + '. Retrying at next sync.');
      }
    }
  } finally { await browser.close(); }
}

const local = JSON.parse(await readFile(catalog, 'utf8'));
if (!Array.isArray(local?.items)) throw Error('No valid local gallery. Aborting publication.');
const current = local.items.map(cleanItem);
const seen = new Set(current.map(e => e.id));
if (seen.size !== current.length) throw Error('Duplicate local IDs. Aborting publication.');
await mkdir(library, { recursive: true });
const added = [];
try { await sync(seen, added); }
catch { console.warn('::warning::Upstream gallery unavailable. Preserving the existing archive.'); }
if (added.length) {
  const items = [...added, ...current].sort((a, b) => b.day.localeCompare(a.day));
  await writeFile(catalog + '.next', JSON.stringify({ items }, null, 2) + '\n');
  await rename(catalog + '.next', catalog);
}
console.log('Stored pairs:', seen.size, 'New:', added.length);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'changed=' + Boolean(added.length) + '\n');


