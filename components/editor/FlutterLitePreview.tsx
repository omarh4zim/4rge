"use client";

import { useState } from "react";
import { useWorkspaceStore } from "@/store/workspace";
import { Play, Smartphone, Monitor, Tablet, ZoomIn, ZoomOut } from "lucide-react";
import { motion } from "framer-motion";

export function FlutterLitePreview() {
  const code = useWorkspaceStore((state) => state.code);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Viewport states
  const [device, setDevice] = useState<'pixel' | 'iphone' | 'tablet'>('pixel');
  const [zoom, setZoom] = useState(1);

  const handleRunPreview = async () => {
    if (!code.includes('runApp')) return; // Basic check
    
    setIsCompiling(true);
    setError(null);
    
    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      
      if (data.success && data.previewUrl) {
        setPreviewUrl(`${data.previewUrl}?t=${Date.now()}`);
      } else {
        const diagnostic = (data.error || '').split('\\n').find((l: string) => l.includes('Error:')) || data.error?.substring(0, 200) || 'Compilation failed';
        setError(diagnostic);
        setPreviewUrl(null);
      }
    } catch (e: any) {
      setError('Network error during compilation');
      setPreviewUrl(null);
    } finally {
      setIsCompiling(false);
    }
  };

  const getDeviceDimensions = () => {
    switch(device) {
      case 'iphone': return 'w-[320px] h-[693px] rounded-[48px]'; // Rough 19.5:9
      case 'tablet': return 'w-[500px] h-[667px] rounded-[32px]'; // Rough 4:3
      case 'pixel': default: return 'w-[300px] h-[600px] rounded-[32px]'; // Default
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-zinc-950 border-l-2 border-zinc-800 font-mono">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between p-3 border-b-2 border-zinc-800 bg-black shrink-0">
        <div className="flex gap-2">
          <button 
            onClick={() => setDevice('pixel')}
            className={`p-2 border-2 ${device === 'pixel' ? 'border-[#00F0FF] text-[#00F0FF] bg-zinc-900' : 'border-zinc-800 text-zinc-500 hover:text-white'} transition-colors`}
            title="Pixel 8"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDevice('iphone')}
            className={`p-2 border-2 ${device === 'iphone' ? 'border-[#00F0FF] text-[#00F0FF] bg-zinc-900' : 'border-zinc-800 text-zinc-500 hover:text-white'} transition-colors`}
            title="iPhone 15"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDevice('tablet')}
            className={`p-2 border-2 ${device === 'tablet' ? 'border-[#00F0FF] text-[#00F0FF] bg-zinc-900' : 'border-zinc-800 text-zinc-500 hover:text-white'} transition-colors`}
            title="Tablet"
          >
            <Tablet className="w-4 h-4" />
          </button>
        </div>
        
        <div className="flex gap-2 items-center">
          <button onClick={() => setZoom(Math.max(0.5, zoom - 0.1))} className="p-1 text-zinc-500 hover:text-white"><ZoomOut className="w-4 h-4" /></button>
          <span className="text-[10px] text-zinc-400 w-8 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(Math.min(1.5, zoom + 0.1))} className="p-1 text-zinc-500 hover:text-white"><ZoomIn className="w-4 h-4" /></button>
        </div>

        <motion.button 
          onClick={handleRunPreview}
          disabled={isCompiling}
          whileHover={{ x: -2, y: -2, boxShadow: "4px 4px 0px 0px rgba(0,255,102,1)" }}
          whileTap={{ x: 2, y: 2, boxShadow: "0px 0px 0px 0px rgba(0,255,102,1)" }}
          className={`flex items-center gap-2 px-4 py-2 border-2 border-[#00FF66] font-bold text-xs uppercase tracking-widest transition-colors ${
            isCompiling 
              ? 'bg-transparent text-[#00FF66] animate-pulse pointer-events-none'
              : 'bg-[#00FF66] text-black hover:bg-transparent hover:text-[#00FF66]'
          }`}
        >
          {isCompiling ? (
             <div className="w-3 h-3 border-2 border-[#00FF66] border-t-transparent rounded-full animate-spin" />
          ) : (
            <Play className="w-3 h-3 fill-current" />
          )}
          {isCompiling ? 'COMPILING...' : 'RUN PREVIEW'}
        </motion.button>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 w-full relative overflow-auto bg-black p-8 flex items-center justify-center">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"></div>
        
        <div 
          className="relative origin-center transition-all"
          style={{ transform: `scale(${zoom})` }}
        >
          <div className={`relative ${getDeviceDimensions()} border-8 border-zinc-900 bg-zinc-950 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden ring-2 ring-zinc-800 flex flex-col`}>
            {/* Status Bar */}
            <div className="absolute top-0 w-full h-6 bg-black/40 flex justify-between px-4 items-center z-20 text-[10px] font-bold text-white shadow-sm pointer-events-none">
              <span>12:00</span>
              <div className="flex gap-1 tracking-widest">
                <span>LTE</span>
                <span>100%</span>
              </div>
            </div>
            
            <div className="flex-1 w-full relative pt-6 bg-zinc-950">
              {isCompiling && (
                <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center">
                  <div className="w-8 h-8 border-4 border-[#00FF66] border-t-transparent rounded-full animate-spin mb-4 shadow-[0_0_15px_rgba(0,255,102,0.5)]"></div>
                  <span className="text-xs font-bold text-[#00FF66] uppercase tracking-widest animate-pulse">Building Engine</span>
                </div>
              )}
              
              {error && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 bg-black text-center">
                  <div className="border-2 border-[#FF0055] bg-[#FF0055]/10 text-[#FF0055] p-4 text-sm w-full shadow-[4px_4px_0px_0px_rgba(255,0,85,1)]">
                    <div className="font-black uppercase tracking-widest mb-2 border-b-2 border-[#FF0055]/30 pb-2">CRITICAL ERROR</div>
                    <div className="font-mono text-[10px] text-left max-h-[200px] overflow-y-auto">{error}</div>
                  </div>
                </div>
              )}
              
              {!previewUrl && !error && !isCompiling && (
                <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                  <Monitor className="w-12 h-12 text-zinc-800 mb-4" />
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">SYSTEM IDLE<br/>AWAITING PREVIEW COMMAND</p>
                </div>
              )}
              
              {previewUrl && !error && (
                <iframe 
                  sandbox="allow-scripts allow-same-origin allow-popups" 
                  src={previewUrl} 
                  className="w-full h-full border-none bg-white"
                />
              )}
            </div>

            {/* Home Pill */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-white/20 rounded-full z-20 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
