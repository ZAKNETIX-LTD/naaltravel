import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHandler } from './http.ts'

const handle = createHandler(() => process.env, { assumeApiRoot: true })

export const maxDuration = 60

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return handle(req, res, () => {
    res.statusCode = 404
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'Not found' }))
  })
}
