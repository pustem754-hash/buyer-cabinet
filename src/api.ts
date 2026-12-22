import { order } from './domain/order'
import { decide, parseStage, type Decision, type StageId } from './domain/stages'
import { buildView, type OrderView } from './domain/view'

export interface OrderApi {
  load: () => Promise<OrderView>
  decide: (decision: Decision) => Promise<OrderView>
  setDemoStage: (stage: StageId) => Promise<OrderView>
}

const BASE = `/api/orders/${order.number}`

async function send(path: string, method = 'GET', body?: unknown): Promise<OrderView> {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new Error(`API ${response.status}`)
  return response.json()
}

const serverApi: OrderApi = {
  load: () => send(''),
  decide: (decision) => send(`/${decision}`, 'POST'),
  setDemoStage: (stage) => send('/demo-stage', 'PUT', { stage }),
}

/** Копия для статического хостинга: те же правила, но этап живёт в памяти страницы. */
function createStaticApi(): OrderApi {
  let stage = parseStage(null)
  const view = () => buildView(stage, `${import.meta.env.BASE_URL}${order.invoice.filename}`)
  return {
    load: async () => view(),
    decide: async (decision) => {
      const next = decide(stage, decision)
      if (!next) throw new Error('Решение недоступно на этом этапе')
      stage = next
      return view()
    },
    setDemoStage: async (next) => {
      stage = next
      return view()
    },
  }
}

export const api = import.meta.env.VITE_STATIC === 'true' ? createStaticApi() : serverApi
