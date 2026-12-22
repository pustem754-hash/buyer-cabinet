import { order } from '../src/domain/order.js'
import { STAGES, decide, getStage, parseStage, type StageId } from '../src/domain/stages.js'
import { buildView } from '../src/domain/view.js'

const COOKIE = 'demo_stage'
const BASE = `/api/orders/${order.number}`

function readStage(request: Request): StageId {
  const pair = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === COOKIE)
  return parseStage(pair?.[1] ?? null)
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

/** Отдаёт заявку на новом этапе и запоминает этап у этого посетителя. */
function saveStage(request: Request, stageId: StageId): Response {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return json(buildView(stageId, `${BASE}/invoice`), 200, {
    'set-cookie': `${COOKIE}=${stageId}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=86400${secure}`,
  })
}

async function readRequestedStage(request: Request): Promise<StageId | null> {
  const body: unknown = await request.json().catch(() => null)
  const value = typeof body === 'object' && body !== null && 'stage' in body ? body.stage : null
  return STAGES.find((stage) => stage.id === value)?.id ?? null
}

export async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) return fail(404, 'Заявка не найдена')

  const route = `${request.method} ${pathname.slice(BASE.length)}`
  const current = readStage(request)

  switch (route) {
    case 'GET ':
      return json(buildView(current, `${BASE}/invoice`))

    case 'POST /approve':
    case 'POST /continue-search': {
      const next = decide(current, route === 'POST /approve' ? 'approve' : 'continue-search')
      return next ? saveStage(request, next) : fail(409, 'На этом этапе решение уже не требуется')
    }

    case 'GET /invoice':
      if (getStage(current).payment === 'none') return fail(409, 'Счёт ещё не выставлен')
      return new Response(null, {
        status: 302,
        headers: { location: `/${order.invoice.filename}`, 'cache-control': 'no-store' },
      })

    // Только для демонстрации: в рабочей системе этап меняют сотрудники и оплата.
    case 'PUT /demo-stage': {
      const requested = await readRequestedStage(request)
      return requested ? saveStage(request, requested) : fail(400, 'Неизвестный этап')
    }

    default:
      return fail(404, 'Такого действия нет')
  }
}
