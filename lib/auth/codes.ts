/**
 * Email codes (ADR-004). Must match Supabase Auth: "Email OTP length" and
 * "Email OTP expiration" (dashboard, and supabase/config.toml locally).
 */
export const CODE_LENGTH = 8;
export const CODE_TTL_MINUTES = 10;

/** "an 8-digit code", "a 6-digit code": the article depends on how the number sounds. */
export const CODE_NOUN = `${[8, 11, 18].includes(CODE_LENGTH) ? 'an' : 'a'} ${CODE_LENGTH}-digit code`;
