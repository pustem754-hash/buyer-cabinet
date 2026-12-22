import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHandler } from './handler.js'
import type { Store } from './store.js'

const MAX_BODY_BYTES = 1024

/** Переводит запрос Node.js в стандартный Request и обратно. */
export function createApi(store: Store) {
  const handle = createHandler(store)

  return async function respond(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req as AsyncIterable<Buffer>) {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        res.writeHead(413, { connection: 'close' }).end()
        return
      }
      chunks.push(chunk)
    }

    const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'
    const response = await handle(
      new Request(`${protocol}://localhost${req.url}`, {
        method: req.method,
        headers: { cookie: req.headers.cookie ?? '' },
        body: size > 0 ? Buffer.concat(chunks).toString('utf8') : undefined,
      }),
    )
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  }
}
