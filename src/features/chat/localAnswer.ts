/**
 * Assistente gratuito e offline: encontra, nos artigos, os trechos mais
 * parecidos com a pergunta. Não usa IA nem servidor, então nunca gasta nada,
 * nunca tem limite e nunca responde fora do conteúdo dos artigos.
 */
import { topics } from "../../data/topics";
import { articlePath, normalizeText } from "../articles/utils";

export type Passage = {
  topicId: string;
  topicTitle: string;
  heading: string;
  text: string;
  /** Endereço do artigo já na seção do trecho. */
  href: string;
};

export type LocalAnswer = { passages: Passage[] };

type IndexedPassage = Passage & { tokens: Set<string>; headingTokens: Set<string> };

const STOPWORDS = new Set(
  (
    "a o as os um uma uns umas de do da dos das em no na nos nas por para com sem sob sobre " +
    "e ou mas que se como qual quais quando onde quem quanto mais menos muito muita muitos " +
    "ser sao foi ha tem tenho temos estar esta estao isso isto esse essa esses essas aquele aquela " +
    "meu minha seu sua ele ela eles elas voce vocês nos ao aos pelo pela pelos pelas entre ate " +
    "ja nao sim tambem so pode podem deve devem fazer faz fez posso preciso quero queria gostaria " +
    "falar fale explique explica diga dizer saber sabe qual diferenca diferencas significa significado " +
    "serve servem funciona funcionam funcao importante importantes exemplo"
  ).split(" ")
);

/** Um único termo basta quando ele é raro nos artigos (ex.: "gel", "gestação"). */
const RARE_TERM_IDF = 2.2;

/** Raiz simples: ignora plural e terminações ("frequência"/"frequências"). */
function stem(word: string) {
  return word.length > 6 ? word.slice(0, 6) : word.replace(/(es|s)$/, "");
}

function tokenize(text: string) {
  return normalizeText(text)
    .split(/[^a-z0-9]+/)
    // Números soltos ("1 e 3 MHz") também contam; o resto precisa de 3+ letras.
    .filter((word) => (word.length >= 3 || /^\d$/.test(word)) && !STOPWORDS.has(word))
    .map(stem);
}

let cache: { passages: IndexedPassage[]; idf: Map<string, number> } | null = null;

function buildIndex() {
  if (cache) return cache;

  const passages: IndexedPassage[] = [];
  const add = (
    topicId: string,
    topicTitle: string,
    heading: string,
    text: string,
    href: string
  ) => {
    passages.push({
      topicId,
      topicTitle,
      heading,
      text,
      href,
      tokens: new Set(tokenize(`${heading} ${text}`)),
      headingTokens: new Set(tokenize(`${topicTitle} ${heading}`)),
    });
  };

  for (const topic of topics) {
    add(topic.id, topic.title, "Resumo", topic.summary, articlePath(topic.id));

    for (const section of topic.content) {
      const href = articlePath(topic.id, section.id);
      [...(section.paragraphs ?? []), ...(section.points ?? [])].forEach((text) =>
        add(topic.id, topic.title, section.heading, text, href)
      );
    }

    if (topic.note) add(topic.id, topic.title, "Ponto de atenção", topic.note, articlePath(topic.id));

  }

  // Termos raros pesam mais do que termos que aparecem em todo lugar.
  const documentFrequency = new Map<string, number>();
  passages.forEach((passage) =>
    passage.tokens.forEach((token) =>
      documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1)
    )
  );
  const idf = new Map<string, number>();
  documentFrequency.forEach((count, token) =>
    idf.set(token, Math.log(1 + passages.length / count))
  );

  cache = { passages, idf };
  return cache;
}

/** Corta no limite de palavras, sem partir no meio de uma palavra. */
function shorten(text: string, max = 280) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trimEnd()}…`;
}

/** Devolve até 2 trechos relevantes, ou null se a pergunta não aparece nos artigos. */
export function findLocalAnswer(question: string): LocalAnswer | null {
  const queryTokens = [...new Set(tokenize(question))];
  if (queryTokens.length === 0) return null;

  const { passages, idf } = buildIndex();

  const scored = passages
    .map((passage) => {
      let score = 0;
      let matched = 0;
      let rarest = 0;

      for (const token of queryTokens) {
        if (!passage.tokens.has(token)) continue;
        const weight = idf.get(token) ?? 0;
        matched += 1;
        rarest = Math.max(rarest, weight);
        score += weight;
        if (passage.headingTokens.has(token)) score += weight * 0.5;
      }

      return { passage, score, matched, rarest };
    })
    // Aceita o trecho se cobre 2+ termos da pergunta ou se casa com um termo raro.
    .filter(
      (item) =>
        item.matched >= Math.min(2, queryTokens.length) ||
        (item.matched >= 1 && item.rarest >= RARE_TERM_IDF)
    )
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return null;

  const best = scored[0].score;
  const chosen: Passage[] = [];

  for (const item of scored) {
    if (item.score < best * 0.6) break;
    // Evita dois trechos da mesma seção.
    if (chosen.some((c) => c.href === item.passage.href && c.heading === item.passage.heading)) {
      continue;
    }
    const { topicId, topicTitle, heading, text, href } = item.passage;
    chosen.push({ topicId, topicTitle, heading, text: shorten(text), href });
    if (chosen.length === 2) break;
  }

  return { passages: chosen };
}
