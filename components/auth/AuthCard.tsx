"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import { signUpAndSetUsername } from "@/app/actions/auth";

export function AuthCard() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [mounted, setMounted] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleOAuth = async (provider: 'github' | 'google') => {
    setIsLoading(true);
    setError("");
    const redirectTo = next
      ? `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      : `${location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      }
    });
    if (error) {
      setError(error.message);
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setMessage("");

    if (isSignUp) {
      const emailRedirectTo = next
        ? `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`
        : `${location.origin}/auth/callback`;
        
      const result = await signUpAndSetUsername(email, password, username, emailRedirectTo);
      
      if (result.error) {
        setError(result.error);
      } else if (result.requiresEmailConfirmation) {
        setMessage("Check your email to confirm your account.");
      } else {
        router.push(next || "/dashboard");
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setError(error.message);
      else {
        router.push(next || "/courses");
        router.refresh();
      }
    }
    setIsLoading(false);
  };

  if (!mounted) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, type: "spring", bounce: 0.4 }}
      className="w-full max-w-md bg-zinc-950 border-2 border-white shadow-[8px_8px_0px_0px_rgba(0,240,255,1)] p-8 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-5 pointer-events-none mix-blend-overlay"></div>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

      <div className="relative z-10 space-y-2 text-center mb-8">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="inline-block px-2 py-1 bg-[#FF0055] text-black text-xs font-bold font-mono tracking-widest uppercase mb-2"
        >
          System Auth
        </motion.div>
        <h1 className="text-3xl font-black tracking-tight text-white uppercase font-mono">
          {isSignUp ? "INITIALIZE" : "ACCESS TERMINAL"}
        </h1>
        <p className="text-zinc-400 font-mono text-xs tracking-wider">
          {isSignUp ? "Create your operational account" : "Enter credentials for access"}
        </p>
      </div>
      
      <div className="relative z-10 flex flex-col gap-4">
        <motion.button 
          whileHover={{ x: -2, y: -2, boxShadow: "4px 4px 0px 0px rgba(255,255,255,1)" }}
          whileTap={{ x: 2, y: 2, boxShadow: "0px 0px 0px 0px rgba(255,255,255,1)" }}
          className="w-full flex items-center justify-center border-2 border-zinc-700 hover:border-white bg-zinc-900 text-white font-mono tracking-wider uppercase h-12 transition-colors disabled:opacity-50 disabled:pointer-events-none"
          onClick={() => handleOAuth('github')}
          disabled={isLoading}
        >
          <svg className="mr-3 h-5 w-5" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="github" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path fill="currentColor" d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"></path>
          </svg>
          Continue with GitHub
        </motion.button>
        
        <motion.button 
          whileHover={{ x: -2, y: -2, boxShadow: "4px 4px 0px 0px rgba(0,240,255,1)" }}
          whileTap={{ x: 2, y: 2, boxShadow: "0px 0px 0px 0px rgba(0,240,255,1)" }}
          className="w-full flex items-center justify-center border-2 border-zinc-700 hover:border-[#00F0FF] bg-zinc-900 text-white font-mono tracking-wider uppercase h-12 transition-colors disabled:opacity-50 disabled:pointer-events-none"
          onClick={() => handleOAuth('google')}
          disabled={isLoading}
        >
          <svg className="mr-3 h-5 w-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </motion.button>
        
        <div className="relative my-4 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t-2 border-zinc-800 border-dashed" />
          </div>
          <span className="relative bg-zinc-950 px-3 text-[10px] uppercase font-mono tracking-widest text-zinc-500">
            --- OR INITIALIZE VIA CREDENTIALS ---
          </span>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2 group">
            <Label htmlFor="email" className="text-zinc-400 font-mono uppercase tracking-widest text-[10px] group-focus-within:text-[#00FF66] transition-colors">Email</Label>
            <Input 
              id="email" 
              type="email" 
              placeholder="operator@4rge.local" 
              className="bg-zinc-900 border-2 border-zinc-800 text-white rounded-none focus-visible:ring-0 focus-visible:border-[#00FF66] h-12 font-mono placeholder:text-zinc-700 transition-colors"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
          </div>
          
          <AnimatePresence>
            {isSignUp && (
              <motion.div 
                initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
                animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
                exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                transition={{ duration: 0.2 }}
                className="space-y-2 group"
              >
                <Label htmlFor="username" className="text-zinc-400 font-mono uppercase tracking-widest text-[10px] group-focus-within:text-[#00FF66] transition-colors">Handle</Label>
                <Input 
                  id="username" 
                  type="text" 
                  placeholder="yourname" 
                  pattern="^[a-z0-9]{3,15}$"
                  title="3-15 lowercase alphanumeric characters"
                  className="bg-zinc-900 border-2 border-zinc-800 text-white rounded-none focus-visible:ring-0 focus-visible:border-[#00FF66] h-12 font-mono placeholder:text-zinc-700 transition-colors"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  required={isSignUp}
                />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="space-y-2 group">
            <Label htmlFor="password" className="text-zinc-400 font-mono uppercase tracking-widest text-[10px] group-focus-within:text-[#00FF66] transition-colors">Password</Label>
            <Input 
              id="password" 
              type="password" 
              className="bg-zinc-900 border-2 border-zinc-800 text-white rounded-none focus-visible:ring-0 focus-visible:border-[#00FF66] h-12 font-mono transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }} 
              className="border-l-4 border-[#FF0055] bg-[#FF0055]/10 p-3"
            >
              <p className="text-xs font-mono text-[#FF0055] uppercase">ERR: {error}</p>
            </motion.div>
          )}
          
          {message && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }} 
              className="border-l-4 border-[#00FF66] bg-[#00FF66]/10 p-3"
            >
              <p className="text-xs font-mono text-[#00FF66] uppercase">{message}</p>
            </motion.div>
          )}

          <motion.button 
            whileHover={{ x: -2, y: -2, boxShadow: "4px 4px 0px 0px rgba(0,255,102,1)" }}
            whileTap={{ x: 2, y: 2, boxShadow: "0px 0px 0px 0px rgba(0,255,102,1)" }}
            type="submit" 
            className="w-full bg-[#00FF66] text-black font-black uppercase font-mono tracking-widest h-12 border-2 border-[#00FF66] hover:bg-transparent hover:text-[#00FF66] transition-colors mt-2" 
            disabled={isLoading}
          >
            {isLoading ? "EXECUTING..." : (isSignUp ? "ESTABLISH LINK" : "AUTHENTICATE")}
          </motion.button>

          {!isSignUp && process.env.NODE_ENV !== "production" && (
            <motion.button
              type="button"
              whileHover={{ x: -2, y: -2, boxShadow: "4px 4px 0px 0px rgba(255,0,85,1)" }}
              whileTap={{ x: 2, y: 2, boxShadow: "0px 0px 0px 0px rgba(255,0,85,1)" }}
              className="w-full bg-zinc-900 text-white font-bold uppercase font-mono tracking-widest h-10 border-2 border-[#FF0055] hover:bg-[#FF0055] hover:text-black transition-colors mt-2 flex items-center justify-center gap-2 text-xs"
              onClick={async () => {
                setIsLoading(true);
                setError("");
                // Demo bypass logic (if actual dev account exists, or just route to courses for visual bypass, wait no we need auth)
                // Let's autofill and submit, or just try a dummy login. For demo purposes we can insert dummy text and submit.
                setEmail("demo@4rge.dev");
                setPassword("demo1234");
                // Wait for state to update, then just try sign in. If it fails, that's fine, at least it fills the fields.
                const { error } = await supabase.auth.signInWithPassword({ email: "demo@4rge.dev", password: "password123" });
                if (error) setError(error.message);
                else {
                  router.push("/courses");
                  router.refresh();
                }
                setIsLoading(false);
              }}
              disabled={isLoading}
            >
              Demo Bypass [DEV_ONLY]
            </motion.button>
          )}
        </form>
        
      </div>
      <div className="relative z-10 flex justify-center border-t-2 border-dashed border-zinc-800 pt-6 mt-8">
        <p className="text-[10px] font-mono text-zinc-500 tracking-widest uppercase">
          {isSignUp ? "Already operational?" : "New recruit?"}{" "}
          <button 
            type="button" 
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
              setMessage("");
            }}
            className="font-bold text-[#00F0FF] hover:text-white underline underline-offset-4 decoration-[#00F0FF]/50 decoration-2 transition-colors ml-2"
          >
            {isSignUp ? "AUTHENTICATE" : "INITIALIZE"}
          </button>
        </p>
      </div>
    </motion.div>
  );
}
