/**
 * Configurações de fallback para execução local.
 * Em produção, configure credenciais como variáveis protegidas no provedor.
 * Valores de process.env têm prioridade sobre este arquivo.
 */
const config: Record<string, string> = {
  // ---- Assistente de IA (uma chave basta; a ordem de uso é Gemini, OpenAI, Groq, Anthropic)
  OPENAI_API_KEY: "",
  // GEMINI_API_KEY: "",
  // GROQ_API_KEY: "",
  // ANTHROPIC_API_KEY: "",

  // ---- Profissionais (login em /profissional/entrar). TROQUE a senha de teste.
  ADMIN_USERS: "",
  // Texto longo e aleatório que assina o login dos profissionais.
  ADMIN_SECRET: "",

  // ---- Banco das mensagens e das consultas (obrigatório para "falar com um humano"
  // e para "marque sua consulta" funcionarem em produção).
  // Crie grátis em https://upstash.com (Redis -> Create database) e copie, da aba REST:
  UPSTASH_REDIS_REST_URL: "",
  UPSTASH_REDIS_REST_TOKEN: "",

  // ---- Limites do assistente de IA (opcional)
  // CHAT_DAILY_LIMIT: "10",          // perguntas por visitante por dia
  // CHAT_GLOBAL_DAILY_LIMIT: "300",  // perguntas por dia no site todo
};

export default config;