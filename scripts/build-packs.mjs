#!/usr/bin/env node
/**
 * Builds lecture packs (lib/teach/pack.ts) from authoring folders.
 *
 *   node scripts/build-packs.mjs <srcDir> <outDir> [folder...]
 *
 * Naming folders builds only those lectures.
 *
 * Each folder in <srcDir> holds a `lecture.json`:
 *   { pdf?, files?: [{ path, kind }], position, label, title, summary,
 *     topics: [{ title, summary, slide_from, slide_to, card?, sections,
 *                checks, bridges, examples, exercises }] }
 * Inside it, any string like "@code/x.dart" (a path ending in .dart, .txt or
 * .md) is replaced by that file's text
 * (relative to the folder), so code lives in real .dart files, and any array
 * of strings in `body` / `prompt` / `why` / `text` is joined with newlines.
 * `pdf` (relative path) fills `slides` with the text of each page.
 *
 * Course material stays where the author keeps it (e.g. the git-ignored
 * /assets); this script contains none.
 */
import fs from 'node:fs';
import path from 'node:path';
import { extractText, getDocumentProxy } from 'unpdf';

const [srcDir, outDir, ...only] = process.argv.slice(2);
if (!srcDir || !outDir) {
  console.error('usage: node scripts/build-packs.mjs <srcDir> <outDir> [folder...]');
  process.exit(1);
}

const JOINED = new Set(['body', 'prompt', 'why', 'text', 'question']);

/** "@code/x.dart" is a file reference; "@override String ..." is just text. */
const FILE_REF = /^@[^\s]+\.(dart|txt|md)$/;

function resolve(value, dir, key) {
  if (typeof value === 'string' && FILE_REF.test(value))
    return fs.readFileSync(path.join(dir, value.slice(1)), 'utf8').replace(/\r\n/g, '\n');
  if (Array.isArray(value)) {
    if (JOINED.has(key) && value.every((v) => typeof v === 'string'))
      return value.join('\n');
    return value.map((v) => resolve(v, dir, null));
  }
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, resolve(v, dir, k)])
    );
  return value;
}

async function slidesOf(pdfPath) {
  const pdf = await getDocumentProxy(new Uint8Array(fs.readFileSync(pdfPath)));
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((t, i) => ({
    number: i + 1,
    text: t.replace(/\u0000/g, '').trim().slice(0, 20_000),
  }));
}

fs.mkdirSync(outDir, { recursive: true });
const folders = fs
  .readdirSync(srcDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(srcDir, d.name, 'lecture.json')))
  .map((d) => d.name)
  .filter((n) => !only.length || only.includes(n))
  .sort();

for (const name of folders) {
  const dir = path.join(srcDir, name);
  const src = JSON.parse(fs.readFileSync(path.join(dir, 'lecture.json'), 'utf8'));
  const slides = src.pdf ? await slidesOf(path.join(dir, src.pdf)) : (src.slides ?? []);
  const files = [];
  for (const f of src.files ?? []) {
    const file = path.join(dir, f.path);
    const text = file.toLowerCase().endsWith('.pdf')
      ? (await slidesOf(file)).map((p) => p.text).join('\n\n')
      : fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    files.push({ name: path.basename(f.path), kind: f.kind, text: text.slice(0, 100_000) });
  }
  const topics = src.topics.map((t) => {
    const r = resolve(t, dir, null);
    return {
      title: r.title,
      summary: r.summary,
      slide_from: r.slide_from ?? null,
      slide_to: r.slide_to ?? null,
      draft: {
        summary: r.card ?? r.summary,
        sections: r.sections ?? [],
        checks: r.checks ?? [],
        bridges: r.bridges ?? [],
        ...(r.words ? { words: r.words } : {}),
        examples: (r.examples ?? []).map((e) => ({
          origin: 'slides',
          slides: [],
          stdin: '',
          walkthrough: [],
          predict: null,
          runtime: 'dart',
          ...e,
        })),
        exercises: (r.exercises ?? []).map((x) => ({
          from_teacher: false,
          runtime: 'dart',
          difficulty: 1,
          stdin: '',
          starter_code: '',
          check_code: '',
          hints: [],
          ...x,
        })),
      },
    };
  });
  const pack = {
    format: '4rge-lecture-pack@1',
    position: src.position,
    label: src.label,
    title: src.title,
    summary: src.summary,
    slides,
    files,
    topics,
  };
  const out = path.join(outDir, `${name}.json`);
  fs.writeFileSync(out, JSON.stringify(pack, null, 2));
  const ex = topics.reduce((n, t) => n + t.draft.exercises.length, 0);
  console.log(`${out}: ${slides.length} slides, ${topics.length} topics, ${ex} exercises`);
}
