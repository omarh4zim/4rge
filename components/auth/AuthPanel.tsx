import { cn } from '@/lib/utils';

type Props = {
  title: string;
  subtitle?: React.ReactNode;
  wide?: boolean;
  top?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/** The form column of the auth screens: a big title, the form, a footer line. */
export function AuthPanel({
  title,
  subtitle,
  wide,
  top,
  footer,
  children,
}: Props) {
  return (
    <section
      className={cn(
        'w-full motion-safe:animate-[rise-in_260ms_var(--ease-forge)_both]',
        wide ? 'max-w-2xl' : 'max-w-[440px]'
      )}
      aria-labelledby="auth-title"
    >
      {top && <div className="mb-6">{top}</div>}
      <h1
        id="auth-title"
        className="text-[clamp(44px,6vw,60px)] leading-[0.95]"
      >
        {title}
      </h1>
      {subtitle && <p className="mt-3 text-[16px] text-muted">{subtitle}</p>}
      <div className="mt-8">{children}</div>
      {footer && <div className="mt-8 text-[15px] text-muted">{footer}</div>}
    </section>
  );
}

/** Plain-language form-level message (server errors, success notes). */
export function FormMessage({
  tone = 'error',
  children,
  id,
}: {
  tone?: 'error' | 'info' | 'success';
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <p
      id={id}
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-[var(--radius-md)] border px-3.5 py-2.5 text-[14px]',
        tone === 'error' && 'border-danger/50 bg-danger/10 text-[#ffd0d2]',
        tone === 'info' && 'border-straw/40 bg-straw/10 text-[#ffe6a6]',
        tone === 'success' && 'border-temper/50 bg-temper/10 text-[#cfdcff]'
      )}
    >
      {children}
    </p>
  );
}

/** Label + control + per-field error, wired up for screen readers. */
export function Field({
  id,
  label,
  error,
  hint,
  children,
  aside,
}: {
  id: string;
  label: string;
  error?: string | null;
  hint?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-bold text-text">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-[13.5px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
