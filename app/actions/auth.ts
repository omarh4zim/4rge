"use server";
import { createClient } from "@/lib/supabase/server";

export async function signUpAndSetUsername(
  email: string,
  password: string,
  username: string,
  emailRedirectTo: string
): Promise<{ error?: string; requiresEmailConfirmation?: boolean }> {
  const supabase = await createClient();

  // 1. Validate username format
  if (!/^[a-z0-9]{3,15}$/.test(username)) {
    return { error: "Username must be 3-15 lowercase alphanumeric characters." };
  }

  // 2. Check uniqueness FIRST
  const { count, error: countError } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("username", username);
  if (countError) return { error: "Failed to verify username uniqueness." };
  if (count && count > 0) return { error: "Username is already taken." };

  // 3. Sign up
  const { data, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
    }
  });
  if (signUpError) return { error: signUpError.message };

  const userId = data.user?.id;
  if (!userId) return { error: "Signup succeeded but no user ID returned." };

  // 4. Write username (profile row guaranteed to exist via DB trigger)
  const { error: updateError } = await supabase
    .from("profiles")
    .update({ username })
    .eq("id", userId);
  if (updateError) return { error: "Failed to set username." };

  if (!data.session) {
    return { requiresEmailConfirmation: true };
  }

  return {};
}
