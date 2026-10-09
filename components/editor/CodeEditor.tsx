'use client';

import { useEffect, useRef } from 'react';
import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react';
import { useWorkspaceStore } from '@/store/workspace';
import { attachDartIntel } from './dart-intel';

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
 * when renders lag). To replace the text, remount it with a new `key`. Ctrl/Cmd+Enter → onRun, Ctrl/Cmd+Shift+Enter → onSubmit,
 * Ctrl/Cmd+S → onSave (hot reload). `intel` turns on squiggles, completion, hover and Format
 * from the real analysis server (doc 13 §3); it needs a signed-in user.
 */
export function CodeEditor({
  initialValue,
  onChange,
  onRun,
  onSubmit,
  onSave,
  intel = false,
  readOnly = false,
  label = 'Code editor',
}: {
  initialValue: string;
  onChange?: (code: string) => void;
  onRun?: () => void;
  onSubmit?: () => void;
  onSave?: () => void;
  intel?: boolean;
  readOnly?: boolean;
  label?: string;
}) {
  const fontSize = useWorkspaceStore((s) => s.editorFontSize);
  // Keyboard commands are bound once at mount; read the latest callbacks through a ref.
  const handlers = useRef({ onRun, onSubmit, onSave });
  useEffect(() => {
    handlers.current = { onRun, onSubmit, onSave };
  });
  const detachIntel = useRef<(() => void) | null>(null);
  useEffect(() => () => detachIntel.current?.(), []);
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
      // Forge palette (docs/05-design.md): keywords glow ember, strings are
      // straw, types tempered blue, numbers violet, comments faint steel.
      rules: [
        { token: 'keyword', foreground: 'FF8F4D' },
        { token: 'string', foreground: 'F5C451' },
        { token: 'number', foreground: 'C3A6FF' },
        { token: 'type.identifier', foreground: '8FB0FF' },
        { token: 'comment', foreground: '63739A', fontStyle: 'italic' },
        { token: 'annotation', foreground: 'A57CF0' },
      ],
      colors: {
        'editor.background': '#0A101D',
        'editor.foreground': '#EEF2FA',
        'editor.lineHighlightBackground': '#121B2E',
        'editorLineNumber.foreground': '#3A4A70',
        'editorLineNumber.activeForeground': '#94A3C4',
        'editorCursor.foreground': '#FF8F4D',
        'editor.selectionBackground': '#F5C45140',
        'editorIndentGuide.background1': '#1A2540',
        'editorBracketMatch.border': '#F5C45199',
        'editorWidget.background': '#1A2540',
        'editorWidget.border': '#2A3756',
        'editorSuggestWidget.background': '#1A2540',
        'editorSuggestWidget.border': '#2A3756',
        'editorSuggestWidget.selectedBackground': '#21304F',
        'editorHoverWidget.background': '#1A2540',
        'editorHoverWidget.border': '#2A3756',
        'editorError.foreground': '#F2545B',
        'editorWarning.foreground': '#F5C451',
        'scrollbarSlider.background': '#2A375680',
        'scrollbarSlider.hoverBackground': '#3A4A70',
      },
    });
  };

  const onMount: OnMount = (editor, m) => {
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyMod.Shift | m.KeyCode.Enter, () =>
      handlers.current.onSubmit?.()
    );
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.Enter, () =>
      handlers.current.onRun?.()
    );
    // Always swallow Ctrl/Cmd+S so the browser's "Save page" never opens.
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.KeyS, () =>
      handlers.current.onSave?.()
    );
    if (intel && !readOnly) detachIntel.current = attachDartIntel(m, editor);
  };

  return (
    <Editor
      height="100%"
      language="dart"
      theme="4rge-dark"
      defaultValue={initialValue}
      onChange={(v) => onChange?.(v ?? '')}
      beforeMount={beforeMount}
      onMount={onMount}
      loading={<div className="h-full w-full animate-pulse bg-[#0a101d]" />}
      options={{
        ariaLabel: label,
        readOnly,
        domReadOnly: readOnly,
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
