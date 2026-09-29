"use client";

import { useState } from "react";
import { useWorkspaceStore } from "@/store/workspace";
import { createClient } from "@/lib/supabase/client";
import { Settings, Save, AlertTriangle } from "lucide-react";

export function SettingsClient({ user, profile }: { user: any, profile: any }) {
  const [displayName, setDisplayName] = useState(profile.display_name || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  const editorFontSize = useWorkspaceStore(state => state.editorFontSize);
  const setEditorFontSize = useWorkspaceStore(state => state.setEditorFontSize);
  
  const soundEnabled = useWorkspaceStore(state => state.soundEnabled);
  const setSoundEnabled = useWorkspaceStore(state => state.setSoundEnabled);

  const handleSaveProfile = async () => {
    setIsSaving(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName, avatar_url: avatarUrl })
      .eq("id", user.id);
      
    if (error) {
      setMessage("Error updating profile.");
    } else {
      setMessage("Profile updated successfully.");
    }
    setIsSaving(false);
  };

  const handleResetProgress = () => {
    if (confirm("Are you sure you want to completely reset all your progress? This CANNOT be undone.")) {
      alert("Progress reset request received. (Placeholder action)");
    }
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
            <div className="space-y-2">
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">Display Name</label>
              <input 
                type="text" 
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-[#0B0D12] border-2 border-[#262B38] p-3 text-[#E8EAF0] font-mono focus:border-[#00F0FF] focus:outline-none transition-colors"
                placeholder="How you appear on leaderboards"
              />
            </div>
            
            <div className="space-y-2">
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">Avatar URL</label>
              <input 
                type="text" 
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full bg-[#0B0D12] border-2 border-[#262B38] p-3 text-[#E8EAF0] font-mono focus:border-[#00F0FF] focus:outline-none transition-colors"
                placeholder="https://example.com/avatar.png"
              />
            </div>

            <button 
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-3 bg-[#00F0FF] text-black font-black text-xs uppercase tracking-widest border-2 border-[#00F0FF] hover:bg-transparent hover:text-[#00F0FF] transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
            {message && <p className="font-mono text-xs text-[#00FF66] uppercase">{message}</p>}
          </div>
        </section>

        {/* Preferences */}
        <section>
          <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
            Local Preferences
          </h2>
          <div className="border-2 border-[#262B38] bg-[#12151C] p-6 space-y-6 shadow-[4px_4px_0_0_#262B38]">
            <div className="space-y-2">
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">Editor Font Size</label>
              <div className="flex gap-3">
                {[12, 14, 16, 18].map(size => (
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
              <label className="font-mono text-xs font-bold text-[#E8EAF0] uppercase tracking-widest">Sound Effects</label>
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

        {/* Danger Zone */}
        <section>
          <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#FF0055] mb-3 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5" /> Danger Zone
          </h2>
          <div className="border-2 border-[#FF0055] bg-[#FF0055]/5 p-6 shadow-[4px_4px_0_0_#FF0055]">
            <p className="text-sm text-[#E8EAF0] mb-4">
              Resetting your progress will delete all quest completions, streak data, and earned XP. 
            </p>
            <button 
              onClick={handleResetProgress}
              className="px-6 py-3 bg-[#FF0055] text-white font-black text-xs uppercase tracking-widest border-2 border-[#FF0055] hover:bg-transparent hover:text-[#FF0055] transition-colors"
            >
              Reset All Progress
            </button>
          </div>
        </section>

      </div>
    </div>
  );
}
