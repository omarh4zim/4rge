/**
 * Teacher/course markdown (lessons, quest instructions, announcements).
 * Raw HTML is NOT rendered (no rehype-raw): course text is user content and
 * would otherwise be an XSS path. react-markdown also drops unsafe URLs.
 * With `runnable`, ```dart / ```flutter blocks get a Run button that opens a
 * real CodeRunner inline (R4, doc 13 §3).
 */
import ReactMarkdown, { type Components } from 'react-markdown';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { RunnableBlock } from '@/components/code-runner/RunnableBlock';

function codeLanguage(children: ReactNode): string | null {
  const child = Array.isArray(children) ? children[0] : children;
  if (!isValidElement(child)) return null;
  const cls = (child as ReactElement<{ className?: string }>).props.className;
  const m = /language-(\w+)/.exec(cls ?? '');
  return m ? m[1] : null;
}

/** The raw text of a fenced block (react-markdown passes it as the code element's children). */
function codeText(children: ReactNode): string {
  const child = Array.isArray(children) ? children[0] : children;
  if (!isValidElement(child)) return '';
  const inner = (child as ReactElement<{ children?: ReactNode }>).props
    .children;
  return (Array.isArray(inner) ? inner.join('') : String(inner ?? '')).replace(
    /\n$/,
    ''
  );
}

function components(runnable: boolean): Components {
  return {
    h1: ({ children }) => (
      <h2 className="mb-4 mt-6 text-2xl font-black uppercase tracking-tight text-text">
        {children}
      </h2>
    ),
    h2: ({ children }) => (
      <h3 className="mb-3 mt-6 text-lg font-bold uppercase tracking-wider text-cyan">
        {children}
      </h3>
    ),
    h3: ({ children }) => (
      <h4 className="mb-2 mt-4 text-sm font-bold uppercase tracking-widest text-text">
        {children}
      </h4>
    ),
    p: ({ children }) => (
      <p className="mb-4 text-sm leading-relaxed text-text/85">{children}</p>
    ),
    a: ({ href, children }) => (
      <a
        href={href}
        className="text-cyan underline underline-offset-2 hover:text-text"
        rel="noopener noreferrer nofollow"
        target={
          href?.startsWith('/') && !href.startsWith('//') ? undefined : '_blank'
        }
      >
        {children}
      </a>
    ),
    ul: ({ children }) => (
      <ul className="mb-4 list-disc space-y-2 pl-5 text-sm text-text/85 marker:text-cyan">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mb-4 list-decimal space-y-2 pl-5 text-sm text-text/85 marker:text-magenta">
        {children}
      </ol>
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-4 border-l-4 border-amber bg-amber/10 py-2 pl-4 text-text/90">
        {children}
      </blockquote>
    ),
    img: ({ src, alt }) =>
      typeof src === 'string' ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary course images
        <img
          src={src}
          alt={alt ?? ''}
          loading="lazy"
          className="my-4 max-w-full border-2 border-border"
        />
      ) : null,
    pre: ({ children }) => {
      const lang = codeLanguage(children);
      const block = (
        <pre className="overflow-x-auto border-2 border-border bg-black p-4 font-mono text-xs text-text [box-shadow:var(--shadow-brutal)]">
          {children}
        </pre>
      );
      if (!runnable || (lang !== 'dart' && lang !== 'flutter'))
        return <div className="my-4">{block}</div>;
      return (
        <RunnableBlock code={codeText(children)} lang={lang}>
          {block}
        </RunnableBlock>
      );
    },
    code: ({ className, children }) =>
      /language-/.test(className ?? '') ? (
        <code className={className}>{children}</code>
      ) : (
        <code className="border border-border bg-surface px-1.5 py-0.5 font-mono text-xs text-green">
          {children}
        </code>
      ),
  };
}

export function Markdown({
  children,
  runnable = false,
}: {
  children: string;
  runnable?: boolean;
}) {
  return (
    <div className="max-w-none">
      <ReactMarkdown components={components(runnable)}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
