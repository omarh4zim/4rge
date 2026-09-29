"use client";

import Editor, { useMonaco } from "@monaco-editor/react";
import { useEffect, useState, useRef } from "react";
import { useWorkspaceStore } from "@/store/workspace";
import { createClient } from "@/lib/supabase/client";

// Basic Dart keyword definitions for Monaco
const dartLanguageDef = {
  defaultToken: '',
  keywords: [
    'abstract', 'dynamic', 'implements', 'show', 'as', 'else', 'import', 'static', 'assert', 'enum',
    'in', 'super', 'async', 'export', 'interface', 'switch', 'await', 'extends', 'is', 'sync',
    'break', 'external', 'library', 'this', 'case', 'factory', 'mixin', 'throw', 'catch', 'false',
    'new', 'true', 'class', 'final', 'null', 'try', 'const', 'finally', 'on', 'typedef', 'continue',
    'for', 'operator', 'var', 'covariant', 'Function', 'part', 'void', 'default', 'get', 'rethrow',
    'while', 'deferred', 'hide', 'return', 'with', 'do', 'if', 'set', 'yield',
    // Types
    'int', 'double', 'String', 'bool', 'List', 'Set', 'Map', 'Widget', 'BuildContext', 'StatelessWidget', 'StatefulWidget', 'State',
    // Flutter components
    'MaterialApp', 'Scaffold', 'AppBar', 'Text', 'Center', 'ElevatedButton'
  ],
  operators: [
    '=', '>', '<', '!', '~', '?', ':', '==', '<=', '>=', '!=', '&&', '||', '++', '--', '+', '-', '*', '/', '~/', '%', '<<', '>>', '>>>', '&=', '^=', '|=', '<<=', '>>=', '>>>=', '??=', '??'
  ],
  symbols: /[=><!~?:&|+\-*\/\^%]+/,
  tokenizer: {
    root: [
      [/[a-zA-Z_$][\w$]*/, {
        cases: {
          '@keywords': 'keyword',
          '@default': 'identifier'
        }
      }],
      [/[{}()\[\]]/, '@brackets'],
      [/[<>](?!@symbols)/, '@brackets'],
      [/@symbols/, {
        cases: {
          '@operators': 'operator',
          '@default': ''
        }
      }],
      [/\d*\.\d+([eE][\-+]?\d+)?/, 'number.float'],
      [/0[xX][0-9a-fA-F]+/, 'number.hex'],
      [/\d+/, 'number'],
      [/[;,.]/, 'delimiter'],
      [/"([^"\\]|\\.)*$/, 'string.invalid'],
      [/'([^'\\]|\\.)*$/, 'string.invalid'],
      [/"/, 'string', '@string_double'],
      [/'/, 'string', '@string_single'],
      [/\/\*/, 'comment', '@comment'],
      [/\/\/.*$/, 'comment'],
    ],
    comment: [
      [/[^\/*]+/, 'comment'],
      [/\*\//, 'comment', '@pop'],
      [/[\/*]/, 'comment']
    ],
    string_double: [
      [/[^\\"]+/, 'string'],
      [/\\./, 'string.escape'],
      [/"/, 'string', '@pop']
    ],
    string_single: [
      [/[^\\']+/, 'string'],
      [/\\./, 'string.escape'],
      [/'/, 'string', '@pop']
    ],
  }
};

export function CodeEditor() {
  const code = useWorkspaceStore((state) => state.code);
  const setCode = useWorkspaceStore((state) => state.setCode);
  const questId = useWorkspaceStore((state) => state.questId);
  const setTriggerSubmit = useWorkspaceStore((state) => state.setTriggerSubmit);
  const setTriggerRun = useWorkspaceStore((state) => state.setTriggerRun);
  const monaco = useMonaco();
  const initialLoad = useRef(true);

  // Debounced autosave
  useEffect(() => {
    if (!questId || !code) return;

    // Don't save on the first render (which just sets the initial code)
    if (initialLoad.current) {
      initialLoad.current = false;
      return;
    }

    const timeoutId = setTimeout(async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('quest_progress').upsert({
          user_id: user.id,
          quest_id: questId,
          draft_code: code,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id, quest_id' });
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [code, questId]);

  useEffect(() => {
    (window as any).__setCode = setCode;
    if (monaco) {
      monaco.languages.register({ id: 'dart' });
      monaco.languages.setMonarchTokensProvider('dart', dartLanguageDef as any);

      monaco.editor.defineTheme('fluttercraft-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'keyword', foreground: '02A8F4', fontStyle: 'bold' },
          { token: 'string', foreground: 'A3E635' },
          { token: 'number', foreground: 'F59E0B' },
          { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
        ],
        colors: {
          'editor.background': '#0f172a', // Tailwind slate-900
          'editor.lineHighlightBackground': '#1e293b',
        }
      });
      monaco.editor.setTheme('fluttercraft-dark');
    }
  }, [monaco]);

  const handleEditorDidMount = (editor: any, monacoInstance: any) => {
    editor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.Enter, () => {
      setTriggerSubmit();
    });
    editor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Enter, () => {
      setTriggerRun();
    });
  };

  // Prevent Next.js overlay from popping up when Monaco cancels operations during fast refresh
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (event.reason && event.reason.type === 'cancelation') {
        event.preventDefault();
      }
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  const handleRunCode = () => {
    setTriggerRun();
  };

  return (
    <div className="h-full bg-background flex flex-col border-r border-border">
      <div className="mb-2 flex items-center justify-between px-4 pt-4">
        <span className="text-xs font-mono text-muted bg-surface px-2 py-1 rounded">lib/main.dart</span>
        <button
          aria-label="Run Code"
          onClick={handleRunCode}
          className="text-xs font-medium bg-[#10B981] hover:bg-[#10B981]/90 text-white px-3 py-1.5 rounded flex items-center gap-1 shadow-sm transition-colors"
        >
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4l12 6-12 6z" /></svg>
          Run Code
        </button>
      </div>
      <div className="flex-1 overflow-hidden relative rounded border border-border bg-slate-900 mx-4 mb-4">
        <Editor
          height="100%"
          language="dart"
          theme="fluttercraft-dark"
          value={code}
          onChange={(val) => setCode(val || '')}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'Consolas, "Courier New", monospace',
            padding: { top: 16, bottom: 16 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: "smooth",
          }}
        />
      </div>
    </div>
  );
}
