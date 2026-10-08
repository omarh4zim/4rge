'use client';

import { useState } from 'react';
import { useWorkspaceStore } from '@/store/workspace';
import { createClient } from '@/lib/supabase/client';
import { Settings, Save } from 'lucide-react';
import { AvatarPicker } from '@/components/auth/OnboardingWizard';
import { uploadAvatarFile } from '@/components/auth/avatar-upload';

type SettingsProfile = {
  display_name?: string | null;
  avatar_url?: string | null;
};

export function SettingsClient({
  userId,
  profile,
  visibility,
  account,
}: {
  userId: string;
  profile: SettingsProfile;
  /** Public-profile opt-in (doc 04). */
  visibility?: React.ReactNode;
  /** Settings → Account (doc 11), rendered on the server. */
  account: React.ReactNode;
}) {
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '');
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  const editorFontSize = useWorkspaceStore((state) => state.editorFontSize);
  const setEditorFontSize = useWorkspaceStore(
    (state) => state.setEditorFontSize
  );

  const soundEnabled = useWorkspaceStore((state) => state.soundEnabled);
  const setSoundEnabled = useWorkspaceStore((state) => state.setSoundEnabled);

  const handleSaveProfile = async () => {
    setIsSaving(true);
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName, avatar_url: avatarUrl || null })
      .eq('id', userId);

    if (error) {
      // 23514: the profile guard rejected a field (e.g. an avatar linked
      // from another site, or a name over 60 characters).
      setMessage(
        error.code === '23514'
          ? "That wasn't saved: photos must be uploaded to 4RGE or come from Google/GitHub, and names can be up to 60 characters."
          : 'Error updating profile.'
      );
    } else {
      setMessage('Profile updated successfully.');
    }
    setIsSaving(false);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      <div className="flex items-center h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12] sticky top-0 z-10">
        <h1 className="text-sm font-black uppercase tracking-widest text-[#E8EAF0] flex items-center gap-2">
          <Settings className="w-4 h-4" /> Settings
        </h1>
      </div>

      <div className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-8">
        {/* Profile Settings */}
        <section>
          <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
            Public Profile
          </h2>
          <div className="border-2 border-[#262B38] bg-[#12151C] p-6 space-y-6 shadow-[4px_4px_0_0_#262B38]">
            {visibility}
            <div className="space-y-2 pt-6 border-t-2 border-[#262B38]">
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-[#0B0D12] border-2 border-[#262B38] p-3 text-[#E8EAF0] font-mono focus:border-[#00F0FF] focus:outline-none transition-colors"
                placeholder="How you appear on leaderboards"
              />
            </div>

            <AvatarPicker
              avatarUrl={avatarUrl}
              initial={(displayName || '?').charAt(0).toUpperCase()}
              uploading={uploading}
              error={avatarError}
              onPick={async (file) => {
                setAvatarError(null);
                setUploading(true);
                const result = await uploadAvatarFile(userId, file);
                setUploading(false);
                if ('error' in result) setAvatarError(result.error);
                else setAvatarUrl(result.url);
              }}
              onClear={() => setAvatarUrl('')}
            />

            <button
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-3 bg-[#00F0FF] text-black font-black text-xs uppercase tracking-widest border-2 border-[#00F0FF] hover:bg-transparent hover:text-[#00F0FF] transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Profile'}
            </button>
            {message && (
              <p className="font-mono text-xs text-[#00FF66] uppercase">
                {message}
              </p>
            )}
          </div>
        </section>

        {/* Preferences */}
        <section>
          <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
            Local Preferences
          </h2>
          <div className="border-2 border-[#262B38] bg-[#12151C] p-6 space-y-6 shadow-[4px_4px_0_0_#262B38]">
            <div className="space-y-2">
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">
                Editor Font Size
              </label>
              <div className="flex gap-3">
                {[12, 14, 16, 18].map((size) => (
                  <button
                    key={size}
                    onClick={() => setEditorFontSize(size)}
                    className={`w-12 h-12 flex items-center justify-center border-2 font-mono font-bold transition-transform hover:-translate-y-1 ${editorFontSize === size ? 'border-[#00FF66] bg-[#00FF66]/10 text-[#00FF66] shadow-[2px_2px_0_0_#00FF66]' : 'border-[#262B38] bg-[#0B0D12] text-[#8A92A6]'}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t-2 border-[#262B38]">
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">
                Sound Effects
              </label>
              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setSoundEnabled(true)}
                  className={`px-4 py-2 border-2 font-mono text-xs font-bold uppercase transition-colors ${soundEnabled ? 'border-[#00F0FF] bg-[#00F0FF]/10 text-[#00F0FF]' : 'border-[#262B38] bg-[#0B0D12] text-[#8A92A6]'}`}
                >
                  Enabled
                </button>
                <button
                  onClick={() => setSoundEnabled(false)}
                  className={`px-4 py-2 border-2 font-mono text-xs font-bold uppercase transition-colors ${!soundEnabled ? 'border-[#FF0055] bg-[#FF0055]/10 text-[#FF0055]' : 'border-[#262B38] bg-[#0B0D12] text-[#8A92A6]'}`}
                >
                  Muted
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Account */}
        <section>
          <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
            Account
          </h2>
          {account}
        </section>
      </div>
    </div>
  );
}
