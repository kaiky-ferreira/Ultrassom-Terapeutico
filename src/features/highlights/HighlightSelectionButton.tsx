import { useCallback, useEffect, useState } from "react";
import type { NewHighlight } from "../../lib/highlights";
import { useHighlights } from "./useHighlights";

type PendingHighlight = {
  selections: NewHighlight[];
  left: number;
  top: number;
  placement: "above" | "below";
};

/** Elemento que delimita o texto de um artigo onde destaques são permitidos. */
const SCOPE_SELECTOR = "[data-highlight-scope]";
const BLOCK_SELECTOR = "[data-highlight-block-id]";

function findClosest(node: Node, selector: string) {
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest<HTMLElement>(selector) ?? null;
}

/**
 * Botão flutuante que aparece ao selecionar um trecho do artigo e salva a
 * seleção em "Meus destaques". Só funciona para pessoas logadas.
 */
export default function HighlightSelectionButton() {
  const { highlights, enabled, loading, saving, save } = useHighlights();
  const [pending, setPending] = useState<PendingHighlight | null>(null);

  const captureSelection = useCallback(() => {
    const selection = window.getSelection();

    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setPending(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const startBlock = findClosest(range.startContainer, BLOCK_SELECTOR);
    const endBlock = findClosest(range.endContainer, BLOCK_SELECTOR);
    const scope = startBlock?.closest<HTMLElement>(SCOPE_SELECTOR);

    // A seleção precisa começar e terminar dentro do mesmo artigo.
    if (
      !startBlock ||
      !endBlock ||
      !scope ||
      scope !== endBlock.closest(SCOPE_SELECTOR) ||
      !scope.dataset.highlightScope
    ) {
      setPending(null);
      return;
    }

    const topicId = scope.dataset.highlightScope;

    const selections = Array.from(
      scope.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)
    ).flatMap((block): NewHighlight[] => {
      if (!range.intersectsNode(block)) return [];

      const blockRange = document.createRange();
      blockRange.selectNodeContents(block);
      const blockSelection = range.cloneRange();

      if (
        blockSelection.compareBoundaryPoints(Range.START_TO_START, blockRange) <
        0
      ) {
        blockSelection.setStart(
          blockRange.startContainer,
          blockRange.startOffset
        );
      }

      if (
        blockSelection.compareBoundaryPoints(Range.END_TO_END, blockRange) > 0
      ) {
        blockSelection.setEnd(blockRange.endContainer, blockRange.endOffset);
      }

      const rawSelection = blockSelection.toString();
      const selectedText = rawSelection.trim();
      if (!selectedText) return [];

      const offsetRange = document.createRange();
      offsetRange.selectNodeContents(block);
      offsetRange.setEnd(
        blockSelection.startContainer,
        blockSelection.startOffset
      );
      const rawStart = offsetRange.toString().length;
      const startOffset =
        rawStart + rawSelection.length - rawSelection.trimStart().length;
      const endOffset = startOffset + selectedText.length;
      const blockId = block.dataset.highlightBlockId || block.id;

      const alreadySaved = highlights.some(
        (highlight) =>
          highlight.block_id === blockId &&
          highlight.start_offset === startOffset &&
          highlight.end_offset === endOffset
      );
      if (alreadySaved) return [];

      return [
        {
          topic_id: topicId,
          section_id: block.closest("section[id]")?.id ?? "",
          block_id: blockId,
          block_text: block.textContent ?? "",
          selected_text: selectedText,
          start_offset: startOffset,
          end_offset: endOffset,
        },
      ];
    });

    if (selections.length === 0) {
      setPending(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const mobile = window.matchMedia("(max-width: 639px)").matches;
    const placement = mobile ? "below" : "above";

    setPending({
      selections,
      left: Math.max(
        100,
        Math.min(window.innerWidth - 100, rect.left + rect.width / 2)
      ),
      top: mobile
        ? Math.max(8, Math.min(window.innerHeight - 52, rect.bottom + 8))
        : Math.max(72, rect.top - 8),
      placement,
    });
  }, [highlights]);

  useEffect(() => {
    if (!enabled) return;

    function handleKeyUp(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPending(null);
        return;
      }
      captureSelection();
    }

    document.addEventListener("mouseup", captureSelection);
    document.addEventListener("selectionchange", captureSelection);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("mouseup", captureSelection);
      document.removeEventListener("selectionchange", captureSelection);
      document.removeEventListener("keyup", handleKeyUp);
    };
  }, [enabled, captureSelection]);

  async function handleSave() {
    if (!pending || saving) return;

    const saved = await save(pending.selections);

    if (saved) {
      setPending(null);
      window.getSelection()?.removeAllRanges();
    }
  }

  if (!enabled || !pending) return null;

  const count = pending.selections.length;

  return (
    <button
      type="button"
      // Evita que o clique desfaça a seleção antes de salvar.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => void handleSave()}
      disabled={saving || loading}
      aria-label={`Salvar ${count} ${count === 1 ? "trecho" : "trechos"} em Meus destaques`}
      className={`fixed z-[80] -translate-x-1/2 rounded-lg bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg ring-1 ring-amber-500 hover:bg-amber-200 disabled:opacity-60 ${pending.placement === "above" ? "-translate-y-full" : ""}`}
      style={{ left: pending.left, top: pending.top }}
    >
      {loading
        ? "Carregando..."
        : saving
          ? "Salvando..."
          : count === 1
            ? "✎ Salvar trecho"
            : `✎ Salvar ${count} trechos`}
    </button>
  );
}
