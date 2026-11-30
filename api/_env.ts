import config from "../server-config.ts";

/**
 * Lê uma configuração: variável de ambiente (Vercel ou .env.local) e, se ela
 * não existir, o valor de server-config.ts. SERVER_CONFIG=off ignora o arquivo (testes).
 */
export function env(name: string): string {
  if (name in process.env) return process.env[name] ?? "";
  if (process.env.SERVER_CONFIG === "off") return "";
  return config[name] ?? "";
}