import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'



const store = globalThis as unknown as { __localApiKeys?: Set<string> }
const appliedKeys = (store.__localApiKeys ??= new Set<string>())






function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {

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


export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
})
