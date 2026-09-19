import { loadEnv, type Plugin } from 'vite'
import { createHandler } from './http.ts'

export function amadeusApiPlugin(): Plugin {
  let env: Record<string, string | undefined> = {}
  return {
    name: 'amadeus-api',
    configResolved(config) {
      env = { ...process.env, ...loadEnv(config.mode, config.envDir || process.cwd(), '') }
    },
    configureServer(server) {
      server.middlewares.use(createHandler(() => env))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createHandler(() => env))
    },
  }
}
