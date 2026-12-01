import config from "../server-config.ts";





export function env(name: string): string {
  if (name in process.env) return process.env[name] ?? "";
  if (process.env.SERVER_CONFIG === "off") return "";
  return config[name] ?? "";
}