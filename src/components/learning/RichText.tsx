import { parseBlocks } from '../../learning/richText';

/** Texto da retrospectiva: parágrafos e listas (ver src/learning/richText.ts). Nunca interpreta HTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks = parseBlocks(text);
  if (!blocks.length) return null;
  return (
    <div className={className}>
      {blocks.map((block, i) =>
        block.type === 'paragraph'
          ? <p key={i}>{block.text}</p>
          : <ul key={i}>{block.items.map((item, j) => <li key={j}>{item}</li>)}</ul>,
      )}
    </div>
  );
}
