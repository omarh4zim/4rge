import type { Metadata } from 'next';
import { ContactLine, LegalPage } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What 4RGE collects, why, who can see it, and how to delete it.',
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="9 October 2026">
      <section>
        <p>
          4RGE turns your class&apos;s Flutter and Dart lectures into practice
          and a tutor. We collect only what we need to run it. We don&apos;t
          sell your data, and there are no ads.
        </p>
      </section>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account:</strong> your email address and password. The
            password is stored only as a salted hash by our auth provider; we
            never see it. If you sign in with Google, we get your name, email
            and profile photo from Google.
          </li>
          <li>
            <strong>Profile:</strong> username, display name, optional photo,
            account type (student or teacher) and, for teachers, an optional
            university.
          </li>
          <li>
            <strong>Practice:</strong> the classes you join, the topics you
            open, the code you check and whether each Check passed, your
            exam-prep results and any flags you send.
          </li>
          <li>
            <strong>Tutor:</strong> the questions you ask the tutor and its
            answers, kept so you can see your own conversation and so your
            teacher can see what the class finds confusing.
          </li>
          <li>
            <strong>Teachers&apos; material:</strong> the lecture slides and
            class files a teacher uploads to their class.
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
            <strong>Other students</strong> see nothing about you. There are no
            public profiles and no leaderboards.
          </li>
          <li>
            <strong>Your teacher</strong> sees your practice levels, Check
            results and exam-prep results in the classes you joined with their
            code. They see the questions the class asks the tutor; by default
            without names. They see nothing from other classes.
          </li>
        </ul>
      </section>

      <section>
        <h2>Services we use</h2>
        <p>
          Supabase (database, sign-in and file storage), Vercel (hosting), an
          email provider that delivers sign-in codes, Google if you sign in with
          it, Google&apos;s DartPad service to compile code (your code then runs
          in your own browser, isolated from your account), and Google&apos;s
          Gemini API for the tutor and for preparing lessons. We use
          Gemini&apos;s free tier: under its terms Google may use what we send
          to improve its products, and human reviewers may read it after it is
          disconnected from our account. We send the tutor your question, the
          code on your screen and your class&apos;s material; never your email.
          So don&apos;t put personal details in tutor messages or code.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          We use only the cookies needed to keep you signed in. Unsaved code
          drafts stay in your browser. No tracking or advertising cookies.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>
            <strong>Delete:</strong> Settings, then Account, then Delete account
            removes your account, your practice history and your tutor
            questions. Backups age out on our provider&apos;s normal schedule.
          </li>
          <li>
            You can change your email, password and username in Settings. To
            leave a class, ask your teacher to remove you.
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
