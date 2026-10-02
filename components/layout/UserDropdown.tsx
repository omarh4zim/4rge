/**
 * 4RGE User Dropdown
 * Sits in the AppShell top bar. Links: Dashboard, Profile, Settings, Sign Out.
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, Settings, User, LayoutDashboard } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface UserDropdownProps {
  avatarUrl?: string;
  handle?: string;
}

export function UserDropdown({ avatarUrl, handle }: UserDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const initials = handle ? handle.slice(0, 2).toUpperCase() : 'ID';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open user menu"
        aria-haspopup="true"
        aria-expanded={isOpen}
        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF] focus-visible:outline-offset-2 press-down"
      >
        <Avatar className="h-8 w-8 rounded-none border-2 border-[#262B38] bg-[#0B0D12] hover:border-[#00F0FF] transition-colors [box-shadow:var(--shadow-brutal-sm)]">
          <AvatarImage
            src={avatarUrl ?? ''}
            alt={`@${handle}`}
            className="object-cover"
          />
          <AvatarFallback className="rounded-none bg-[#1A1E28] text-[#00F0FF] font-mono font-bold text-xs">
            {initials}
          </AvatarFallback>
        </Avatar>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label="User menu"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full right-0 mt-2 w-52 bg-[#0B0D12] border-2 border-[#262B38] [box-shadow:var(--shadow-brutal)] z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b-2 border-[#262B38] border-dashed bg-[#12151C]">
              <p className="text-sm text-[#E8EAF0] font-mono truncate">
                @{handle ?? 'operator'}
              </p>
              <p className="text-[9px] text-[#8A92A6] font-mono tracking-widest uppercase mt-0.5">
                Operator
              </p>
            </div>

            {/* Links */}
            <div className="py-1">
              <Link
                href="/dashboard"
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="w-full px-4 py-2.5 text-left text-xs font-mono text-[#8A92A6] hover:text-[#00F0FF] hover:bg-[#1A1E28] transition-colors flex items-center gap-3 tracking-wider uppercase"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden />
                Dashboard
              </Link>
              <Link
                href={`/u/${encodeURIComponent(handle ?? '')}`}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="w-full px-4 py-2.5 text-left text-xs font-mono text-[#8A92A6] hover:text-[#00F0FF] hover:bg-[#1A1E28] transition-colors flex items-center gap-3 tracking-wider uppercase"
              >
                <User className="h-3.5 w-3.5" aria-hidden />
                Profile
              </Link>
              <Link
                href="/settings"
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="w-full px-4 py-2.5 text-left text-xs font-mono text-[#8A92A6] hover:text-[#00FF66] hover:bg-[#1A1E28] transition-colors flex items-center gap-3 tracking-wider uppercase"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden />
                Settings
              </Link>
            </div>

            {/* Sign Out */}
            <div className="border-t-2 border-[#262B38] border-dashed py-1">
              <button
                role="menuitem"
                onClick={handleSignOut}
                className="w-full px-4 py-2.5 text-left text-xs font-mono text-[#FF0055] hover:bg-[#FF0055]/10 transition-colors flex items-center gap-3 tracking-wider uppercase font-bold"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden />
                Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
