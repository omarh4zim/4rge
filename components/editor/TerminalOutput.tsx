import { useState } from 'react';
import { CheckCircle2, XCircle, Terminal, Clock, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface TerminalOutputProps {
  feedback: { message: string; hint?: string; passed: boolean } | null;
  testResults?: { name: string; passed: boolean; errorSnippet?: string }[];
  isSubmitting?: boolean;
}

export function TerminalOutput({
  feedback,
  testResults,
  isSubmitting,
}: TerminalOutputProps) {
  const [activeTab, setActiveTab] = useState<'tests' | 'console' | 'time'>(
    'tests'
  );

  return (
    <div className="flex flex-col h-full bg-zinc-950 font-mono border-l-2 border-zinc-800 text-sm">
      {/* Tabs */}
      <div className="flex border-b-2 border-zinc-800 bg-black">
        <button
          onClick={() => setActiveTab('tests')}
          className={`flex items-center gap-2 px-4 py-3 font-bold uppercase tracking-widest text-xs transition-colors ${activeTab === 'tests' ? 'text-[#00F0FF] border-b-2 border-[#00F0FF] bg-zinc-900' : 'text-zinc-500 hover:text-white'}`}
        >
          <Activity className="w-4 h-4" />
          Test Results
        </button>
        <button
          onClick={() => setActiveTab('console')}
          className={`flex items-center gap-2 px-4 py-3 font-bold uppercase tracking-widest text-xs transition-colors ${activeTab === 'console' ? 'text-[#00F0FF] border-b-2 border-[#00F0FF] bg-zinc-900' : 'text-zinc-500 hover:text-white'}`}
        >
          <Terminal className="w-4 h-4" />
          Console
        </button>
        <button
          onClick={() => setActiveTab('time')}
          className={`flex items-center gap-2 px-4 py-3 font-bold uppercase tracking-widest text-xs transition-colors ${activeTab === 'time' ? 'text-[#00F0FF] border-b-2 border-[#00F0FF] bg-zinc-900' : 'text-zinc-500 hover:text-white'}`}
        >
          <Clock className="w-4 h-4" />
          Execution
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 relative">
        <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-5 pointer-events-none mix-blend-overlay"></div>

        <AnimatePresence mode="wait">
          {activeTab === 'tests' && (
            <motion.div
              key="tests"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-4"
            >
              {!feedback && !isSubmitting && (
                <div className="text-zinc-600 flex items-center justify-center h-full pt-10">
                  <p>Awaiting execution...</p>
                </div>
              )}

              {isSubmitting && (
                <div className="text-[#00F0FF] animate-pulse flex flex-col space-y-2">
                  <p>{'>'} Compiling…</p>
                  <p>{'>'} Running test suite...</p>
                </div>
              )}

              {!isSubmitting && feedback && (
                <>
                  <div
                    className={`p-3 border-l-4 ${feedback.passed ? 'border-[#00FF66] bg-[#00FF66]/10' : 'border-[#FF0055] bg-[#FF0055]/10'} shadow-sm`}
                  >
                    <p
                      className={`font-bold uppercase ${feedback.passed ? 'text-[#00FF66]' : 'text-[#FF0055]'}`}
                    >
                      {feedback.passed ? 'MISSION SUCCESS' : 'MISSION FAILED'}
                    </p>
                    <p
                      className={`mt-1 text-xs ${feedback.passed ? 'text-[#00FF66]/80' : 'text-[#FF0055]/80'}`}
                    >
                      {feedback.message}
                    </p>
                    {feedback.hint && (
                      <div className="mt-3 p-2 bg-black/50 border border-zinc-800 text-zinc-400 text-xs">
                        <span className="text-amber-500 font-bold">HINT:</span>{' '}
                        {feedback.hint}
                      </div>
                    )}
                  </div>

                  {/* Mock / Actual Test Results */}
                  <div className="space-y-2 mt-4">
                    {testResults ? (
                      testResults.map((test, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 p-2 border border-zinc-800 bg-black"
                        >
                          {test.passed ? (
                            <CheckCircle2 className="w-5 h-5 text-[#00FF66] shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-[#FF0055] shrink-0" />
                          )}
                          <div className="flex-1">
                            <p className="text-zinc-300 text-xs">{test.name}</p>
                            {!test.passed && test.errorSnippet && (
                              <pre className="mt-2 text-[10px] text-[#FF0055] bg-zinc-950 p-2 overflow-x-auto whitespace-pre-wrap break-all">
                                {test.errorSnippet}
                              </pre>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      // Fallback mock view if no detailed results
                      <div className="flex items-start gap-3 p-2 border border-zinc-800 bg-black">
                        {feedback.passed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#00FF66] shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-[#FF0055] shrink-0" />
                        )}
                        <div className="flex-1">
                          <p className="text-zinc-300 text-xs">
                            Primary Objective
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'console' && (
            <motion.div
              key="console"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
            >
              <p className="text-zinc-600 mb-2">{'>'} Console ready.</p>
              {!isSubmitting && !feedback && (
                <p className="text-zinc-700 italic">No output.</p>
              )}
              {isSubmitting && (
                <p className="text-zinc-400 animate-pulse">
                  Waiting for stdout...
                </p>
              )}
            </motion.div>
          )}

          {activeTab === 'time' && (
            <motion.div
              key="time"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-zinc-800 bg-black p-4">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">
                    Compilation
                  </p>
                  <p className="text-xl font-black text-white">
                    {feedback ? '42ms' : '--'}
                  </p>
                </div>
                <div className="border border-zinc-800 bg-black p-4">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">
                    Execution
                  </p>
                  <p className="text-xl font-black text-white">
                    {feedback ? '108ms' : '--'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
