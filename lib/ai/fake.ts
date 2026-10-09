/**
 * Deterministic stand-in for Gemini (AI_FAKE=1). Builds plausible, valid
 * output from the prompt's own data so tests exercise the real pipeline
 * (storage, compiling, checks) without a network call.
 */

import { AiError, DAILY_QUOTA_MESSAGE } from './gemini';

export type FakeTask =
  'outline' | 'topic' | 'fix' | 'explainError' | 'explainFeedback' | 'pulse';

function slidesFrom(user: string): { n: number; text: string }[] {
  const out: { n: number; text: string }[] = [];
  const re = /<slide lecture="[^"]*" n="(\d+)">\n([\s\S]*?)\n<\/slide>/g;
  for (const m of user.matchAll(re)) out.push({ n: Number(m[1]), text: m[2] });
  return out;
}

function firstLine(text: string): string {
  return (
    text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 3 && !/^CSC \d+|^\d+$/.test(l)) ?? 'Topic'
  ).slice(0, 80);
}

const WRITE_CHECKS = `void fourgeChecks(FourgeT t) {
  t.check('addTwo(2, 3) returns 5', () {
    t.expectEq(addTwo(2, 3), 5);
  });
  t.check('main prints the sum', () {
    t.expectOutputContains('Sum: 5');
  });
}`;

export function fakeJson(task: FakeTask, user: string): unknown {
  switch (task) {
    case 'outline': {
      const slides = slidesFrom(user);
      const file = /<file>(.*?)<\/file>/.exec(user)?.[1] ?? 'Lecture';
      const num = /(\d+)/.exec(file)?.[1];
      const topics: {
        title: string;
        summary: string;
        slide_from: number;
        slide_to: number;
      }[] = [];
      for (let i = 0; i < slides.length; i += 4) {
        const chunk = slides.slice(i, i + 4);
        topics.push({
          title: firstLine(chunk[0].text),
          summary: `What slides ${chunk[0].n}–${chunk[chunk.length - 1].n} teach.`,
          slide_from: chunk[0].n,
          slide_to: chunk[chunk.length - 1].n,
        });
      }
      return {
        label: num ? `Lecture ${num}` : 'Lecture',
        title: firstLine(slides[0]?.text ?? file),
        summary: 'A lecture imported with the fake AI.',
        topics: topics.length
          ? topics.slice(0, 14)
          : [
              {
                title: 'Overview',
                summary: 'Everything.',
                slide_from: 1,
                slide_to: 1,
              },
            ],
      };
    }
    case 'topic': {
      const slides = slidesFrom(user);
      const topic =
        /<topic[^>]*>([^:<]*)/.exec(user)?.[1]?.trim() ?? 'This topic';
      return {
        summary: `${topic}, explained simply.`,
        sections: [
          {
            heading: `The idea: ${topic}`,
            body: `This section explains **${topic}** in plain words.\n\n${(slides[0]?.text ?? '').slice(0, 300)}`,
            slides: slides.slice(0, 2).map((s) => s.n),
          },
        ],
        checks: [
          {
            question: 'What does `print(7 ~/ 2)` show?',
            choices: ['3', '3.5', '4'],
            answer: 0,
            why: '`~/` divides and keeps only the whole part.',
          },
        ],
        bridges: [],
        examples: [
          {
            title: 'A first example',
            code: "void main() {\n  var total = 2 + 3;\n  print('Total: $total');\n}\n",
            runtime: 'dart',
            origin: 'ai',
            slides: slides.slice(0, 1).map((s) => s.n),
            stdin: '',
            walkthrough: [
              {
                from: 1,
                to: 1,
                text: 'main() is where every Dart program starts.',
              },
              {
                from: 2,
                to: 3,
                text: 'We add two numbers and print the result.',
              },
            ],
            predict: {
              question: 'What does this print?',
              choices: ['Total: 5', 'Total: 23', 'total'],
              answer: 0,
              why: '2 + 3 is 5, and $total puts the value into the text.',
            },
          },
        ],
        exercises: [
          {
            kind: 'predict',
            from_teacher: false,
            title: 'Predict the output',
            prompt: 'What does this program print?',
            starter_code:
              "void main() {\n  var x = 7 ~/ 2;\n  print('x = $x');\n}\n",
            runtime: 'dart',
            difficulty: 1,
            stdin: '',
            solution: 'x = 3',
            check_code: '',
            hints: [
              'Look at the operator.',
              '`~/` is integer division.',
              'Divide, then drop the decimal part.',
            ],
          },
          {
            kind: 'write',
            from_teacher: false,
            title: 'Write addTwo',
            prompt:
              'Write a function `int addTwo(int a, int b)` that returns the sum, and in `main()` print `Sum: ` followed by `addTwo(2, 3)`.',
            starter_code: 'void main() {\n}\n',
            runtime: 'dart',
            difficulty: 1,
            stdin: '',
            solution:
              "int addTwo(int a, int b) => a + b;\n\nvoid main() {\n  print('Sum: ${addTwo(2, 3)}');\n}\n",
            check_code: WRITE_CHECKS,
            hints: [
              'A function has a return type, a name and parameters.',
              'Functions, Lecture 3.',
              'int addTwo(int a, int b) { return ...; }',
            ],
          },
          {
            kind: 'explain',
            from_teacher: false,
            title: 'Explain it',
            prompt: 'Explain in your own words what `var total = 2 + 3;` does.',
            starter_code: 'var total = 2 + 3;\n',
            runtime: 'dart',
            difficulty: 1,
            stdin: '',
            solution:
              'It creates a variable named total and stores the sum 5 in it.',
            check_code: '',
            hints: [],
          },
        ],
      };
    }
    case 'fix': {
      const code =
        /<code>\n([\s\S]*?)\n<\/code>/.exec(user)?.[1] ?? 'void main() {}';
      return { code, change: 'No change (fake AI).' };
    }
    case 'explainError':
      return {
        explanation:
          'The program stopped because of the error shown. Look at the line it names.',
        hint: 'Compare that line with the example from class.',
        slides: [],
      };
    case 'explainFeedback':
      return {
        verdict: 'partly',
        feedback: 'You got the main idea. Add what the value is used for next.',
      };
    case 'pulse':
      return {
        headline: 'Most students are practising; a few topics need a recap.',
        confusions: [
          {
            title: 'When to call setState',
            detail:
              'Students change a variable but the screen does not update.',
            students: 3,
            slides: 'Lecture 6 · slide 9',
          },
        ],
        recap:
          '## 10-minute recap\n\n1. setState: change the value inside it, then build runs again.',
      };
  }
}

export async function* fakeStream(question: string): AsyncGenerator<string> {
  // Lets e2e tests see what students get when the free allowance runs out.
  if (question.includes('[fake:quota]'))
    throw new AiError(DAILY_QUOTA_MESSAGE, 'daily');
  const answer = `Good question. Let's think it through step by step. ${
    /solution|answer/i.test(question)
      ? "I can't give you the full solution, but here's a hint: "
      : ''
  }Look at the slide where this was taught, then try changing one thing and run it again. (Lecture 6 · slide 9)`;
  for (const word of answer.split(' ')) {
    yield word + ' ';
  }
}
