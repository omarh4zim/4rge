/**
 * Course markdown (topic sections, exercise prompts, tutor answers).
 * Raw HTML is NOT rendered (no rehype-raw): course and AI text is content and
 * would otherwise be an XSS path. react-markdown also drops unsafe URLs.
 * With `runnable`, ```dart blocks get a Run button that opens a real
 * CodeRunner inline.
 */
import ReactMarkdown, { type Components } from 'react-markdown';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { RunnableBlock } from '@/components/code-runner/RunnableBlock';
import { cn } from '@/lib/utils';

function codeLanguage(children: ReactNode): string | null {
  const child = Array.isArray(children) ? children[0] : children;
  if (!isValidElement(child)) return null;
  const cls = (child as ReactElement<{ className?: string }>).props.className;
  const m = /language-(\w+)/.exec(cls ?? '');
  return m ? m[1] : null;
}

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
    a: ({ href, children }) => (
      <a
        href={href}
        rel="noopener noreferrer nofollow"
        target={
          href?.startsWith('/') && !href.startsWith('//') ? undefined : '_blank'
        }
      >
        {children}
      </a>
    ),
    img: () => null,
    pre: ({ children }) => {
      const lang = codeLanguage(children);
      const block = <pre>{children}</pre>;
      if (!runnable || (lang !== 'dart' && lang !== 'flutter')) return block;
      return (
        <RunnableBlock code={codeText(children)} lang={lang}>
          {block}
        </RunnableBlock>
      );
    },
  };
}

export function Markdown({
  children,
  runnable = false,
  className,
}: {
  children: string;
  runnable?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('prose-forge', className)}>
      <ReactMarkdown components={components(runnable)}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
