import { Fragment, type ReactNode } from "react";
import type { SavedHighlight } from "../../lib/highlights";

type MarkedTextProps = {
  text: string;
  blockId: string;
  /** Destaques do artigo; só os deste bloco são aplicados. */
  highlights: SavedHighlight[];
  onRemove: (highlightId: string) => void;
};

type Match = {
  highlight: SavedHighlight;
  startOffset: number;
  endOffset: number;
};

/** Localiza cada destaque no texto, tolerando pequenas mudanças de conteúdo. */
function findMatches(
  text: string,
  blockId: string,
  highlights: SavedHighlight[]
): Match[] {
  const matches: Match[] = [];

  for (const highlight of highlights) {
    if (highlight.block_id !== blockId) continue;

    let startOffset = highlight.start_offset;
    let endOffset = highlight.end_offset;

    const offsetsMatch =
      startOffset >= 0 &&
      endOffset <= text.length &&
      startOffset < endOffset &&
      text.slice(startOffset, endOffset) === highlight.selected_text;

    if (!offsetsMatch) {
      // Se o texto mudou de lugar, só aceita a nova posição quando ela é única.
      startOffset = text.indexOf(highlight.selected_text);
      if (
        startOffset < 0 ||
        text.indexOf(
          highlight.selected_text,
          startOffset + highlight.selected_text.length
        ) !== -1
      ) {
        continue;
      }
      endOffset = startOffset + highlight.selected_text.length;
    }

    matches.push({ highlight, startOffset, endOffset });
  }

  return matches.sort((a, b) => a.startOffset - b.startOffset);
}

/** Renderiza um texto com os trechos destacados pela pessoa. */
export default function MarkedText({
  text,
  blockId,
  highlights,
  onRemove,
}: MarkedTextProps) {
  const matches = findMatches(text, blockId, highlights);

  if (matches.length === 0) return <>{text}</>;

  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.startOffset < cursor) continue;

    if (match.startOffset > cursor) {
      parts.push(
        <Fragment key={`text-${cursor}`}>
          {text.slice(cursor, match.startOffset)}
        </Fragment>
      );
    }

    parts.push(
      <mark
        key={match.highlight.id}
        role="button"
        tabIndex={0}
        aria-pressed="true"
        aria-label={`Remover destaque: ${match.highlight.selected_text}`}
        title="Clique para remover este destaque"
        onClick={() => onRemove(match.highlight.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onRemove(match.highlight.id);
          }
        }}
        className="cursor-pointer rounded-sm bg-yellow-300 px-0.5 text-slate-950 hover:bg-yellow-400 focus-visible:outline"
      >
        {text.slice(match.startOffset, match.endOffset)}
      </mark>
    );
    cursor = match.endOffset;
  }

  if (cursor < text.length) {
    parts.push(<Fragment key={`text-${cursor}`}>{text.slice(cursor)}</Fragment>);
  }

  return <>{parts}</>;
}
