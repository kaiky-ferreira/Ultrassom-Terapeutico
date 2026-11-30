/**
 * Função serverless da Vercel: POST /api/chat
 *
 * Guarda a chave da IA no servidor (nunca no navegador). Responde qualquer
 * pergunta de forma curta e simples e informa a FONTE de cada resposta:
 *  - "articles": veio dos artigos do site (com o id do artigo);
 *  - "external": NÃO veio do site. Quando possível, a IA pesquisa na web e a
 *    resposta traz os links consultados (webSources).
 *
 * O provedor é escolhido pelas variáveis de ambiente (nesta ordem):
 *   GEMINI_API_KEY     → Google Gemini (pesquisa na web: Google Search)
 *   OPENAI_API_KEY     → OpenAI (pesquisa na web: ferramenta web_search; OPENAI_MODEL, padrão gpt-4o-mini)
 *   GROQ_API_KEY       → Groq, modelos Llama (sem pesquisa na web neste projeto)
 *   ANTHROPIC_API_KEY  → Anthropic Claude (pesquisa na web: web_search)
 * Para forçar um deles: AI_PROVIDER=gemini | groq | anthropic.
 *
 * Opcionais:
 *   CHAT_WEB_SEARCH=off          desliga a pesquisa na web (padrão: ligada)
 *   GEMINI_MODEL (gemini-flash-lite-latest) · GROQ_MODEL (llama-3.1-8b-instant)
 *   ANTHROPIC_MODEL (claude-haiku-5-5) · ANTHROPIC_WEB_SEARCH_TOOL (web_search_20250305)
 *   CHAT_MAX_TOKENS (260) · CHAT_DAILY_LIMIT (10 por visitante)
 *   CHAT_GLOBAL_DAILY_LIMIT (300 no site todo)
 *
 * Se esta função falhar ou não estiver configurada, o site responde sozinho
 * com trechos dos artigos (veja src/features/chat/localAnswer.ts).
 */
import { topics } from "../src/data/topics.ts";
import { env } from "./_env.ts";

const MAX_TOKENS = Number(env("CHAT_MAX_TOKENS")) || 260;
const DAILY_LIMIT = Number(env("CHAT_DAILY_LIMIT")) || 10;
const GLOBAL_DAILY_LIMIT = Number(env("CHAT_GLOBAL_DAILY_LIMIT")) || 300;
const webSearchEnabled = () =>
  (env("CHAT_WEB_SEARCH") || "on").toLowerCase() !== "off";

const MAX_HISTORY = 6; // só as últimas mensagens vão para a IA
const MAX_MESSAGE_CHARS = 500;
const MAX_WEB_SOURCES = 4;

// Base de conhecimento: o texto completo dos artigos (src/data/topics.ts).
const knowledge = topics
  .map((topic) => {
    const sections = topic.content
      .map((section) =>
        [
          `### ${section.heading}`,
          ...(section.paragraphs ?? []),
          ...(section.points ?? []).map((point) => `- ${point}`),
        ].join("\n")
      )
      .join("\n");
    const checks = (topic.selfChecks ?? [])
      .map((check) => `P: ${check.question}\nR: ${check.answer}`)
      .join("\n");

    return [
      `## Artigo [id: ${topic.id}]: ${topic.title}`,
      topic.summary,
      sections,
      topic.note ? `Atenção: ${topic.note}` : "",
      checks ? `Perguntas e respostas do artigo:\n${checks}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  })
  .join("\n\n");

function systemText(web: boolean) {
  const outside = web
    ? "- Se os artigos NÃO respondem, PESQUISE NA WEB e responda com base nos resultados encontrados, sem afirmar que isso está no site. Só pesquise nesse caso."
    : "- Se os artigos NÃO respondem, responda com seu conhecimento geral, sem afirmar que isso está no site.";

  return `Você é o assistente de um site de estudo sobre ultrassom terapêutico. Responda qualquer pergunta, em português, com palavras simples.

Primeiro decida de onde vem a resposta:
- Se os artigos abaixo respondem à pergunta, use SOMENTE o conteúdo deles (não complete lacunas com conhecimento externo e não pesquise na web).
${outside}

Responda SEMPRE neste formato exato, sem mais nada:
FONTE: ARTIGOS ou EXTERNA
ARTIGO: <id do artigo principal, só quando a FONTE for ARTIGOS>
RESUMO: <um breve parágrafo, no máximo 3 frases curtas>

Mesmo quando pesquisar, mantenha o formato acima e o RESUMO em no máximo 3 frases curtas, em um único parágrafo, sem links, sem markdown e sem listas (as fontes são mostradas à parte).

Regras: nunca indique dose, parâmetros nem protocolo para uma pessoa (diga que isso é decisão de um fisioterapeuta e do manual do equipamento). Em temas de saúde fora dos artigos, lembre de procurar um profissional.

ARTIGOS:
${knowledge}`;
}

// ---- Leitura da resposta da IA -------------------------------------------------
type Source = "articles" | "external";
const topicIds = new Set(topics.map((topic) => topic.id));

/**
 * Lê o formato FONTE/ARTIGO/RESUMO. Se algo vier fora do padrão, trata a
 * resposta como EXTERNA: é o lado seguro (mostra o aviso de fonte externa).
 */
function parseAnswer(raw: string): { text: string; source: Source; articleId?: string } {
  const source = /FONTE:\s*(ARTIGOS|EXTERNA)/i.exec(raw)?.[1]?.toUpperCase();
  const articleId = /ARTIGO:\s*\[?([a-z0-9-]+)\]?/i.exec(raw)?.[1]?.toLowerCase();
  const summary = /RESUMO:\s*([\s\S]+)/i.exec(raw)?.[1]?.trim();

  // Sem o marcador RESUMO, descarta só as linhas de cabeçalho.
  const text =
    summary ??
    raw
      .split("\n")
      .filter((line) => !/^\s*(FONTE|ARTIGO):/i.test(line))
      .join("\n")
      .trim();

  if (source === "ARTIGOS" && articleId && topicIds.has(articleId)) {
    return { text, source: "articles", articleId };
  }
  return { text, source: "external" };
}

// ---- Trava contra rótulo errado ------------------------------------------------
// A IA pode marcar como "ARTIGOS" uma resposta que não veio deles. Por isso o
// servidor confere: a resposta precisa ter vocabulário em comum com o artigo.
const words = (text: string) =>
  (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .match(/[a-z0-9]{4,}/g) ?? []
  ).map((word) => word.slice(0, 5));

const articleWords = new Map<string, Set<string>>();

/** Parte das palavras da resposta que também existem no artigo (0 a 1). */
function articleOverlap(text: string, articleId: string) {
  let vocabulary = articleWords.get(articleId);

  if (!vocabulary) {
    const topic = topics.find((item) => item.id === articleId);
    const full = topic
      ? [
          topic.title,
          topic.summary,
          topic.note ?? "",
          ...topic.content.flatMap((section) => [
            section.heading,
            ...(section.paragraphs ?? []),
            ...(section.points ?? []),
          ]),
          ...(topic.selfChecks ?? []).flatMap((check) => [check.question, check.answer]),
        ].join(" ")
      : "";
    vocabulary = new Set(words(full));
    articleWords.set(articleId, vocabulary);
  }

  const used = words(text);
  if (used.length === 0) return 0;

  return used.filter((word) => vocabulary.has(word)).length / used.length;
}

const MIN_OVERLAP = 0.45;

/**
 * Confere o rótulo "ARTIGOS": devolve o artigo que mais combina com a resposta
 * (preferindo o que a IA citou, se estiver quase empatado) ou null se nenhum combina.
 */
function matchArticle(text: string, claimedId: string) {
  const scored = topics
    .map((topic) => ({ id: topic.id, score: articleOverlap(text, topic.id) }))
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best || best.score < MIN_OVERLAP) return null;

  const claimed = scored.find((item) => item.id === claimedId);
  return claimed && claimed.score >= best.score - 0.05 ? claimed.id : best.id;
}

/**
 * Deixa o texto como um breve parágrafo: tira links/markdown colocados pela IA
 * (as fontes vão separadas, em webSources) e limita a 4 frases.
 */
function tidy(text: string) {
  const clean = text
    .replace(/\(\s*\[[^\]]*\]\(https?:\/\/[^)\s]+\)\s*\)/g, "") // ([site](url))
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, "$1") // [texto](url)
    .replace(/\*\*|__/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const sentences = clean.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [clean];
  return sentences.slice(0, 4).join("").trim();
}

// ---- Limite diário -----------------------------------------------------------
// Fica na memória da função: em serverless é "melhor esforço" (zera quando a
// função reinicia). Para limite exato, use Vercel KV/Upstash.
const usage = new Map<string, number>();
let usageDay = "";
let globalCount = 0;

function consume(visitor: string) {
  const day = new Date().toISOString().slice(0, 10);

  if (day !== usageDay) {
    usageDay = day;
    usage.clear();
    globalCount = 0;
  }

  const used = usage.get(visitor) ?? 0;
  if (used >= DAILY_LIMIT || globalCount >= GLOBAL_DAILY_LIMIT) return null;

  usage.set(visitor, used + 1);
  globalCount += 1;
  return DAILY_LIMIT - used - 1;
}

// ---- Validação do pedido -------------------------------------------------------
type ChatMessage = { role: "user" | "assistant"; content: string };

function parseMessages(body: unknown): ChatMessage[] | null {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const messages: ChatMessage[] = [];
  for (const item of raw.slice(-MAX_HISTORY)) {
    const { role, content } = (item ?? {}) as Partial<ChatMessage>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return null;
    }
    const text = content.trim().slice(0, MAX_MESSAGE_CHARS);
    if (text) messages.push({ role, content: text });
  }

  // As APIs exigem começar por "user" e terminar em "user".
  while (messages.length && messages[0].role !== "user") messages.shift();
  return messages.length && messages[messages.length - 1].role === "user"
    ? messages
    : null;
}

// ---- Fontes da web ------------------------------------------------------------------
type WebSource = { title: string; url: string };

/** Mantém só links http(s), sem repetição, no máximo MAX_WEB_SOURCES. */
function cleanSources(list: { title?: string; url?: string }[]): WebSource[] {
  const seen = new Set<string>();
  const result: WebSource[] = [];

  for (const item of list) {
    try {
      const url = new URL(String(item.url));
      // Remove parâmetros de rastreamento (utm_source=openai etc.).
      [...url.searchParams.keys()]
        .filter((key) => key.startsWith("utm_"))
        .forEach((key) => url.searchParams.delete(key));
      if (!/^https?:$/.test(url.protocol) || seen.has(url.href)) continue;
      seen.add(url.href);
      result.push({ title: (item.title || url.hostname).slice(0, 120), url: url.href });
    } catch {
      // URL inválida: ignora.
    }
    if (result.length === MAX_WEB_SOURCES) break;
  }

  return result;
}

// ---- Provedores ------------------------------------------------------------------
type Provider = "gemini" | "openai" | "groq" | "anthropic";
type Answer = { text: string; sources: WebSource[] };
type Ask = (apiKey: string, messages: ChatMessage[], web: boolean) => Promise<Answer>;

function pickProvider(): { provider: Provider; apiKey: string } | null {
  const keys: Record<Provider, string | undefined> = {
    gemini: env("GEMINI_API_KEY"),
    openai: env("OPENAI_API_KEY"),
    groq: env("GROQ_API_KEY"),
    anthropic: env("ANTHROPIC_API_KEY"),
  };
  const forced = env("AI_PROVIDER") as Provider | undefined;
  const provider =
    forced && keys[forced]
      ? forced
      : (["gemini", "openai", "groq", "anthropic"] as Provider[]).find(
          (name) => keys[name]
        );

  return provider ? { provider, apiKey: keys[provider] as string } : null;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Provedor respondeu ${response.status}`);
  return response.json() as Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

const askGemini: Ask = async (apiKey, messages, web) => {
  const model = env("GEMINI_MODEL") || "gemini-flash-lite-latest";
  const base =
    env("GEMINI_API_URL") || "https://generativelanguage.googleapis.com/v1beta";

  const data = await postJson(
    `${base}/models/${model}:generateContent`,
    { "x-goog-api-key": apiKey },
    {
      systemInstruction: { parts: [{ text: systemText(web) }] },
      contents: messages.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      })),
      // Pesquisa do Google: a IA só a usa se os artigos não responderem.
      ...(web ? { tools: [{ google_search: {} }] } : {}),
      // Alguns modelos Gemini gastam parte do limite "pensando"; a folga evita respostas cortadas.
      generationConfig: { maxOutputTokens: MAX_TOKENS * 3, temperature: 0 },
    }
  );

  const candidate = data?.candidates?.[0];
  const parts: { text?: string }[] = candidate?.content?.parts ?? [];
  const chunks: { web?: { uri?: string; title?: string } }[] =
    candidate?.groundingMetadata?.groundingChunks ?? [];

  return {
    text: parts.map((part) => part.text ?? "").join("").trim(),
    sources: cleanSources(chunks.map((chunk) => ({ url: chunk.web?.uri, title: chunk.web?.title }))),
  };
};

const askOpenAI: Ask = async (apiKey, messages, web) => {
  const url = env("OPENAI_API_URL") || "https://api.openai.com/v1/responses";

  const data = await postJson(
    url,
    { authorization: `Bearer ${apiKey}` },
    {
      model: env("OPENAI_MODEL") || "gpt-4o-mini",
      instructions: systemText(web),
      input: messages.map((message) => ({ role: message.role, content: message.content })),
      // Pesquisa na web: a IA só a usa se os artigos não responderem.
      ...(web ? { tools: [{ type: env("OPENAI_WEB_SEARCH_TOOL") || "web_search" }] } : {}),
      // Folga para modelos que "pensam" antes de responder; não envia temperature
      // porque alguns modelos novos não aceitam esse parâmetro.
      max_output_tokens: Math.max(MAX_TOKENS * 2, 400),
    }
  );

  type Item = {
    type: string;
    content?: {
      type: string;
      text?: string;
      annotations?: { type: string; url?: string; title?: string }[];
    }[];
  };
  const output: Item[] = data?.output ?? [];

  const parts = output
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text");

  return {
    text: parts.map((part) => part.text ?? "").join("").trim(),
    sources: cleanSources(
      parts.flatMap((part) =>
        (part.annotations ?? []).filter((note) => note.type === "url_citation")
      )
    ),
  };
};

const askGroq: Ask = async (apiKey, messages) => {
  const url =
    env("GROQ_API_URL") || "https://api.groq.com/openai/v1/chat/completions";

  const data = await postJson(
    url,
    { authorization: `Bearer ${apiKey}` },
    {
      model: env("GROQ_MODEL") || "llama-3.1-8b-instant",
      max_tokens: MAX_TOKENS,
      temperature: 0,
      messages: [{ role: "system", content: systemText(false) }, ...messages],
    }
  );

  return { text: String(data?.choices?.[0]?.message?.content ?? "").trim(), sources: [] };
};

const askAnthropic: Ask = async (apiKey, messages, web) => {
  const data = await postJson(
    env("ANTHROPIC_API_URL") || "https://api.anthropic.com/v1/messages",
    { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    {
      model: env("ANTHROPIC_MODEL") || "claude-haiku-5-5",
      max_tokens: MAX_TOKENS,
      temperature: 0,
      // O texto dos artigos é igual em todo pedido: marcado para cache de prompt.
      system: [
        { type: "text", text: systemText(web), cache_control: { type: "ephemeral" } },
      ],
      ...(web
        ? {
            tools: [
              {
                type: env("ANTHROPIC_WEB_SEARCH_TOOL") || "web_search_20250305",
                name: "web_search",
                max_uses: 2,
              },
            ],
          }
        : {}),
      messages,
    }
  );

  type Block = {
    type: string;
    text?: string;
    content?: { title?: string; url?: string }[] | unknown;
    citations?: { url?: string; title?: string }[];
  };
  const blocks: Block[] = data?.content ?? [];

  const text = blocks
    .filter((block) => block.type === "text")
    .map((block) => block.text ?? "")
    .join("")
    .trim();

  const found: { title?: string; url?: string }[] = [];
  for (const block of blocks) {
    if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      found.push(...(block.content as { title?: string; url?: string }[]));
    }
    if (block.type === "text" && block.citations) found.push(...block.citations);
  }

  return { text, sources: cleanSources(found) };
};

const providers: Record<Provider, Ask> = {
  gemini: askGemini,
  openai: askOpenAI,
  groq: askGroq,
  anthropic: askAnthropic,
};

/** Tenta com pesquisa na web; se o provedor recusar (cota, recurso desligado), tenta sem. */
async function ask(provider: Provider, apiKey: string, messages: ChatMessage[]) {
  const run = providers[provider];

  if (webSearchEnabled() && provider !== "groq") {
    try {
      return await run(apiKey, messages, true);
    } catch {
      // Continua sem a pesquisa.
    }
  }
  return run(apiKey, messages, false);
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const selected = pickProvider();
  if (!selected) {
    return json({ error: "O assistente ainda não foi configurado." }, 503);
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 8000) return json({ error: "Mensagem muito grande." }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }

  const messages = parseMessages(body);
  if (!messages) return json({ error: "Pedido inválido." }, 400);

  const visitor =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "desconhecido";
  const remaining = consume(visitor);
  if (remaining === null) {
    return json(
      { error: "Limite diário de perguntas atingido. Volte amanhã!" },
      429
    );
  }

  try {
    const answer = await ask(selected.provider, selected.apiKey, messages);
    const parsed = parseAnswer(answer.text);
    const text = tidy(parsed.text);

    if (!text) return json({ error: "Não consegui responder agora." }, 502);

    // "Dos artigos" só vale se a IA NÃO pesquisou na web e o texto bate com o artigo.
    const matched =
      parsed.source === "articles" && parsed.articleId && answer.sources.length === 0
        ? matchArticle(text, parsed.articleId)
        : null;
    const source: Source = matched ? "articles" : "external";
    const articleId = matched ?? undefined;

    return json({
      reply: text,
      source,
      articleId,
      // Links só fazem sentido para respostas de fora dos artigos.
      webSources: source === "external" ? answer.sources : [],
      remaining,
      provider: selected.provider,
    });
  } catch {
    return json({ error: "O assistente está indisponível agora." }, 503);
  }
}
