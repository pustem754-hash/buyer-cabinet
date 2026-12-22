import { describe, expect, it } from 'vitest'
import { handle } from './handler.js'

const BASE = 'https://demo.test/api/orders/853933'

function send(method: string, path: string, stage?: string, body?: unknown) {
  return handle(
    new Request(`${BASE}${path}`, {
      method,
      headers: stage ? { cookie: `other=1; demo_stage=${stage}` } : {},
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
}

describe('API заявки', () => {
  it('без cookie отдаёт исходную заявку: 9 из 10 и 131 786 ₽', async () => {
    const response = await send('GET', '')
    const view = await response.json()
    expect(response.status).toBe(200)
    expect(view.stageId).toBe('matching')
    expect(view.summary).toEqual({ total: 10, matched: 9, unmatched: 1, totalKopecks: 13178600 })
  })

  it('подтверждение переводит заявку к оплате и запоминает этап', async () => {
    const response = await send('POST', '/approve', 'approval')
    expect((await response.json()).stageId).toBe('payment')
    expect(response.headers.get('set-cookie')).toContain('demo_stage=payment')
    expect(response.headers.get('set-cookie')).toContain('HttpOnly')
  })

  it('поиск возвращает заявку к подбору', async () => {
    const response = await send('POST', '/continue-search', 'approval')
    expect((await response.json()).stageId).toBe('matching')
  })

  it('нельзя подтвердить заказ до конца подбора или повторно', async () => {
    for (const stage of ['received', 'matching', 'payment', 'packing', 'shipped']) {
      expect((await send('POST', '/approve', stage)).status).toBe(409)
    }
  })

  it('счёт отдаётся только после начала подбора', async () => {
    expect((await send('GET', '/invoice', 'received')).status).toBe(409)
    const response = await send('GET', '/invoice', 'payment')
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('/invoice-demo.pdf')
  })

  it('демо-переключатель принимает только известные этапы', async () => {
    expect((await send('PUT', '/demo-stage', undefined, { stage: 'shipped' })).status).toBe(200)
    expect((await send('PUT', '/demo-stage', undefined, { stage: 'free' })).status).toBe(400)
    expect((await send('PUT', '/demo-stage')).status).toBe(400)
  })

  it('чужая заявка и неизвестный адрес дают 404', async () => {
    expect((await handle(new Request('https://demo.test/api/orders/1'))).status).toBe(404)
    expect((await handle(new Request(`${BASE}0`))).status).toBe(404)
    expect((await send('DELETE', '')).status).toBe(404)
  })
})
