export type OAuthProvider = 'google' | 'github';
export type EnabledProviders = Record<OAuthProvider, boolean>;

/**
 * Which OAuth providers the Supabase project has switched on, from Auth's
 * public /settings endpoint. Lets the UI explain "GitHub isn't set up yet"
 * instead of sending people to a raw JSON error page.
 * If the lookup fails, both buttons are shown and Supabase has the last word.
 */
export async function getEnabledProviders(): Promise<EnabledProviders> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { google: true, github: true };
  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const body = (await res.json()) as {
      external?: Partial<Record<OAuthProvider, boolean>>;
    };
    return {
      google: body.external?.google === true,
      github: body.external?.github === true,
    };
  } catch (e) {
    console.error('could not read auth provider settings:', e);
    return { google: true, github: true };
  }
}
