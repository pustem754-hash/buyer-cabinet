import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { order } from '../src/domain/order.js'
import { DEFAULT_STAGE, STAGES, decide, getStage, type StageId } from '../src/domain/stages.js'
import { buildView } from '../src/domain/view.js'
import type { Actor, Store } from './store.js'

const COOKIE = 'visitor'
const VISITOR_ID = /^[0-9a-f-]{36}$/
const BASE = `/api/orders/${order.number}`
// Адрес для браузера относительный, чтобы приложение работало и в подпапке сайта.
const INVOICE_URL = `api/orders/${order.number}/invoice`

function readVisitorId(request: Request): string | null {
  const pair = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === COOKIE)
  return pair && VISITOR_ID.test(pair[1] ?? '') ? pair[1] : null
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })
}

function fail(status: number, message: string): Response {
  return json({ error: message }, status)
}

async function readRequestedStage(request: Request): Promise<StageId | null> {
  const body: unknown = await request.json().catch(() => null)
  const value = typeof body === 'object' && body !== null && 'stage' in body ? body.stage : null
  return STAGES.find((stage) => stage.id === value)?.id ?? null
}

async function sendInvoice(): Promise<Response> {
  return new Response(await readFile(`public/${order.invoice.filename}`), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="schet-${order.invoice.number}.pdf"`,
      'cache-control': 'no-store',
    },
  })
}

export function createHandler(store: Store) {
  return async function handle(request: Request): Promise<Response> {
    const { pathname, protocol } = new URL(request.url)
    if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) return fail(404, 'Заявка не найдена')

    const route = `${request.method} ${pathname.slice(BASE.length)}`
    const visitorId = readVisitorId(request)
    const current = visitorId ? store.currentStage(visitorId) : DEFAULT_STAGE

    /** Сохраняет этап в базу и отдаёт заявку уже в новом состоянии. */
    function saveStage(stage: StageId, actor: Actor): Response {
      const id = visitorId ?? randomUUID()
      store.changeStage(id, stage, actor)
      const secure = protocol === 'https:' ? '; Secure' : ''
      // Path не указан намеренно: браузер ограничит cookie адресом этой заявки.
      return json(buildView(stage, INVOICE_URL), 200, {
        'set-cookie': `${COOKIE}=${id}; HttpOnly; SameSite=Lax; Max-Age=86400${secure}`,
      })
    }

    switch (route) {
      case 'GET ':
        return json(buildView(current, INVOICE_URL))

      case 'GET /history':
        return json(visitorId ? store.history(visitorId) : [])

      case 'POST /approve':
      case 'POST /continue-search': {
        const next = decide(current, route === 'POST /approve' ? 'approve' : 'continue-search')
        return next ? saveStage(next, 'buyer') : fail(409, 'На этом этапе решение уже не требуется')
      }

      case 'GET /invoice':
        return getStage(current).payment === 'none' ? fail(409, 'Счёт ещё не выставлен') : sendInvoice()

      // Только для демонстрации: в рабочей системе этап меняют сотрудники и оплата.
      case 'PUT /demo-stage': {
        const requested = await readRequestedStage(request)
        return requested ? saveStage(requested, 'demo') : fail(400, 'Неизвестный этап')
      }

      default:
        return fail(404, 'Такого действия нет')
    }
  }
}
