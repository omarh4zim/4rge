import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import { verifyLectureExercises, type VerifyResult } from './helpers/review';
import { requireCompileService } from './helpers/runner';
import {
  admin,
  createStudentIn,
  createUser,
  E2E_CLASS_PREFIX,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

/**
 * Lecture packs (lib/teach/pack.ts): a teacher imports prepared lectures
 * (.json) through the Lectures page, every exercise is verified by running
 * its reference solution in the browser, the lectures are published and a
 * student opens them.
 *
 * By default this uses the committed demo pack. PACKS="assets/pack" (a
 * folder of built packs; course material, never committed) runs the same
 * flow on real lectures and writes a report to the git-ignored .real-import/.
 */

const REAL = process.env.PACKS ?? '';
const PACK_DIR = REAL || 'e2e/fixtures/packs';
const packFiles = fs
  .readdirSync(PACK_DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => path.join(PACK_DIR, f));
const OUT = REAL ? '.real-import/packs' : 'docs/verification/V8';

test.describe.configure({ mode: 'serial' });
test.setTimeout(REAL ? 60 * 60_000 : 600_000);

let teacherEmail = '';
let classId = '';
const report: {
  imported: { file: string; topics: number; problems: string[] }[];
  verification: VerifyResult[];
  examples: {
    title: string;
    compile_ok: boolean | null;
    error: string | null;
  }[];
} = { imported: [], verification: [], examples: [] };

function save() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(
    path.join(OUT, 'pack-report.json'),
    JSON.stringify(report, null, 2)
  );
}

test.beforeAll(async () => {
  await requireCompileService();
  teacherEmail = uniqueEmail('packteach');
  await createUser(teacherEmail, {
    username: uniqueUsername('packt'),
    account_type: 'teacher',
    display_name: 'Pack Teacher',
    onboarded: true,
  });
});

test('imports lecture packs through the Lectures page', async ({ page }) => {
  await login(page, teacherEmail);
  await page
    .getByLabel('Class name')
    .fill(`${E2E_CLASS_PREFIX}Packs ${Date.now()}`);
  await page.getByRole('button', { name: 'Create class' }).click();
  await expect(page).toHaveURL(/\/teach\/[0-9a-f-]{36}\/lectures/, {
    timeout: 20_000,
  });
  classId = /\/teach\/([0-9a-f-]{36})/.exec(page.url())![1];

  for (const file of packFiles) {
    const name = path.basename(file);
    await page.getByLabel('Choose lecture pack files').setInputFiles(file);
    await expect(
      page.getByText(new RegExp(`${name}: \\d+ topics imported`))
    ).toBeVisible({
      timeout: 300_000,
    });
  }
  // The list refreshes with the new lectures, as drafts.
  for (const file of packFiles) {
    const title = (
      JSON.parse(fs.readFileSync(file, 'utf8')) as { title: string }
    ).title;
    await expect(page.getByText(title).first()).toBeVisible({
      timeout: 20_000,
    });
  }
  if (!REAL)
    await page.screenshot({
      path: `${OUT}/01-pack-imported.png`,
      fullPage: true,
    });

  const { data: lectures } = await admin
    .from('lectures')
    .select('id, title, import_status, topics(id, gen_status, gen_error)')
    .eq('course_id', classId)
    .order('position');
  for (const l of lectures ?? []) {
    report.imported.push({
      file: l.title,
      topics: l.topics.length,
      problems: l.topics
        .map((t) => t.gen_error)
        .filter((e): e is string => !!e),
    });
    expect(l.import_status, l.title).toBe('ready');
  }
  const { data: examples } = await admin
    .from('examples')
    .select('title, compile_ok, compile_error')
    .eq('course_id', classId);
  report.examples = (examples ?? []).map((e) => ({
    title: e.title,
    compile_ok: e.compile_ok,
    error: e.compile_error,
  }));
  save();
  expect(report.examples.filter((e) => e.compile_ok === false)).toEqual([]);
});

test('every exercise passes its own checks in the browser', async ({
  page,
}) => {
  await login(page, teacherEmail);
  const { data: lectures } = await admin
    .from('lectures')
    .select('id')
    .eq('course_id', classId)
    .order('position');
  for (const l of lectures ?? [])
    report.verification.push(
      ...(await verifyLectureExercises(page, classId, l.id))
    );
  save();
  if (!REAL) {
    await page.screenshot({
      path: `${OUT}/02-review-verified.png`,
      fullPage: true,
    });
  }
  expect(report.verification.filter((r) => !r.ok)).toEqual([]);
});

test('published, a student studies it', async ({ page }) => {
  const { data: lectures } = await admin
    .from('lectures')
    .select('id')
    .eq('course_id', classId)
    .order('position');
  for (const l of lectures ?? []) {
    await admin
      .from('topics')
      .update({ status: 'published' })
      .eq('lecture_id', l.id);
    await admin.from('lectures').update({ status: 'published' }).eq('id', l.id);
  }
  const student = await createStudentIn(classId, 'packstud');
  await login(page, student.email!);
  await page.goto(`/c/${classId}`);
  const { data: first } = await admin
    .from('topics')
    .select('id, title')
    .eq('course_id', classId)
    .order('position')
    .limit(1)
    .single();
  await expect(page.getByText(first!.title).first()).toBeVisible();
  if (!REAL)
    await page.screenshot({
      path: `${OUT}/03-student-map.png`,
      fullPage: true,
    });
  await page.goto(`/c/${classId}/t/${first!.id}`);
  await expect(
    page.getByRole('heading', { level: 1, name: first!.title })
  ).toBeVisible();
  if (!REAL)
    await page.screenshot({
      path: `${OUT}/04-student-topic.png`,
      fullPage: true,
    });
});
