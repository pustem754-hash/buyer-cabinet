import { beforeEach, describe, expect, it } from 'vitest'
import { createHandler } from './handler.js'
import { openStore } from './store.js'

const BASE = 'https://demo.test/api/orders/853933'

let handle: ReturnType<typeof createHandler>

beforeEach(() => {
  handle = createHandler(openStore(':memory:'))
})

/** Посетитель со своей cookie, как отдельный браузер. */
function openBrowser() {
  let cookie = ''
  return async (method: string, path: string, body?: unknown) => {
    const response = await handle(
      new Request(`${BASE}${path}`, {
        method,
        headers: { cookie: `other=1; ${cookie}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie
    return response
  }
}

describe('API заявки', () => {
  it('новому посетителю отдаёт исходную заявку: 9 из 10 и 131 786 ₽', async () => {
    const response = await openBrowser()('GET', '')
    const view = await response.json()
    expect(response.status).toBe(200)
    expect(view.stageId).toBe('matching')
    expect(view.summary).toEqual({ total: 10, matched: 9, unmatched: 1, totalKopecks: 13178600 })
  })

  it('подтверждение переводит заявку к оплате и сохраняется в базе', async () => {
    const send = openBrowser()
    await send('PUT', '/demo-stage', { stage: 'approval' })
    const response = await send('POST', '/approve')
    expect((await response.json()).stageId).toBe('payment')
    expect(response.headers.get('set-cookie')).toContain('HttpOnly')
    expect((await (await send('GET', '')).json()).stageId).toBe('payment')
  })

  it('поиск возвращает заявку к подбору', async () => {
    const send = openBrowser()
    await send('PUT', '/demo-stage', { stage: 'approval' })
    expect((await (await send('POST', '/continue-search')).json()).stageId).toBe('matching')
  })

  it('история показывает, кто менял этап', async () => {
    const send = openBrowser()
    expect(await (await send('GET', '/history')).json()).toEqual([])
    await send('PUT', '/demo-stage', { stage: 'approval' })
    await send('POST', '/approve')
    expect(await (await send('GET', '/history')).json()).toMatchObject([
      { stage: 'approval', actor: 'demo' },
      { stage: 'payment', actor: 'buyer' },
    ])
  })

  it('посетители не видят изменений друг друга', async () => {
    const first = openBrowser()
    const second = openBrowser()
    await first('PUT', '/demo-stage', { stage: 'shipped' })
    expect((await (await second('GET', '')).json()).stageId).toBe('matching')
    expect(await (await second('GET', '/history')).json()).toEqual([])
  })

  it('нельзя подтвердить заказ до конца подбора или повторно', async () => {
    const send = openBrowser()
    for (const stage of ['received', 'matching', 'payment', 'packing', 'shipped']) {
      await send('PUT', '/demo-stage', { stage })
      expect((await send('POST', '/approve')).status).toBe(409)
    }
  })

  it('счёт отдаётся файлом и только после начала подбора', async () => {
    const send = openBrowser()
    await send('PUT', '/demo-stage', { stage: 'received' })
    expect((await send('GET', '/invoice')).status).toBe(409)

    await send('PUT', '/demo-stage', { stage: 'payment' })
    const response = await send('GET', '/invoice')
    expect(response.headers.get('content-type')).toBe('application/pdf')
    const file = Buffer.from(await response.arrayBuffer())
    expect(file.subarray(0, 5).toString()).toBe('%PDF-')
    expect(file.length).toBe(79481)
  })

  it('демо-переключатель принимает только известные этапы', async () => {
    const send = openBrowser()
    expect((await send('PUT', '/demo-stage', { stage: 'free' })).status).toBe(400)
    expect((await send('PUT', '/demo-stage')).status).toBe(400)
  })

  it('чужая заявка и неизвестный адрес дают 404', async () => {
    expect((await handle(new Request('https://demo.test/api/orders/1'))).status).toBe(404)
    expect((await handle(new Request(`${BASE}0`))).status).toBe(404)
    expect((await openBrowser()('DELETE', '')).status).toBe(404)
  })
})
