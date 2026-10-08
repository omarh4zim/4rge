'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { AlertOctagon } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-4 relative overflow-hidden font-mono">
      {/* Neo-Brutalist Background Effects */}
      <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-5 pointer-events-none mix-blend-overlay"></div>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, type: 'spring', bounce: 0.5 }}
        className="relative z-10 w-full max-w-lg bg-zinc-950 border-2 border-[#FF0055] p-8 shadow-[8px_8px_0px_0px_rgba(255,0,85,1)] text-center flex flex-col items-center"
      >
        <div className="mb-6 flex items-center justify-center bg-[#FF0055] p-4 shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] border-2 border-transparent">
          <AlertOctagon className="h-12 w-12 text-black" />
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="inline-block px-2 py-1 bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055] text-[10px] font-bold tracking-widest uppercase mb-4"
        >
          Fatal Error: 404
        </motion.div>

        <h1 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter mb-2">
          Sector Not Found
        </h1>

        <p className="text-sm text-zinc-400 mb-8 max-w-sm">
          The operational sector you are attempting to access does not exist or
          has been redacted from the system.
        </p>

        <Link href="/">
          <motion.div
            whileHover={{
              x: -2,
              y: -2,
              boxShadow: '4px 4px 0px 0px rgba(0,240,255,1)',
            }}
            whileTap={{
              x: 2,
              y: 2,
              boxShadow: '0px 0px 0px 0px rgba(0,240,255,1)',
            }}
            className="flex items-center justify-center h-14 px-8 bg-[#00F0FF] text-black font-black uppercase tracking-widest border-2 border-[#00F0FF] hover:bg-transparent hover:text-[#00F0FF] transition-colors cursor-pointer"
          >
            RETURN TO BASE
          </motion.div>
        </Link>
      </motion.div>
    </div>
  );
}
