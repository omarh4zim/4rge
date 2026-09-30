'use client';

import { MotionConfig, motion } from 'framer-motion';

type Props = {
  title: string;
  subtitle?: React.ReactNode;
  wide?: boolean;
  top?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/** The form card on the right of the auth layout. Fades/slides in (<200 ms). */
export function AuthPanel({
  title,
  subtitle,
  wide,
  top,
  footer,
  children,
}: Props) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className={['w-full', wide ? 'max-w-2xl' : 'max-w-md'].join(' ')}
        aria-labelledby="auth-title"
      >
        {top && <div className="mb-6">{top}</div>}
        <div className="border-2 border-border bg-surface p-5 [box-shadow:var(--shadow-brutal-lg)] sm:p-8">
          <h1
            id="auth-title"
            className="text-2xl font-black uppercase tracking-tight"
          >
            {title}
          </h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && (
          <div className="mt-6 text-center text-sm text-muted">{footer}</div>
        )}
      </motion.section>
    </MotionConfig>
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
  const styles = {
    error: 'border-danger bg-danger/10 text-danger',
    info: 'border-cyan bg-cyan/10 text-cyan',
    success: 'border-green bg-green/10 text-green',
  }[tone];
  return (
    <p
      id={id}
      role={tone === 'error' ? 'alert' : 'status'}
      className={`border-2 px-3 py-2 text-sm ${styles}`}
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
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="font-mono text-xs font-bold uppercase tracking-widest text-text"
        >
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
