import Link from 'next/link';

/** Plain layout for /terms and /privacy: readable width, real headings. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-bg text-text">
      <header className="border-b-2 border-border px-4 py-5 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
        >
          <span className="flex size-9 items-center justify-center bg-cyan font-mono font-black text-black">
            4R
          </span>
          <span className="font-mono text-xl font-black uppercase tracking-widest">
            4RGE
          </span>
        </Link>
      </header>
      <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8">
        <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 font-mono text-xs uppercase tracking-widest text-muted">
          Last updated {updated}
        </p>
        <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-text [&_a]:text-cyan [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_p]:text-text/90 [&_ul]:space-y-2">
          {children}
        </div>
        <nav
          className="mt-12 flex flex-wrap gap-4 border-t-2 border-border pt-6 text-sm"
          aria-label="Legal"
        >
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/">Home</Link>
        </nav>
      </main>
    </div>
  );
}

/** Contact line: set NEXT_PUBLIC_CONTACT_EMAIL before real users sign up. */
export function ContactLine() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return email ? (
    <p>
      Questions or requests: <a href={`mailto:${email}`}>{email}</a>.
    </p>
  ) : (
    <p>
      A contact address will be published here before 4RGE opens to the public.
    </p>
  );
}
