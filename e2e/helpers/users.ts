import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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
  account_type?: 'student' | 'teacher';
  onboarded?: boolean;
  display_name?: string;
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
  if (profile.username || profile.account_type || profile.onboarded) {
    const { error: e } = await admin
      .from('profiles')
      .update({
        username: profile.username,
        account_type: profile.account_type,
        display_name: profile.display_name,
        onboarded_at: profile.onboarded ? new Date().toISOString() : null,
      })
      .eq('id', data.user.id);
    if (e) throw e;
  }
  return data.user;
}

/** Every e2e class title starts with this, so teardown can find them. */
export const E2E_CLASS_PREFIX = 'E2E ';

/** A published class with a server-assigned join code, owned by a new teacher. */
export async function createClass(title: string) {
  const teacher = await createUser(uniqueEmail('teacher'), {
    username: uniqueUsername('teach'),
    account_type: 'teacher',
    display_name: 'Dr. Test',
    onboarded: true,
  });
  const { data, error } = await admin
    .from('courses')
    .insert({
      owner_id: teacher.id,
      title: E2E_CLASS_PREFIX + title,
      status: 'published',
    })
    .select('id, join_code, title')
    .single();
  if (error) throw error;
  return {
    id: data.id as string,
    code: data.join_code as string,
    title: data.title as string,
    teacher,
  };
}

/** A student enrolled in the class. */
export async function createStudentIn(classId: string, tag = 'student') {
  const user = await createUser(uniqueEmail(tag), {
    username: uniqueUsername(tag.slice(0, 8)),
    account_type: 'student',
    onboarded: true,
  });
  const { error } = await admin
    .from('enrollments')
    .insert({ user_id: user.id, course_id: classId });
  if (error) throw error;
  return user;
}

export const AGE_PROGRAM = `import 'dart:io';

void main() {
  print('Enter your age:');
  int age = int.parse(stdin.readLineSync()!);
  print('Your age is $age');
}
`;

export const FLUTTER_STARTER = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Text('Start here')));
`;

export const PREDICT_PROGRAM = `void main() {
  var x = 7 ~/ 2;
  print('x = $x');
}
`;

const fixture = (f: string) =>
  readFileSync(join(__dirname, '..', '..', '__tests__', 'fixtures', f), 'utf8');

/**
 * One published lecture with one published topic holding an example and three
 * exercises (Dart write, Flutter build, predict), with hidden checks.
 */
export async function addClassContent(classId: string) {
  const { data: lecture, error: le } = await admin
    .from('lectures')
    .insert({
      course_id: classId,
      position: 1,
      label: 'Lecture 5',
      title: 'Intermediate Dart',
      status: 'published',
      import_status: 'ready',
    })
    .select('id')
    .single();
  if (le) throw le;
  const { error: sle } = await admin
    .from('lecture_slides')
    .insert(
      [
        'Intermediate Dart programming',
        'OOP in Dart',
        'Create a simple class: class Circle { double radius; Circle(this.radius); }',
        'Private class fields: prefix the name with _',
        'Console input: String? name = stdin.readLineSync();',
      ].map((text, i) => ({ lecture_id: lecture.id, number: i + 1, text }))
    );
  if (sle) throw sle;
  const { data: topic, error: te } = await admin
    .from('topics')
    .insert({
      lecture_id: lecture.id,
      course_id: classId,
      position: 1,
      title: 'Classes and objects',
      summary: 'Fields, constructors, getters and setters.',
      status: 'published',
      gen_status: 'ready',
      content: {
        sections: [
          {
            heading: 'What a class is',
            body: 'A class is a **blueprint**. Each object built from it has its own values.\n\n- The constructor `Circle(this.radius)` sets the field.\n- You create objects without `new`.',
            slides: [3],
          },
          {
            heading: 'Private fields',
            body: 'Start a field name with `_` to make it private to the file. Read it through a **getter**.',
            slides: [4],
          },
        ],
        checks: [
          {
            question: 'What does `7 ~/ 2` give in Dart?',
            choices: ['3', '3.5', '4'],
            answer: 0,
            why: '`~/` divides and keeps only the whole part.',
          },
        ],
      },
    })
    .select('id')
    .single();
  if (te) throw te;
  const { data: example, error: ee } = await admin
    .from('examples')
    .insert({
      topic_id: topic.id,
      course_id: classId,
      title: 'Ask for your age',
      code: AGE_PROGRAM,
      runtime: 'dart',
      stdin: '19\n',
      compile_ok: true,
      origin: 'slides',
      slides: [5],
      walkthrough: [
        { from: 1, to: 1, text: 'dart:io gives us stdin, the keyboard.' },
        {
          from: 4,
          to: 5,
          text: 'readLineSync() reads one line as text; int.parse turns it into a number.',
        },
        { from: 6, to: 6, text: 'The $ puts the value of age into the text.' },
      ],
      predict: {
        question: 'If you type 19, what does the last line print?',
        choices: ['Your age is 19', 'Your age is age', '19'],
        answer: 0,
        why: '$age is replaced by the value.',
      },
    })
    .select('id')
    .single();
  if (ee) throw ee;
  const { data: exercises, error: xe } = await admin
    .from('exercises')
    .insert([
      {
        topic_id: topic.id,
        course_id: classId,
        position: 1,
        kind: 'write',
        title: 'Delivery trips',
        prompt: 'Create a class named DeliveryTrip …',
        starter_code: 'void main() {\n}\n',
        runtime: 'dart',
        verified: true,
      },
      {
        topic_id: topic.id,
        course_id: classId,
        position: 2,
        kind: 'build',
        title: 'Café tip calculator',
        prompt: 'Build a tip calculator …',
        starter_code: FLUTTER_STARTER,
        runtime: 'flutter',
        verified: true,
      },
      {
        topic_id: topic.id,
        course_id: classId,
        position: 3,
        kind: 'predict',
        title: 'What does it print?',
        prompt: 'What does this program print?',
        starter_code: PREDICT_PROGRAM,
        runtime: 'dart',
        verified: true,
      },
    ])
    .select('id, kind');
  if (xe) throw xe;
  const id = (kind: string) =>
    exercises!.find((x) => x.kind === kind)!.id as string;
  const { error: se } = await admin.from('exercise_secrets').insert(
    [
      {
        exercise_id: id('write'),
        solution: fixture('delivery_trip.dart'),
        check_code: fixture('delivery_trip.checks.dart'),
        hints: ['Start with the class and its constructor.'],
      },
      {
        exercise_id: id('build'),
        solution: fixture('tip_calculator.dart'),
        check_code: fixture('tip_calculator.checks.dart'),
        hints: ['Keep the bill and the tip in the State class.'],
      },
      { exercise_id: id('predict'), expected_output: 'x = 3' },
    ],
    { defaultToNull: false }
  );
  if (se) throw se;
  return {
    lecture: lecture.id as string,
    topic: topic.id as string,
    example: example.id as string,
    write: id('write'),
    build: id('build'),
    predict: id('predict'),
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
