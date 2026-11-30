import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Variáveis que este plugin colocou em process.env (para refazer a leitura a cada reinício).
// Fica no globalThis porque o Vite recarrega este arquivo ao reiniciar e perderia uma variável local.
const store = globalThis as unknown as { __localApiKeys?: Set<string> }
const appliedKeys = (store.__localApiKeys ??= new Set<string>())

/**
 * Em desenvolvimento (`npm run dev`), executa as funções da pasta `api/` (chat e
 * mensagens) localmente, como a Vercel faz em produção. As variáveis vêm do
 * arquivo `.env.local` (ele não é enviado para o navegador nem para o Git).
 */
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      // Esquece o que foi lido antes: assim, valores alterados depois no .env.local valem.
      for (const key of appliedKeys) delete process.env[key]
      appliedKeys.clear()

      const env = loadEnv(server.config.mode, server.config.root, '')
      for (const [key, value] of Object.entries(env)) {
        if (
          /^(ANTHROPIC_|GEMINI_|GROQ_|OPENAI_|AI_|CHAT_|ADMIN_|UPSTASH_|INBOX_)/.test(key) &&
          !(key in process.env)
        ) {
          process.env[key] = value
          appliedKeys.add(key)
        }
      }

      // Sem banco configurado, as mensagens ficam na memória do servidor local (só para testes).
      if (!process.env.UPSTASH_REDIS_REST_URL && !process.env.INBOX_STORE) {
        process.env.INBOX_STORE = 'memory'
        appliedKeys.add('INBOX_STORE')
      }

      server.middlewares.use(async (req, res, next) => {
        const match = /^\/api\/([a-z-]+)(?:\?.*)?$/.exec(req.url ?? '')
        if (!match) return next()

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }

        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)

          const mod = await server.ssrLoadModule(`/api/${match[1]}.ts`)
          const headers: Record<string, string> = { 'content-type': 'application/json' }
          for (const name of ['authorization', 'x-forwarded-for']) {
            const value = req.headers[name]
            if (typeof value === 'string') headers[name] = value
          }

          const response: Response = await mod.POST(
            new Request(`http://localhost${req.url ?? '/'}`, {
              method: 'POST',
              headers,
              body: Buffer.concat(chunks),
            }),
          )

          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          server.config.logger.error(String(error))
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: 'Erro no servidor local.' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
})
