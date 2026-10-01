import { z } from 'zod';
import { USERNAME_RE, RESERVED_USERNAMES } from './username';
import { CODE_LENGTH } from './codes';

/** Shape of every auth form action result. */
export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  notice?: string;
  /** The action needs a reauthentication code (emailed) before it can finish. */
  step?: 'reauth';
};

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Enter your email.')
  .max(254, 'That email is too long.')
  .pipe(z.email('Enter a valid email, like you@school.edu.'));

export const identifierSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Enter your email or username.')
  .max(254, 'That is too long.');

/** Length only; strength (zxcvbn) is checked separately because it's async. */
export const passwordSchema = z
  .string()
  .min(1, 'Enter a password.')
  .max(72, 'Use at most 72 characters.');

export const codeSchema = z
  .string()
  .trim()
  .regex(
    new RegExp('^[0-9]{' + CODE_LENGTH + '}$'),
    `Enter the ${CODE_LENGTH}-digit code.`
  );

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    USERNAME_RE,
    '3–20 characters: lowercase letters, digits, _, starting with a letter.'
  )
  .refine((u) => !RESERVED_USERNAMES.has(u), 'That name is reserved.');

/** 8 chars from the unambiguous alphabet (doc 06); lenient on input. */
export const joinCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6,8}$/, 'Class codes are 6–8 letters and digits.');

export const signInSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password.').max(200),
});

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    terms: z.literal('on', {
      error: 'Please accept the Terms and Privacy Policy.',
    }),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: "Passwords don't match.",
  });

export const resetSchema = z
  .object({
    email: emailSchema,
    code: codeSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: "Passwords don't match.",
  });

/** First message per field, for inline errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    out[key] ??= issue.message;
  }
  return out;
}

/** FormData → plain object of strings (files ignored). */
export function formObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries())
    if (typeof v === 'string') out[k] = v;
  return out;
}
