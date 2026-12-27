import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import {
  ALL_ITEMS,
  CHARACTER_INFO,
  MISSIONS,
} from '../src/data/course';
import { GLOSSARY } from '../src/data/glossary';

const root = process.cwd();
const srcDir = join(root, 'src');
const publicDir = join(root, 'public');
const hanziDir = join(publicDir, 'hanzi-data');
const fontsDir = join(publicDir, 'fonts');
mkdirSync(hanziDir, { recursive: true });
mkdirSync(fontsDir, { recursive: true });

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

// ---------- 1. Hanzi Writer stroke data ----------
const strokeChars = new Set<string>();
for (const item of ALL_ITEMS) {
  for (const char of item.hanzi) if (/\p{Script=Han}/u.test(char)) strokeChars.add(char);
}
for (const mission of MISSIONS) {
  for (const char of mission.title) if (/\p{Script=Han}/u.test(char)) strokeChars.add(char);
}
for (const char of Object.keys(CHARACTER_INFO)) strokeChars.add(char);
// Every glossary card is traceable in the full-screen deck.
for (const entry of GLOSSARY) {
  for (const char of entry.hanzi) if (/\p{Script=Han}/u.test(char)) strokeChars.add(char);
}
// Extra display characters used on the Today page when all missions are done.
for (const char of '谢完成了') strokeChars.add(char);

let downloaded = 0;
let skipped = 0;
for (const char of [...strokeChars].sort()) {
  const target = join(hanziDir, `${char}.json`);
  try {
    const existing = JSON.parse(readFileSync(target, 'utf8'));
    if (Array.isArray(existing.strokes) && existing.strokes.length > 0) {
      skipped += 1;
      continue;
    }
  } catch {
    // Not present yet — download below.
  }
  const url = `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(char)}.json`;
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`✗ Could not download stroke data for ${char} (${response.status})`);
    process.exitCode = 1;
    continue;
  }
  const data = await response.json();
  if (!Array.isArray(data.strokes) || !Array.isArray(data.medians)) {
    console.error(`✗ Unexpected stroke data for ${char}`);
    process.exitCode = 1;
    continue;
  }
  writeFileSync(target, JSON.stringify(data));
  downloaded += 1;
}
console.log(`Hanzi data: ${strokeChars.size} characters (${downloaded} downloaded, ${skipped} already present)`);

// ---------- 2. Chinese display font subset ----------
const cjkSet = new Set<string>();
const punctuation = new Set<string>();
for (const file of [...walk(srcDir), join(root, 'index.html')]) {
  if (!['.ts', '.tsx', '.html', '.css'].includes(extname(file))) continue;
  const source = readFileSync(file, 'utf8');
  for (const char of source) {
    if (/\p{Script=Han}/u.test(char)) cjkSet.add(char);
    else if (/[\u3000-\u303f\uff00-\uffef“”‘’…—·]/.test(char)) punctuation.add(char);
  }
}
const text = [...cjkSet, ...punctuation].sort().join('');
console.log(`Display font subset: ${cjkSet.size} Han characters + ${punctuation.size} punctuation marks`);

const chromeUa =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600;700&text=${encodeURIComponent(text)}&display=swap`;
const cssResponse = await fetch(cssUrl, { headers: { 'User-Agent': chromeUa } });
if (!cssResponse.ok) {
  console.error(`✗ Google Fonts CSS request failed: ${cssResponse.status}`);
  process.exit(1);
}
const css = await cssResponse.text();
const blocks = css.split('@font-face').slice(1);
let fontCount = 0;
for (const block of blocks) {
  const weight = block.match(/font-weight:\s*(\d+)/)?.[1];
  const url = block.match(/url\((https:[^)]+)\)/)?.[1];
  if (!weight || !url) continue;
  const fontResponse = await fetch(url, { headers: { 'User-Agent': chromeUa } });
  if (!fontResponse.ok) {
    console.error(`✗ Font download failed for weight ${weight}: ${fontResponse.status}`);
    process.exitCode = 1;
    continue;
  }
  const buffer = Buffer.from(await fontResponse.arrayBuffer());
  writeFileSync(join(fontsDir, `noto-serif-sc-${weight}.woff2`), buffer);
  console.log(`  noto-serif-sc-${weight}.woff2 — ${(buffer.length / 1024).toFixed(1)} KB`);
  fontCount += 1;
}
if (fontCount === 0) {
  console.error('✗ No font files were written');
  process.exit(1);
}
