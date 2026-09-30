import type { Metadata } from 'next';
import { ContactLine, LegalPage } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy | 4RGE',
  description:
    'What 4RGE collects, why, who can see it, and how to export or delete it.',
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="1 October 2026">
      <section>
        <p>
          4RGE is a place to learn Dart and Flutter. We collect only what we
          need to run it. We don&apos;t sell your data, and there are no ads.
        </p>
      </section>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account:</strong> your email address and password. The
            password is stored only as a salted hash by our auth provider; we
            never see it. If you sign in with Google or GitHub, we get your
            name, email and profile photo from them.
          </li>
          <li>
            <strong>Profile:</strong> username, display name, optional photo,
            account type (student, teacher or self-learner) and, for teachers,
            an optional institution.
          </li>
          <li>
            <strong>Learning activity:</strong> the courses you join, your code
            drafts and submissions, test results, XP, streaks and achievements,
            and snippets you save.
          </li>
          <li>
            <strong>Security logs:</strong> your IP address with a sign-in or
            sign-up attempt, to stop password guessing and spam. These entries
            are deleted after about a day.
          </li>
        </ul>
      </section>

      <section>
        <h2>Who can see what</h2>
        <ul>
          <li>
            <strong>Other users</strong> see only your username, display name,
            photo, XP and streak (for example on leaderboards). Never your
            email.
          </li>
          <li>
            <strong>Your teacher</strong> sees your progress and submissions in
            the courses you joined with their code, and nothing from other
            courses.
          </li>
          <li>
            <strong>Shared snippets</strong> are visible to anyone with the
            link, but only if you choose to share them.
          </li>
        </ul>
      </section>

      <section>
        <h2>Services we use</h2>
        <p>
          Supabase (database, sign-in and file storage), Vercel (hosting the
          website), an email provider that delivers sign-in codes, and Google or
          GitHub if you sign in with them. Your code runs on our own compile and
          grading servers, isolated from your account.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          We use only the cookies needed to keep you signed in. Editor settings
          such as font size stay in your browser. No tracking or advertising
          cookies.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>
            <strong>Export:</strong> Settings → Account → Export my data gives
            you everything above as a JSON file.
          </li>
          <li>
            <strong>Delete:</strong> Settings → Account → Delete account removes
            your account and everything tied to it. Backups age out on our
            provider&apos;s normal schedule.
          </li>
          <li>
            You can change your email, password, username and sign-in methods in
            Settings at any time.
          </li>
        </ul>
      </section>

      <section>
        <h2>Age</h2>
        <p>
          4RGE is built for university students and adults. If you&apos;re under
          16, or under the age of digital consent where you live, ask a parent
          or guardian before creating an account.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <ContactLine />
      </section>
    </LegalPage>
  );
}
