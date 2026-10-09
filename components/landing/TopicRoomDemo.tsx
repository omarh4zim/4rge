import { Check } from 'lucide-react';
import { Chip, LevelMark } from '@/components/ui/panel';
import { cn } from '@/lib/utils';

/** A non-interactive picture of a topic room, one state per story step. */

const CODE = [
  'class _HomeState extends State<Home> {',
  "  String _text = '';",
  '  void updateText(String text) {',
  '    setState(() {',
  '      _text = text;',
  '    });',
  '  }',
  '  // build() shows _text …',
];

export function TopicRoomDemo({ step }: { step: number }) {
  return (
    <div className="steel-grain overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface shadow-[var(--shadow-raised)]">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <LevelMark level={step >= 2 ? 'got_it' : 'learning'} />
        <div className="min-w-0">
          <p className="text-[13px] text-muted">Lecture 6</p>
          <p className="font-display text-[22px] font-extrabold leading-none">
            setState()
          </p>
        </div>
        <Chip tone={step >= 2 ? 'temper' : 'ember'} className="ml-auto">
          {step >= 2 ? 'Got it' : 'Learning'}
        </Chip>
      </div>
      <div className="relative min-h-[340px] p-5">
        {step === 0 && (
          <div className="space-y-3">
            <h3 className="text-[24px]">Changing a value isn&apos;t enough</h3>
            <p className="text-[15.5px] leading-relaxed text-muted">
              When the user types, you store the new text in{' '}
              <code className="rounded bg-raised px-1.5 text-[#ffd9c4]">
                _text
              </code>
              . But Flutter only redraws the screen when you tell it to.
              That&apos;s what{' '}
              <code className="rounded bg-raised px-1.5 text-[#ffd9c4]">
                setState()
              </code>{' '}
              does: it changes the value <em>and</em> asks Flutter to build
              again.
            </p>
            <Chip tone="straw">From slide 9</Chip>
          </div>
        )}
        {step === 1 && (
          <div>
            <pre className="overflow-x-auto rounded-[var(--radius-md)] border border-line bg-[#0a101d] py-3 font-mono text-[13.5px] leading-[1.75]">
              {CODE.map((line, i) => (
                <div
                  key={i}
                  className={cn(
                    'px-4',
                    (i === 3 || i === 4) &&
                      'bg-ember/12 shadow-[inset_3px_0_0_var(--color-ember)]'
                  )}
                >
                  <span className="mr-4 inline-block w-4 text-right text-faint">
                    {i + 1}
                  </span>
                  {line}
                </div>
              ))}
            </pre>
            <p className="mt-3 text-[15px] text-muted">
              <span className="font-bold text-text">Lines 4–5.</span> The new
              text goes into <code className="text-[#ffd9c4]">_text</code>{' '}
              inside setState, so build() runs again and the screen shows it.
            </p>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-[15.5px] text-muted">
              Build the café tip calculator. Reuse MyTextField for both inputs.
            </p>
            {[
              'Empty fields show "Please fill all fields"',
              'A 100 bill with a 10% tip shows 110',
            ].map((c) => (
              <div
                key={c}
                className="flex items-center gap-3 rounded-[var(--radius-md)] border border-temper/40 bg-temper/10 px-3.5 py-2.5 text-[14.5px]"
              >
                <Check className="size-4 text-temper" aria-hidden="true" />
                {c}
              </div>
            ))}
            <p className="pt-1 text-[14px] text-[#cfdcff]">
              Both checks passed. Your code really ran.
            </p>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            <div className="ml-auto max-w-[80%] rounded-[16px_16px_4px_16px] bg-raised px-4 py-2.5 text-[15px]">
              why doesn&apos;t my text change when i type??
            </div>
            <div className="max-w-[88%] rounded-[16px_16px_16px_4px] border border-tutor/40 bg-tutor/10 px-4 py-3 text-[15px] leading-relaxed">
              You update <code className="text-[#e5d8ff]">_text</code>, but
              Flutter doesn&apos;t know it changed. Which function tells it to
              build again? Look at slide 9 and wrap your change in it.
            </div>
            <p className="text-[13px] text-faint">
              The tutor nudges. It won&apos;t write it for you.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
