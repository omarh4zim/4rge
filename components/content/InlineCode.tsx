/**
 * Plain text where `backticks` become inline code, nothing else. For short
 * course strings (quick-check questions, choices, predict prompts) that
 * aren't full Markdown. Renders text nodes only, so it can't inject HTML.
 */
export function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`\n]+`)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.length > 2 && part.startsWith('`') && part.endsWith('`') ? (
          <code
            key={i}
            className="rounded-[6px] border border-line bg-raised px-[0.38em] py-[0.1em] font-mono text-[0.92em] text-[#ffd9c4]"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        )
      )}
    </>
  );
}
