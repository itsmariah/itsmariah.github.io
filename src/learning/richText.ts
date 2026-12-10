// Formato simples dos textos das retrospectivas, escrito no painel:
// linhas começando com "- " ou "• " viram itens de lista; o resto vira parágrafo (linha em branco separa).
// Nada de HTML: o texto é sempre renderizado como texto pelo React.

export type TextBlock = { type: 'paragraph'; text: string } | { type: 'list'; items: string[] };

const BULLET = /^\s*[-•*]\s+/;

export function parseBlocks(source: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let paragraph: string[] = [];
  // Lista aberta: novos itens entram nela até uma linha em branco ou um parágrafo
  let list: string[] | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };

  for (const raw of source.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      list = null;
      continue;
    }
    if (BULLET.test(raw)) {
      flushParagraph();
      const item = raw.replace(BULLET, '').trim();
      if (list) list.push(item);
      else {
        list = [item];
        blocks.push({ type: 'list', items: list });
      }
      continue;
    }
    list = null;
    paragraph.push(line);
  }
  flushParagraph();
  return blocks;
}
