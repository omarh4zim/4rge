"use client";

import { useEffect, useState } from "react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { useWorkspaceStore } from "@/store/workspace";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { FlutterLitePreview } from "@/components/editor/FlutterLitePreview";
import { TerminalOutput } from "@/components/editor/TerminalOutput";
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import { QuestCompletionModal } from "@/components/ui/QuestCompletionModal";
import Link from "next/link";
import { ChevronLeft, Zap, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const cleanProps = (props: any) => {
  const { node, index, siblingCount, position, inline, isBlock, ...rest } = props;
  return rest;
};

const markdownComponents = {
  h1: (props: any) => <h1 className="text-xl font-black mb-4 text-white uppercase tracking-tight" {...cleanProps(props)} />,
  h2: (props: any) => <h2 className="text-lg font-bold mb-3 mt-4 text-[#00F0FF] uppercase tracking-wider" {...cleanProps(props)} />,
  h3: (props: any) => <h3 className="text-sm font-bold mb-2 mt-3 text-white uppercase tracking-widest" {...cleanProps(props)} />,
  p: (props: any) => <div className="mb-4 text-sm leading-relaxed text-zinc-400" {...cleanProps(props)} />,
  ul: (props: any) => <ul className="list-disc pl-5 mb-4 text-sm text-zinc-400 space-y-2 marker:text-[#00F0FF]" {...cleanProps(props)} />,
  ol: (props: any) => <ol className="list-decimal pl-5 mb-4 text-sm text-zinc-400 space-y-2 marker:text-[#FF0055]" {...cleanProps(props)} />,
  li: (props: any) => <li className="" {...cleanProps(props)} />,
  pre: (props: any) => <pre className="bg-black border-2 border-zinc-800 text-zinc-300 p-4 font-mono overflow-x-auto my-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-[11px]" {...cleanProps(props)} />,
  code: (props: any) => {
    const { className, ...rest } = cleanProps(props);
    const isBlock = /language-/.test(className || '');
    return isBlock ? (
      <code className={className} {...rest} />
    ) : (
      <code className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[11px] font-mono text-[#00FF66]" {...rest} />
    );
  },
  blockquote: (props: any) => <blockquote className="border-l-4 border-[#F59E0B] bg-[#F59E0B]/10 pl-4 py-2 my-4 italic text-zinc-300" {...cleanProps(props)} />,
  details: (props: any) => <details className="my-4 border border-zinc-800 bg-zinc-900/50 p-4 rounded group" {...cleanProps(props)} />,
  summary: (props: any) => <summary className="cursor-pointer text-[#F59E0B] font-bold font-mono text-xs uppercase tracking-widest outline-none group-open:mb-2" {...cleanProps(props)} />
};

export function WorkspaceLayout() {
  const [isMobile, setIsMobile] = useState(false);
  const activeTab = useWorkspaceStore((state) => state.activeMobileTab);
  const setActiveTab = useWorkspaceStore((state) => state.setActiveMobileTab);
  const code = useWorkspaceStore((state) => state.code);
  const instructions = useWorkspaceStore((state) => state.instructions);
  const questId = useWorkspaceStore((state) => state.questId);
  const defaultXpBounty = useWorkspaceStore((state) => state.xpBounty);
  const track = useWorkspaceStore((state) => state.track);
  const title = useWorkspaceStore((state) => state.title);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string, hint?: string, passed: boolean } | null>(null);
  const [testResults, setTestResults] = useState<any[] | undefined>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [xpEarned, setXpEarned] = useState(defaultXpBounty);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const setCode = useWorkspaceStore((state) => state.setCode);
  const starterCode = useWorkspaceStore((state) => state.starterCode);
  const triggerSubmit = useWorkspaceStore((state) => state.triggerSubmit);
  const triggerRun = useWorkspaceStore((state) => state.triggerRun);

  useEffect(() => {
    if (triggerSubmit > 0) {
      handleSubmit();
    }
  }, [triggerSubmit]);

  useEffect(() => {
    if (triggerRun > 0) {
      // Run is essentially the same as submit for now, or just updates the preview in Track B
      if (track === 'A') {
        handleSubmit();
      }
    }
  }, [triggerRun]);

  const handleReset = () => {
    if (confirm('Are you sure you want to reset your code? This cannot be undone.')) {
      setCode(starterCode);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setFeedback(null);
    setTestResults(undefined);

    const freshCode = useWorkspaceStore.getState().code;

    try {
      const res = await fetch(`/api/quests/${questId}/submit`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: freshCode }) 
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setFeedback({
          passed: false,
          message: data.error || 'Server error occurred'
        });
        return;
      }

      setTestResults(data.testResults);

      if (!data.passed) {
        const failedTest = data.testResults?.find((r: any) => !r.passed);
        setFeedback({
          passed: false,
          message: failedTest ? `Test failed: ${failedTest.name}` : 'Tests failed',
          hint: failedTest?.errorSnippet ? failedTest.errorSnippet.substring(0, 200) : data.error
        });
        return;
      }

      if (data.xpEarned !== undefined) {
        setXpEarned(data.xpEarned);
      }

      setFeedback({
        passed: true,
        message: 'ALL SYSTEMS NOMINAL. OBJECTIVE COMPLETE.'
      });
      
      setIsModalOpen(true);
    } catch (e: any) {
      setFeedback({
        passed: false,
        message: 'Network error while saving progress.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const InstructionsPanel = () => (
    <div className="flex h-full flex-col justify-between bg-zinc-950 border-r-2 border-zinc-800 font-mono">
      <div className="flex-1 overflow-y-auto p-6 relative">
        <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-5 pointer-events-none mix-blend-overlay"></div>
        <div className="relative z-10">
          <div className="inline-block px-2 py-1 bg-zinc-900 border border-zinc-800 text-zinc-500 text-[10px] uppercase tracking-widest mb-4">
            Mission Briefing
          </div>
          {instructions ? (
            <ReactMarkdown rehypePlugins={[rehypeRaw]} components={markdownComponents}>{instructions}</ReactMarkdown>
          ) : (
            <p className="text-zinc-500 text-xs italic">Loading mission parameters...</p>
          )}
          
          {feedback && track === 'B' && (
            <div className={`mt-6 p-4 border-l-4 ${feedback.passed ? 'bg-[#00FF66]/10 border-[#00FF66] text-[#00FF66]' : 'bg-[#FF0055]/10 border-[#FF0055] text-[#FF0055]'}`}>
              <div className="font-bold tracking-widest uppercase text-xs mb-1">{feedback.passed ? 'MISSION SUCCESS' : 'CRITICAL ERROR'}</div>
              <p className="text-xs">{feedback.message}</p>
              {!feedback.passed && feedback.hint && (
                <div className="mt-3 text-[10px] bg-black border border-zinc-800 p-2 text-zinc-400">
                  <span className="text-[#F59E0B] font-bold">HINT:</span> {feedback.hint}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="p-4 border-t-2 border-zinc-800 bg-black flex gap-3 z-10">
        <button 
          onClick={handleReset}
          className="px-4 py-3 bg-zinc-900 text-white font-bold text-xs uppercase tracking-widest border-2 border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800 transition-colors"
        >
          RESET
        </button>
        <motion.button 
          onClick={handleSubmit}
          disabled={isSubmitting || !questId}
          whileHover={{ x: -2, y: -2, boxShadow: "4px 4px 0px 0px rgba(0,255,102,1)" }}
          whileTap={{ x: 2, y: 2, boxShadow: "0px 0px 0px 0px rgba(0,255,102,1)" }}
          className="flex-1 px-4 py-3 bg-[#00FF66] text-black font-black text-xs uppercase tracking-widest border-2 border-[#00FF66] hover:bg-transparent hover:text-[#00FF66] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
             <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : <CheckCircle2 className="w-4 h-4" />}
          {isSubmitting ? 'VALIDATING...' : 'SUBMIT CODE'}
        </motion.button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full flex-col bg-black font-sans selection:bg-[#00F0FF] selection:text-black">
      {/* Top Header Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b-2 border-zinc-800 px-4 bg-zinc-950 z-20">
        <div className="flex items-center gap-4">
          <Link href="/courses" className="flex items-center justify-center w-8 h-8 bg-zinc-900 border-2 border-zinc-800 text-zinc-400 hover:text-[#00F0FF] hover:border-[#00F0FF] transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              <span>{track ? `TRACK ${track}` : "CURRICULUM"}</span>
              <span>/</span>
              <span>Module 1</span>
            </div>
            <h1 className="text-sm font-black text-white uppercase tracking-tight">{title || 'Loading Quest...'}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-black border-2 border-[#FF0055] px-3 py-1 shadow-[2px_2px_0px_0px_rgba(255,0,85,1)]">
            <span className="text-[#FF0055] font-black text-sm uppercase tracking-widest shrink-0 font-mono">TRACK {track || 'A'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#00FF66] border-2 border-zinc-800 bg-zinc-900 px-3 py-1 font-mono text-sm font-black tracking-widest">
            <Zap className="h-4 w-4 fill-current" />
            <span>+{defaultXpBounty} XP</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex-1 w-full overflow-hidden">
        {/* @ts-ignore */}
        <ResizablePanelGroup direction={"horizontal" as any} className="w-full h-full">
          <ResizablePanel defaultSize={30} minSize={20}>
            <InstructionsPanel />
          </ResizablePanel>
          
          <ResizableHandle className="w-2 bg-zinc-800 hover:bg-[#00F0FF] transition-colors flex items-center justify-center">
             <div className="w-0.5 h-8 bg-zinc-600 rounded-full" />
          </ResizableHandle>
          
          <ResizablePanel defaultSize={40} minSize={30}>
            <div className="h-full bg-black relative">
              <CodeEditor />
            </div>
          </ResizablePanel>
          
          <ResizableHandle className="w-2 bg-zinc-800 hover:bg-[#00F0FF] transition-colors flex items-center justify-center">
             <div className="w-0.5 h-8 bg-zinc-600 rounded-full" />
          </ResizableHandle>
          
          <ResizablePanel defaultSize={30} minSize={25}>
            {track === 'A' ? (
              <TerminalOutput feedback={feedback} testResults={testResults} isSubmitting={isSubmitting} />
            ) : (
              <FlutterLitePreview />
            )}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      <QuestCompletionModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onNextQuest={() => {
          setIsModalOpen(false);
          window.location.href = '/courses'; 
        }}
        xpEarned={xpEarned}
        streakCount={3} 
      />
    </div>
  );
}
