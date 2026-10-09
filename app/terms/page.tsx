import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactLine, LegalPage } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Terms',
  description: 'The rules for using 4RGE, in plain language.',
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="9 October 2026">
      <section>
        <p>
          By creating an account you agree to these terms. They&apos;re short on
          purpose. How we handle your data is in the{' '}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>One account per person. Keep your password to yourself.</li>
          <li>
            Pick a username that isn&apos;t offensive and doesn&apos;t pretend
            to be someone else.
          </li>
          <li>You can delete your account at any time in Settings.</li>
        </ul>
      </section>

      <section>
        <h2>Fair use</h2>
        <ul>
          <li>
            Don&apos;t try to break, overload or get around the platform: no
            flooding the compiler or the tutor, no trying to read hidden checks
            or solutions, no scraping other users&apos; data.
          </li>
          <li>
            Don&apos;t upload or share code meant to harm other people or their
            devices.
          </li>
          <li>
            Your school&apos;s academic-integrity rules still apply. 4RGE is for
            practice; it doesn&apos;t grade you, and teachers can see your
            practice in their classes.
          </li>
        </ul>
      </section>

      <section>
        <h2>Your work</h2>
        <p>
          You keep ownership of the code you write. You let us store the code
          you check, run it to show results, and show it to the teacher of the
          class you practise in. The tutor&apos;s answers can be wrong; check
          them against your class material.
        </p>
      </section>

      <section>
        <h2>Teachers</h2>
        <p>
          Teachers upload only material they have the right to use, review the
          AI-drafted lessons before publishing them, and use student activity
          only for teaching. A teacher account gives access to your own classes
          only, never to anyone else&apos;s.
        </p>
      </section>

      <section>
        <h2>The service</h2>
        <p>
          4RGE is new and still changing. We work to keep it running and your
          data safe, but we provide it as-is, without guarantees, and we may
          change or pause features. If we change these terms in a way that
          matters, we&apos;ll say so in the app first.
        </p>
      </section>

      <section>
        <h2>Ending access</h2>
        <p>
          We may suspend accounts that break these terms, after a warning when
          that&apos;s reasonable. You can leave at any time by deleting your
          account.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <ContactLine />
      </section>
    </LegalPage>
  );
}
