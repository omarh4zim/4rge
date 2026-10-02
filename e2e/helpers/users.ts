import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { SERVICE_ROLE_KEY, SUPABASE_URL } from './env';

export const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const STRONG_PASSWORD = 'violet-kettle-orbit-47';

/** Unique per run so tests never collide (and rate-limit keys stay fresh). */
export function uniqueEmail(tag: string): string {
  return `e2e.${tag}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@test.local`;
}

export function uniqueUsername(tag: string): string {
  return `${tag}_${Math.floor(Math.random() * 1e8)}`.slice(0, 20);
}

type Profile = {
  username?: string;
  account_type?: 'student' | 'teacher' | 'self_learner';
  onboarded?: boolean;
  display_name?: string;
  /** Opt in to /u/[username] and the global leaderboard (doc 04; default off). */
  public_profile?: boolean;
};

/** Creates a confirmed user (optionally already onboarded) via the admin API. */
export async function createUser(
  email: string,
  profile: Profile = {},
  password = STRONG_PASSWORD
) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');
  if (
    profile.username ||
    profile.account_type ||
    profile.onboarded ||
    profile.public_profile
  ) {
    const { error: e } = await admin
      .from('profiles')
      .update({
        username: profile.username,
        account_type: profile.account_type,
        display_name: profile.display_name,
        onboarded_at: profile.onboarded ? new Date().toISOString() : null,
        public_profile: profile.public_profile ?? false,
      })
      .eq('id', data.user.id);
    if (e) throw e;
  }
  return data.user;
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** A published private course with a fresh join code, owned by a new teacher. */
export async function createPrivateCourse(title: string) {
  const teacher = await createUser(uniqueEmail('teacher'), {
    username: uniqueUsername('teach'),
    account_type: 'teacher',
    display_name: 'Dr. Test',
    onboarded: true,
  });
  const code = Array.from(
    { length: 8 },
    () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  ).join('');
  const slug = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const { data, error } = await admin
    .from('courses')
    .insert({
      owner_id: teacher.id,
      slug,
      title,
      visibility: 'private',
      status: 'published',
      join_code: code,
    })
    .select('id')
    .single();
  if (error) throw error;
  return { id: data.id as string, slug, code, title, teacher };
}

/** A published public course (public needs an admin owner, doc 06). */
export async function createPublicCourse(title: string) {
  const owner = await createUser(uniqueEmail('admin'), {
    username: uniqueUsername('adm'),
    account_type: 'teacher',
    onboarded: true,
  });
  await admin.from('profiles').update({ is_admin: true }).eq('id', owner.id);
  const slug = `e2e-pub-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const { data, error } = await admin
    .from('courses')
    .insert({
      owner_id: owner.id,
      slug,
      title,
      visibility: 'public',
      status: 'published',
    })
    .select('id')
    .single();
  if (error) throw error;
  return { id: data.id as string, slug, title, owner };
}

const DAY = 24 * 60 * 60 * 1000;

export const LESSON_MD = `# Variables

Dart has \`var\`, \`final\` and \`const\`.

\`\`\`dart
void main() {
  final name = 'Ada';
  print('Hello, $name!');
}
\`\`\`

- \`final\`: set once, at runtime
- \`const\`: known at compile time
`;

export const QUIZ = {
  questions: [
    {
      id: 'q1',
      prompt: 'Which keyword makes a compile-time constant?',
      choices: [
        { id: 'a', text: 'final' },
        { id: 'b', text: 'const' },
        { id: 'c', text: 'var' },
      ],
    },
    {
      id: 'q2',
      prompt: 'Which can be set once, at runtime?',
      choices: [
        { id: 'a', text: 'final' },
        { id: 'b', text: 'static' },
      ],
    },
  ],
};

/** Smallest valid one-page PDF, for the material viewer. */
const TINY_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 52>>stream
BT /F1 18 Tf 40 100 Td (Week 1 lecture notes) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;

/**
 * Fills a course with one released module holding every item kind (lesson,
 * material, quiz, practice, quest; the practice item is due in 2 days) and
 * one module that opens in 30 days. Returns the item ids.
 */
export async function addCourseContent(courseId: string, ownerId: string) {
  const { data: mods, error: me } = await admin
    .from('course_modules')
    .insert([
      { course_id: courseId, title: 'Week 1 · Basics', position: 1 },
      {
        course_id: courseId,
        title: 'Week 2 · Widgets',
        position: 2,
        release_at: new Date(Date.now() + 30 * DAY).toISOString(),
      },
    ])
    .select('id, position');
  if (me) throw me;
  const week1 = mods!.find((m) => m.position === 1)!.id;
  const week2 = mods!.find((m) => m.position === 2)!.id;

  const { data: quest, error: qe } = await admin
    .from('quests')
    .insert({
      author_id: ownerId,
      track: 'dart',
      instructions_md:
        '# Sum the evens\n\nReturn the sum of the even numbers in `xs`.',
      starter_code: 'int sumEvens(List<int> xs) {\n  return 0;\n}\n',
      visible_checks: [
        'sumEvens([1, 2, 3, 4]) returns 6',
        'An empty list returns 0',
      ],
    })
    .select('id')
    .single();
  if (qe) throw qe;
  await admin.from('quest_secrets').insert({
    quest_id: quest.id,
    solution_code:
      'int sumEvens(List<int> xs) => xs.where((x) => x.isEven).fold(0, (a, b) => a + b);',
    test_code: 'void main() {}',
  });

  const materialPath = `courses/${courseId}/week1.pdf`;
  const { error: se } = await admin.storage
    .from('course-materials')
    .upload(materialPath, new Blob([TINY_PDF], { type: 'application/pdf' }), {
      upsert: true,
      contentType: 'application/pdf',
    });
  if (se) throw se;

  const rows = [
    {
      module_id: week1,
      kind: 'lesson',
      title: 'Variables',
      position: 1,
      published: true,
      xp: 2,
      body_md: LESSON_MD,
    },
    {
      module_id: week1,
      kind: 'material',
      title: 'Week 1 slides',
      position: 2,
      published: true,
      material_path: materialPath,
    },
    {
      module_id: week1,
      kind: 'quiz',
      title: 'Check: final vs const',
      position: 3,
      published: true,
      xp: 10,
      quiz: QUIZ,
    },
    {
      module_id: week1,
      kind: 'practice',
      title: 'Practice: say hello',
      position: 4,
      published: true,
      xp: 5,
      starter_code: "void main() {\n  print('Hello');\n}\n",
      body_md: 'Change the program so it greets you by name.',
      due_at: new Date(Date.now() + 2 * DAY).toISOString(),
    },
    {
      module_id: week1,
      kind: 'quest',
      title: 'Quest: sum the evens',
      position: 5,
      published: true,
      xp: 35,
      quest_id: quest.id,
    },
    {
      module_id: week1,
      kind: 'lesson',
      title: 'Draft lesson',
      position: 6,
      published: false,
      body_md: 'Not yet.',
    },
    {
      module_id: week2,
      kind: 'lesson',
      title: 'Your first widget',
      position: 1,
      published: true,
      body_md: 'Soon.',
    },
  ] as const;
  const { data: items, error: ie } = await admin
    .from('course_items')
    .insert(
      rows.map((r) => ({ ...r })),
      { defaultToNull: false }
    )
    .select('id, title');
  if (ie) throw ie;
  const id = (title: string) =>
    items!.find((i) => i.title === title)!.id as string;

  const { error: ke } = await admin.from('quiz_secrets').insert({
    item_id: id('Check: final vs const'),
    answers: { q1: 'b', q2: 'a' },
  });
  if (ke) throw ke;

  return {
    lesson: id('Variables'),
    material: id('Week 1 slides'),
    quiz: id('Check: final vs const'),
    practice: id('Practice: say hello'),
    quest: id('Quest: sum the evens'),
    draft: id('Draft lesson'),
    locked: id('Your first widget'),
  };
}

/**
 * Backdates a user's sessions in the LOCAL database container, to exercise
 * age-dependent auth rules (secure password change). Never a hosted project.
 */
export function ageSessions(userId: string, age: string) {
  if (
    !/^[0-9a-f-]{36}$/.test(userId) ||
    !/^\d+ (minutes|hours|days)$/.test(age)
  )
    throw new Error('bad args');
  execFileSync('docker', [
    'exec',
    'supabase_db_fluttercraft',
    'psql',
    '-U',
    'postgres',
    '-v',
    'ON_ERROR_STOP=1',
    '-c',
    `update auth.sessions set created_at = now() - interval '${age}', updated_at = now() - interval '${age}' where user_id = '${userId}'`,
  ]);
}
