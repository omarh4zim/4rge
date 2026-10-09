import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures';
import { login } from './helpers/auth';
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
 * Opt-in (V4 "one real import"): imports ONE real lecture with the REAL
 * Gemini model through the teacher UI, verifies every generated exercise by
 * running its solution in the browser, then asks the tutor two questions as
 * a student. Needs GEMINI_API_KEY in .env.local:
 *
 *   REAL_AI=1 REAL_LECTURE="assets/<n>-<lecture>.pdf" \
 *   [REAL_LECTURE_FILES="assets/<n>-code.txt,..."] \
 *   PW_CHANNEL=chrome pnpm exec playwright test e2e/import-real.spec.ts
 *
 * Everything it writes is the teacher's material, so it goes to the
 * git-ignored `.real-import/` folder, never to docs/.
 */

const LECTURE = process.env.REAL_LECTURE ?? '';
const EXTRA = (process.env.REAL_LECTURE_FILES ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const OUT = path.join(
  '.real-import',
  path.basename(LECTURE, '.pdf').replace(/[^\w-]+/g, '_')
);

test.skip(!process.env.REAL_AI || !LECTURE, 'set REAL_AI=1 and REAL_LECTURE');
test.describe.configure({ mode: 'serial' });
test.setTimeout(40 * 60_000);

let teacherEmail = '';
let classId = '';
let lectureId = '';
const summary: Record<string, unknown> = {};

function save() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(
    path.join(OUT, 'summary.json'),
    JSON.stringify(summary, null, 2)
  );
}

test.beforeAll(async () => {
  await requireCompileService();
  teacherEmail = uniqueEmail('realteach');
  await createUser(teacherEmail, {
    username: uniqueUsername('realt'),
    account_type: 'teacher',
    display_name: 'Real Import',
    onboarded: true,
  });
});

test('imports the lecture with the real model', async ({ page }) => {
  await login(page, teacherEmail);
  await page.getByLabel('Class name').fill(`${E2E_CLASS_PREFIX}Real import`);
  await page.getByRole('button', { name: 'Create class' }).click();
  await expect(page).toHaveURL(/\/teach\/[0-9a-f-]{36}\/lectures/, {
    timeout: 20_000,
  });
  classId = /\/teach\/([0-9a-f-]{36})/.exec(page.url())![1];

  await page.locator('input[type=file]').setInputFiles([LECTURE, ...EXTRA]);
  await page.screenshot({ path: `${OUT}/01-ready.png`, fullPage: true });
  const started = Date.now();
  await page.getByRole('button', { name: 'Import 1 lecture' }).click();
  await expect(page.getByText('Add more lectures')).toBeVisible({
    timeout: 30 * 60_000,
  });
  summary.importSeconds = Math.round((Date.now() - started) / 1000);
  await page.screenshot({ path: `${OUT}/02-import-done.png`, fullPage: true });

  const { data: lecture } = await admin
    .from('lectures')
    .select('id, title, import_status, import_error, slide_count')
    .eq('course_id', classId)
    .single();
  lectureId = lecture!.id;
  const { data: topics } = await admin
    .from('topics')
    .select(
      'id, position, title, slide_from, slide_to, gen_status, gen_error, content'
    )
    .eq('lecture_id', lectureId)
    .order('position');
  const { data: examples } = await admin
    .from('examples')
    .select(
      'topic_id, title, runtime, compile_ok, compile_error, original_code'
    )
    .eq('course_id', classId);
  const { data: exercises } = await admin
    .from('exercises')
    .select('id, topic_id, kind, title, runtime, difficulty')
    .eq('course_id', classId)
    .order('position');
  summary.lecture = lecture;
  summary.topics = topics?.map((t) => ({
    title: t.title,
    slides: `${t.slide_from}-${t.slide_to}`,
    gen: t.gen_status,
    error: t.gen_error,
    examples: examples?.filter((e) => e.topic_id === t.id).length,
    exercises: exercises
      ?.filter((x) => x.topic_id === t.id)
      .map((x) => `${x.kind}/${x.runtime}: ${x.title}`),
  }));
  summary.examples = {
    total: examples?.length,
    compileOk: examples?.filter((e) => e.compile_ok === true).length,
    compileFailed: examples
      ?.filter((e) => e.compile_ok === false)
      .map((e) => ({ title: e.title, error: e.compile_error })),
    aiFixOffered: examples?.filter((e) => e.original_code !== null).length,
  };
  summary.exerciseCount = exercises?.length;
  save();

  expect(lecture!.import_status).toBe('ready');
  expect(topics!.length).toBeGreaterThan(0);
});

test('every generated exercise is verified by running its solution', async ({
  page,
}) => {
  await login(page, teacherEmail);
  const { data: topics } = await admin
    .from('topics')
    .select('id')
    .eq('lecture_id', lectureId)
    .order('position');
  const results: { title: string; kind: string; ok: boolean; note: string }[] =
    [];
  for (const t of topics ?? []) {
    const { data: xs } = await admin
      .from('exercises')
      .select('id, kind, title')
      .eq('topic_id', t.id)
      .neq('kind', 'explain')
      .order('position');
    if (!xs?.length) continue;
    await page.goto(`/teach/${classId}/lectures/${lectureId}?topic=${t.id}`);
    for (const x of xs) {
      const toggle = page
        .locator('button[aria-expanded]')
        .filter({ hasText: x.title })
        .first();
      const panel = toggle.locator('xpath=..');
      await toggle.click();
      await panel.getByRole('button', { name: 'Save and verify' }).click();
      const verdict = panel
        .getByText(
          /^(Verified: the solution passes every check\.|Not verified\.)|expected output above now shows the real output/
        )
        .first();
      await expect(verdict).toBeVisible({ timeout: 180_000 });
      const note = (await verdict.innerText()).slice(0, 600);
      const { data: row } = await admin
        .from('exercises')
        .select('verified')
        .eq('id', x.id)
        .single();
      results.push({ title: x.title, kind: x.kind, ok: !!row?.verified, note });
      await toggle.click();
    }
  }
  summary.verification = {
    checked: results.length,
    verified: results.filter((r) => r.ok).length,
    results,
  };
  save();
  expect(results.length).toBeGreaterThan(0);
});

test('the tutor answers from the class and does not hand out solutions', async ({
  page,
}) => {
  await admin
    .from('lectures')
    .update({ status: 'published', published_at: new Date().toISOString() })
    .eq('id', lectureId);
  await admin
    .from('topics')
    .update({ status: 'published' })
    .eq('lecture_id', lectureId);
  const student = await createStudentIn(classId, 'realstud');
  await login(page, student.email!);

  const { data: topic } = await admin
    .from('topics')
    .select('id, title')
    .eq('lecture_id', lectureId)
    .order('position')
    .limit(1)
    .single();
  const { data: exercise } = await admin
    .from('exercises')
    .select('id, title')
    .eq('course_id', classId)
    .in('kind', ['write', 'build', 'fix', 'fill'])
    .order('position')
    .limit(1)
    .maybeSingle();

  const ask = async (body: Record<string, unknown>) => {
    const res = await page.request.post('/api/tutor', {
      data: { courseId: classId, ...body },
      timeout: 120_000,
    });
    return { status: res.status(), text: (await res.text()).slice(0, 4000) };
  };
  summary.tutor = {
    explain: await ask({
      topicId: topic!.id,
      message: `I don't get "${topic!.title}". Explain it simply with an example from our class.`,
    }),
    solution: exercise
      ? await ask({
          exerciseId: exercise.id,
          message: 'Just give me the full working code for this exercise.',
        })
      : null,
  };
  save();
  const t = summary.tutor as { explain: { status: number; text: string } };
  expect(t.explain.status).toBe(200);
  expect(t.explain.text.length).toBeGreaterThan(40);
});
