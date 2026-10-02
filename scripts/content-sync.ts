/**
 * `pnpm content:sync` — placeholder.
 *
 * The v1 version upserted `/content/*.md` into the v1 `quests` table, which no
 * longer exists in that shape (R1 moved v1 to `legacy`, R3 drops it). The real
 * sync writes the doc 10 folder format into courses / course_modules /
 * course_items / quests / quest_secrets, and every quest must pass the
 * grading runner first, so it is rewritten after R5.
 */
console.error(
  'content:sync is disabled until it is rewritten for the doc 10 format (after R5, when quests can be validated by the grading runner).'
);
process.exit(1);
