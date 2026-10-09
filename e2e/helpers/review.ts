import type { Page } from '@playwright/test';
import { expect } from '../fixtures';
import { admin } from './users';

export type VerifyResult = {
  topic: string;
  title: string;
  kind: string;
  ok: boolean;
  note: string;
};

/**
 * Opens every exercise of a lecture in the teacher's review editor and
 * presses "Save and verify": the reference solution runs against its checks
 * in the browser (predict: the starter program runs and its output is
 * compared). Explain exercises have nothing to run and are skipped.
 */
export async function verifyLectureExercises(
  page: Page,
  classId: string,
  lectureId: string
): Promise<VerifyResult[]> {
  const { data: topics } = await admin
    .from('topics')
    .select('id, title')
    .eq('lecture_id', lectureId)
    .order('position');
  const results: VerifyResult[] = [];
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
      const note = (await verdict.innerText()).slice(0, 800);
      const { data: row } = await admin
        .from('exercises')
        .select('verified')
        .eq('id', x.id)
        .single();
      results.push({
        topic: t.title,
        title: x.title,
        kind: x.kind,
        ok: !!row?.verified,
        note,
      });
      await toggle.click();
    }
  }
  return results;
}
