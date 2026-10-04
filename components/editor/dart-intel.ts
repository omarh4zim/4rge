'use client';

/**
 * Editor intelligence for Dart from the real analysis server (doc 13 §3):
 * squiggles from /api/code/analyze (debounced 500 ms), completion, hover docs
 * and Format (Shift+Alt+F). Providers are registered once per Monaco instance
 * and only answer for models that opted in (read-only and signed-out editors don't).
 */

import type { BeforeMount, OnMount } from '@monaco-editor/react';
import {
  codeApi,
  type AnalysisIssue,
  type CompleteResult,
} from '@/lib/code/api';

type MonacoApi = Parameters<BeforeMount>[0];
type EditorInstance = Parameters<OnMount>[0];
type TextModel = NonNullable<ReturnType<EditorInstance['getModel']>>;

const ANALYZE_DEBOUNCE_MS = 500;
const enabledModels = new Set<string>();
const registered = new WeakSet<object>();

function enabled(model: TextModel) {
  return enabledModels.has(model.uri.toString());
}

const COMPLETION_KIND: Record<string, string> = {
  CLASS: 'Class',
  CONSTRUCTOR: 'Constructor',
  ENUM: 'Enum',
  ENUM_CONSTANT: 'EnumMember',
  FIELD: 'Field',
  FUNCTION: 'Function',
  GETTER: 'Property',
  SETTER: 'Property',
  METHOD: 'Method',
  LOCAL_VARIABLE: 'Variable',
  PARAMETER: 'Variable',
  TOP_LEVEL_VARIABLE: 'Variable',
  TYPE_ALIAS: 'Interface',
  MIXIN: 'Interface',
  EXTENSION: 'Module',
  LIBRARY: 'Module',
};

export function registerDartIntel(monaco: MonacoApi) {
  if (registered.has(monaco)) return;
  registered.add(monaco);

  monaco.languages.registerCompletionItemProvider('dart', {
    triggerCharacters: ['.'],
    async provideCompletionItems(
      model: TextModel,
      position: { lineNumber: number; column: number }
    ) {
      if (!enabled(model)) return { suggestions: [] };
      const res = await codeApi.complete(
        model.getValue(),
        model.getOffsetAt(position)
      );
      if (!res.ok) return { suggestions: [] };
      const data: CompleteResult = res.data;
      const start = model.getPositionAt(data.replacementOffset);
      const end = model.getPositionAt(
        data.replacementOffset + data.replacementLength
      );
      const range = new monaco.Range(
        start.lineNumber,
        start.column,
        end.lineNumber,
        end.column
      );
      return {
        suggestions: data.suggestions.map((s) => ({
          label: s.displayText ?? s.completion,
          kind:
            monaco.languages.CompletionItemKind[
              (s.kind === 'KEYWORD'
                ? 'Keyword'
                : COMPLETION_KIND[s.elementKind ?? '']) ?? 'Text'
            ] ?? monaco.languages.CompletionItemKind.Text,
          detail: [s.elementParameters, s.returnType && `→ ${s.returnType}`]
            .filter(Boolean)
            .join(' '),
          insertText: s.completion,
          range,
          sortText: String(10000 - s.relevance).padStart(5, '0'),
          tags: s.deprecated
            ? [monaco.languages.CompletionItemTag.Deprecated]
            : [],
        })),
      };
    },
  });

  monaco.languages.registerHoverProvider('dart', {
    async provideHover(
      model: TextModel,
      position: { lineNumber: number; column: number }
    ) {
      if (!enabled(model)) return null;
      const res = await codeApi.document(
        model.getValue(),
        model.getOffsetAt(position)
      );
      if (!res.ok) return null;
      const d = res.data;
      if (!d.elementDescription && !d.dartdoc) return null;
      return {
        contents: [
          ...(d.elementDescription
            ? [{ value: '```dart\n' + d.elementDescription + '\n```' }]
            : []),
          ...(d.dartdoc ? [{ value: d.dartdoc }] : []),
          ...(d.containingLibraryName
            ? [{ value: `_${d.containingLibraryName}_` }]
            : []),
        ],
      };
    },
  });

  monaco.languages.registerDocumentFormattingEditProvider('dart', {
    async provideDocumentFormattingEdits(model: TextModel) {
      if (!enabled(model)) return [];
      const res = await codeApi.format(model.getValue(), 0);
      if (!res.ok || res.data.source === model.getValue()) return [];
      return [{ range: model.getFullModelRange(), text: res.data.source }];
    },
  });
}

function toMarkers(
  monaco: MonacoApi,
  model: TextModel,
  issues: AnalysisIssue[]
) {
  const severity = {
    error: monaco.MarkerSeverity.Error,
    warning: monaco.MarkerSeverity.Warning,
    info: monaco.MarkerSeverity.Info,
  };
  return issues.map((i) => {
    const start = model.getPositionAt(i.location.charStart);
    const end = model.getPositionAt(
      i.location.charStart + Math.max(1, i.location.charLength)
    );
    return {
      severity: severity[i.kind] ?? monaco.MarkerSeverity.Info,
      message: i.correction ? `${i.message}\n${i.correction}` : i.message,
      startLineNumber: start.lineNumber,
      startColumn: start.column,
      endLineNumber: end.lineNumber,
      endColumn: end.column,
      source: 'dart',
    };
  });
}

/** Turns intelligence on for this editor's model. Returns a cleanup function. */
export function attachDartIntel(
  monaco: MonacoApi,
  editor: EditorInstance
): () => void {
  registerDartIntel(monaco);
  const model = editor.getModel();
  if (!model) return () => {};
  const uri = model.uri.toString();
  enabledModels.add(uri);

  let timer: ReturnType<typeof setTimeout> | null = null;
  let inflight: AbortController | null = null;

  const analyze = () => {
    inflight?.abort();
    const ctrl = new AbortController();
    inflight = ctrl;
    const version = model.getVersionId();
    codeApi
      .analyze(model.getValue(), ctrl.signal)
      .then((res) => {
        if (
          ctrl.signal.aborted ||
          model.isDisposed() ||
          model.getVersionId() !== version
        )
          return;
        if (res.ok)
          monaco.editor.setModelMarkers(
            model,
            'dart',
            toMarkers(monaco, model, res.data.issues)
          );
      })
      .catch(() => {});
  };
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(analyze, ANALYZE_DEBOUNCE_MS);
  };

  const sub = model.onDidChangeContent(schedule);
  analyze();

  return () => {
    sub.dispose();
    if (timer) clearTimeout(timer);
    inflight?.abort();
    enabledModels.delete(uri);
    if (!model.isDisposed()) monaco.editor.setModelMarkers(model, 'dart', []);
  };
}
