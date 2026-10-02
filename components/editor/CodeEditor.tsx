'use client';

import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react';
import { useWorkspaceStore } from '@/store/workspace';

// Basic Dart keyword definitions for Monaco
const dartLanguageDef = {
  defaultToken: '',
  keywords: [
    'abstract',
    'dynamic',
    'implements',
    'show',
    'as',
    'else',
    'import',
    'static',
    'assert',
    'enum',
    'in',
    'super',
    'async',
    'export',
    'interface',
    'switch',
    'await',
    'extends',
    'is',
    'sync',
    'break',
    'external',
    'library',
    'this',
    'case',
    'factory',
    'mixin',
    'throw',
    'catch',
    'false',
    'new',
    'true',
    'class',
    'final',
    'null',
    'try',
    'const',
    'finally',
    'on',
    'typedef',
    'continue',
    'for',
    'operator',
    'var',
    'covariant',
    'Function',
    'part',
    'void',
    'default',
    'get',
    'rethrow',
    'while',
    'deferred',
    'hide',
    'return',
    'with',
    'do',
    'if',
    'set',
    'yield',
    // Types
    'int',
    'double',
    'String',
    'bool',
    'List',
    'Set',
    'Map',
    'Widget',
    'BuildContext',
    'StatelessWidget',
    'StatefulWidget',
    'State',
    // Flutter components
    'MaterialApp',
    'Scaffold',
    'AppBar',
    'Text',
    'Center',
    'ElevatedButton',
  ],
  operators: [
    '=',
    '>',
    '<',
    '!',
    '~',
    '?',
    ':',
    '==',
    '<=',
    '>=',
    '!=',
    '&&',
    '||',
    '++',
    '--',
    '+',
    '-',
    '*',
    '/',
    '~/',
    '%',
    '<<',
    '>>',
    '>>>',
    '&=',
    '^=',
    '|=',
    '<<=',
    '>>=',
    '>>>=',
    '??=',
    '??',
  ],
  symbols: /[=><!~?:&|+\-*\/\^%]+/,
  tokenizer: {
    root: [
      [
        /[a-zA-Z_$][\w$]*/,
        {
          cases: {
            '@keywords': 'keyword',
            '@default': 'identifier',
          },
        },
      ],
      [/[{}()\[\]]/, '@brackets'],
      [/[<>](?!@symbols)/, '@brackets'],
      [
        /@symbols/,
        {
          cases: {
            '@operators': 'operator',
            '@default': '',
          },
        },
      ],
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
      [/[\/*]/, 'comment'],
    ],
    string_double: [
      [/[^\\"]+/, 'string'],
      [/\\./, 'string.escape'],
      [/"/, 'string', '@pop'],
    ],
    string_single: [
      [/[^\\']+/, 'string'],
      [/\\./, 'string.escape'],
      [/'/, 'string', '@pop'],
    ],
  },
};

// Monaco rejects its pending work with {type: 'cancelation'} when an editor
// unmounts (navigation, tab switch). That's expected, so keep it out of the
// console and the dev overlay. Registered once, and never removed, because
// the rejection lands after the component is gone.
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason?.type === 'cancelation') event.preventDefault();
  });
}

/**
 * Monaco editor for Dart. Uncontrolled: `initialValue` seeds it and every
 * edit is reported through onChange (a controlled `value` can drop keystrokes
 * when renders lag). To replace the text, remount it with a new `key`. Ctrl/Cmd+Enter → onRun, Ctrl/Cmd+Shift+Enter → onSubmit.
 */
export function CodeEditor({
  initialValue,
  onChange,
  onRun,
  onSubmit,
  label = 'Code editor',
}: {
  initialValue: string;
  onChange: (code: string) => void;
  onRun?: () => void;
  onSubmit?: () => void;
  label?: string;
}) {
  const fontSize = useWorkspaceStore((s) => s.editorFontSize);
  // Language + theme go in before the editor is created (no useMonaco():
  // its cancellable loader rejects on unmount and trips the dev overlay).
  const beforeMount: BeforeMount = (monaco) => {
    if (
      !monaco.languages
        .getLanguages()
        .some((l: { id: string }) => l.id === 'dart')
    ) {
      monaco.languages.register({ id: 'dart' });
      monaco.languages.setMonarchTokensProvider(
        'dart',
        dartLanguageDef as Parameters<
          typeof monaco.languages.setMonarchTokensProvider
        >[1]
      );
    }
    monaco.editor.defineTheme('4rge-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: '00F0FF', fontStyle: 'bold' },
        { token: 'string', foreground: '00FF66' },
        { token: 'number', foreground: 'FFC94D' },
        { token: 'comment', foreground: '8A92A6', fontStyle: 'italic' },
      ],
      colors: {
        'editor.background': '#0B0D12',
        'editor.lineHighlightBackground': '#12151C',
      },
    });
  };

  const onMount: OnMount = (editor, m) => {
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyMod.Shift | m.KeyCode.Enter, () =>
      onSubmit?.()
    );
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.Enter, () => onRun?.());
  };

  return (
    <Editor
      height="100%"
      language="dart"
      theme="4rge-dark"
      defaultValue={initialValue}
      onChange={(v) => onChange(v ?? '')}
      beforeMount={beforeMount}
      onMount={onMount}
      loading={
        <div className="h-full w-full animate-pulse border-2 border-border bg-surface" />
      }
      options={{
        ariaLabel: label,
        minimap: { enabled: false },
        fontSize,
        fontFamily: 'var(--font-mono), Consolas, monospace',
        padding: { top: 16, bottom: 16 },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        tabSize: 2,
        automaticLayout: true,
      }}
    />
  );
}
