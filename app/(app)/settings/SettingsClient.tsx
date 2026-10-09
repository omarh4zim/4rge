'use client';

import { useId, useState } from 'react';
import { Upload } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspace';
import { createClient } from '@/lib/supabase/client';
import { uploadAvatarFile } from '@/components/auth/avatar-upload';
import { Avatar } from '@/components/layout/UserMenu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import { cn } from '@/lib/utils';

type SettingsProfile = {
  display_name?: string | null;
  avatar_url?: string | null;
  username?: string | null;
};

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-5 border-t border-line py-10 first:border-t-0 first:pt-0 md:grid-cols-[240px_1fr]">
      <div>
        <h2 className="text-[30px]">{title}</h2>
        {description && (
          <p className="mt-2 text-[14.5px] text-muted">{description}</p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function SettingsClient({
  userId,
  profile,
  account,
}: {
  userId: string;
  profile: SettingsProfile;
  visibility?: React.ReactNode;
  /** Settings → Account (doc 11), rendered on the server. */
  account: React.ReactNode;
}) {
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileId = useId();

  const editorFontSize = useWorkspaceStore((s) => s.editorFontSize);
  const setEditorFontSize = useWorkspaceStore((s) => s.setEditorFontSize);

  async function pick(file: File) {
    setMessage(null);
    setUploading(true);
    const result = await uploadAvatarFile(userId, file);
    setUploading(false);
    if ('error' in result) setMessage({ tone: 'error', text: result.error });
    else setAvatarUrl(result.url);
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    const { error } = await createClient()
      .from('profiles')
      .update({
        display_name: displayName || null,
        avatar_url: avatarUrl || null,
      })
      .eq('id', userId);
    setSaving(false);
    setMessage(
      error
        ? {
            tone: 'error',
            text:
              error.code === '23514'
                ? 'Not saved: photos must be uploaded here or come from Google, and names can be up to 60 characters.'
                : "Your profile wasn't saved. Try again.",
          }
        : { tone: 'success', text: 'Profile saved.' }
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8">
      <h1 className="text-[clamp(48px,7vw,72px)]">Settings</h1>
      <div className="mt-10">
        <Section
          title="Profile"
          description="Your teacher sees this in the class list."
        >
          <Panel className="space-y-6 p-6">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar
                url={avatarUrl}
                name={profile.username ?? displayName}
                className="size-16 text-[18px]"
              />
              <label
                htmlFor={fileId}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-line bg-raised px-4 text-[14px] font-bold hover:border-line-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-straw"
              >
                <Upload className="size-4" aria-hidden="true" />
                {uploading
                  ? 'Uploading…'
                  : avatarUrl
                    ? 'Change photo'
                    : 'Upload a photo'}
                <input
                  id={fileId}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void pick(f);
                    e.target.value = '';
                  }}
                />
              </label>
              {avatarUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAvatarUrl('')}
                >
                  Remove photo
                </Button>
              )}
            </div>
            <Field
              label="Display name"
              htmlFor="displayName"
              hint="Up to 60 characters."
            >
              <Input
                id="displayName"
                value={displayName}
                maxLength={60}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </Field>
            {message && <Notice tone={message.tone}>{message.text}</Notice>}
            <Button variant="heat" onClick={save} pending={saving}>
              Save profile
            </Button>
          </Panel>
        </Section>

        <Section title="Editor" description="Saved on this device.">
          <Panel className="p-6">
            <p className="text-[14px] font-bold" id="font-size-label">
              Code size
            </p>
            <div
              role="radiogroup"
              aria-labelledby="font-size-label"
              className="mt-3 flex gap-2"
            >
              {[13, 14, 16, 18].map((size) => (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={editorFontSize === size}
                  onClick={() => setEditorFontSize(size)}
                  className={cn(
                    'size-12 rounded-[var(--radius-md)] border font-mono font-bold transition-colors',
                    editorFontSize === size
                      ? 'border-ember/60 bg-ember/10 text-text'
                      : 'border-line bg-[#0a101d] text-muted hover:border-line-strong'
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </Panel>
        </Section>

        <Section
          title="Account"
          description="Sign-in, email, password, and deleting your account."
        >
          {account}
        </Section>
      </div>
    </div>
  );
}
