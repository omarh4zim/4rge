import { createClient } from '@/lib/supabase/client';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/**
 * Uploads a photo to the user's own folder in the public avatars bucket
 * (storage policy + profile guard both require `<user_id>/…`).
 */
export async function uploadAvatarFile(
  userId: string,
  file: File
): Promise<{ url: string } | { error: string }> {
  if (!file.type.startsWith('image/'))
    return { error: 'Pick an image (PNG, JPG, WebP or GIF).' };
  if (file.size > MAX_AVATAR_BYTES)
    return { error: 'That image is over 2 MB. Pick a smaller one.' };
  const ext =
    file.name
      .split('.')
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'png';
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const supabase = createClient();
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { contentType: file.type });
  if (error) return { error: "Upload didn't work. Try another image." };
  return {
    url: supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl,
  };
}
