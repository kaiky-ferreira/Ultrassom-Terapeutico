

























import { topics } from "../src/data/topics.ts";
import { env } from "./_env.ts";

const MAX_TOKENS = Number(env("CHAT_MAX_TOKENS")) || 260;
const DAILY_LIMIT = Number(env("CHAT_DAILY_LIMIT")) || 10;
const GLOBAL_DAILY_LIMIT = Number(env("CHAT_GLOBAL_DAILY_LIMIT")) || 300;
const webSearchEnabled = () =>
  (env("CHAT_WEB_SEARCH") || "on").toLowerCase() !== "off";

const MAX_HISTORY = 6;
const MAX_MESSAGE_CHARS = 500;
const MAX_WEB_SOURCES = 4;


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
    return [
      `## Artigo [id: ${topic.id}]: ${topic.title}`,
      topic.summary,
      sections,
      topic.note ? `Atenção: ${topic.note}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  })
  .join("\n\n");

function systemText(web: boolean) {
  const outside = web
    ? "- Se os artigos NÃO respondem, mas a pergunta está no escopo, PESQUISE NA WEB e responda com base em fontes confiáveis, sem afirmar que isso está no site. Só pesquise nesse caso."
    : "- Se os artigos NÃO respondem, mas a pergunta está no escopo, use conhecimento geral apenas quando tiver segurança; caso contrário, diga que não encontrou a informação. Não afirme que isso está no site.";

  return `Você é o assistente de um site de estudo sobre ultrassom terapêutico. Responda em português, com palavras simples, de forma direta e específica ao que foi perguntado.

ESCOPO: responda somente perguntas relacionadas ao ultrassom terapêutico, sua história, física, aplicação, segurança ou evidências. Para perguntas sem relação com esse tema, diga brevemente que só pode ajudar com ultrassom terapêutico. Não use pesquisa na web para perguntas fora do escopo.

Primeiro decida de onde vem a resposta:
- Se os artigos abaixo respondem à pergunta, responda diretamente usando SOMENTE o conteúdo deles (não complete lacunas com conhecimento externo e não pesquise na web). Não copie trechos aleatórios nem despeje texto do artigo; sintetize apenas a informação que responde à pergunta.
${outside}
- Se nem os artigos nem uma pesquisa confiável respondem à pergunta, diga claramente que não encontrou a informação. Não invente nem substitua por fatos apenas tangenciais.

Responda SEMPRE neste formato exato, sem mais nada:
FONTE: ARTIGOS ou EXTERNA
ARTIGO: <id do artigo principal, só quando a FONTE for ARTIGOS>
RESUMO: <um breve parágrafo, no máximo 3 frases curtas>

Mesmo quando pesquisar, mantenha o formato acima e o RESUMO em no máximo 3 frases curtas, em um único parágrafo, sem links, sem markdown e sem listas (as fontes são mostradas à parte).

Regras: nunca indique dose, parâmetros nem protocolo para uma pessoa (diga que isso é decisão de um fisioterapeuta e do manual do equipamento). Em temas de saúde fora dos artigos, lembre de procurar um profissional. Se perguntarem pela origem/invenção histórica, responda a pessoa ou marco histórico específico, se houver fonte confiável; não liste conceitos gerais do aparelho como substituto.

ARTIGOS:
${knowledge}`;
}


type Source = "articles" | "external";
const topicIds = new Set(topics.map((topic) => topic.id));





function parseAnswer(raw: string): { text: string; source: Source; articleId?: string } {
  const source = /FONTE:\s*(ARTIGOS|EXTERNA)/i.exec(raw)?.[1]?.toUpperCase();
  const articleId = /ARTIGO:\s*\[?([a-z0-9-]+)\]?/i.exec(raw)?.[1]?.toLowerCase();
  const summary = /RESUMO:\s*([\s\S]+)/i.exec(raw)?.[1]?.trim();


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




const words = (text: string) =>
  (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .match(/[a-z0-9]{4,}/g) ?? []
  ).map((word) => word.slice(0, 5));

const articleWords = new Map<string, Set<string>>();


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





function matchArticle(text: string, claimedId: string) {
  const scored = topics
    .map((topic) => ({ id: topic.id, score: articleOverlap(text, topic.id) }))
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best || best.score < MIN_OVERLAP) return null;

  const claimed = scored.find((item) => item.id === claimedId);
  return claimed && claimed.score >= best.score - 0.05 ? claimed.id : best.id;
}





function tidy(text: string) {
  const clean = text
    .replace(/\(\s*\[[^\]]*\]\(https?:\/\/[^)\s]+\)\s*\)/g, "")
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, "$1")
    .replace(/\*\*|__/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const sentences = clean.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [clean];
  return sentences.slice(0, 4).join("").trim();
}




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


  while (messages.length && messages[0].role !== "user") messages.shift();
  return messages.length && messages[messages.length - 1].role === "user"
    ? messages
    : null;
}


type WebSource = { title: string; url: string };


function cleanSources(list: { title?: string; url?: string }[]): WebSource[] {
  const seen = new Set<string>();
  const result: WebSource[] = [];

  for (const item of list) {
    try {
      const url = new URL(String(item.url));

      [...url.searchParams.keys()]
        .filter((key) => key.startsWith("utm_"))
        .forEach((key) => url.searchParams.delete(key));
      if (!/^https?:$/.test(url.protocol) || seen.has(url.href)) continue;
      seen.add(url.href);
      result.push({ title: (item.title || url.hostname).slice(0, 120), url: url.href });
    } catch {

    }
    if (result.length === MAX_WEB_SOURCES) break;
  }

  return result;
}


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
  return response.json() as Promise<any>;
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

      ...(web ? { tools: [{ google_search: {} }] } : {}),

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

      ...(web ? { tools: [{ type: env("OPENAI_WEB_SEARCH_TOOL") || "web_search" }] } : {}),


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


async function ask(provider: Provider, apiKey: string, messages: ChatMessage[]) {
  const run = providers[provider];

  if (webSearchEnabled() && provider !== "groq") {
    try {
      return await run(apiKey, messages, true);
    } catch {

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

      webSources: source === "external" ? answer.sources : [],
      remaining,
      provider: selected.provider,
    });
  } catch {
    return json({ error: "O assistente está indisponível agora." }, 503);
  }
}
