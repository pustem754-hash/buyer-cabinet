import { describe, expect, it } from 'vitest'
import raw from '../data/order.json'
import { formatMoney, positions } from './format'
import { order, summarize } from './order'
import { STAGES, itemsAtStage, parseStage } from './stages'

describe('суммы', () => {
  it('сумма каждой строки равна цене, умноженной на количество', () => {
    for (const { offer, quantity } of order.items) {
      if (offer) expect(offer.unitPriceKopecks * quantity).toBe(offer.lineTotalKopecks)
    }
  })

  it('итог по строкам совпадает с итогом заявки: 131 786 ₽', () => {
    const summary = summarize(order.items)
    expect(summary.totalKopecks).toBe(raw.totalKopecks)
    expect(summary.totalKopecks).toBe(13178600)
    expect(summary.matched).toBe(raw.processedCount)
    expect(summary.total).toBe(raw.totalCount)
  })

  it('у неподобранной позиции нет предложения, а не нулевая цена', () => {
    const last = order.items[9]
    expect(last.state).toBe('pending')
    expect(last.offer).toBeNull()
  })
})

describe('этапы', () => {
  it('на первом этапе ничего не оценено', () => {
    const summary = summarize(itemsAtStage(order.items, 'received'))
    expect(summary).toMatchObject({ matched: 0, unmatched: 10, totalKopecks: 0 })
  })

  it('на всех этапах после подбора итог равен сумме счёта', () => {
    for (const stage of STAGES.slice(1)) {
      expect(summarize(itemsAtStage(order.items, stage.id)).totalKopecks).toBe(13178600)
    }
  })

  it('платить просим только на этапе оплаты', () => {
    expect(STAGES.filter((stage) => stage.payment === 'due').map((stage) => stage.id)).toEqual(['payment'])
  })

  it('неизвестный этап в адресе открывает исходное состояние заявки', () => {
    expect(parseStage('что-то')).toBe('matching')
    expect(parseStage(null)).toBe('matching')
    expect(parseStage('shipped')).toBe('shipped')
  })
})

describe('формат', () => {
  it('деньги и склонения', () => {
    expect(formatMoney(13178600).replace(/\s/g, ' ')).toBe('131 786 ₽')
    expect(formatMoney(150).replace(/\s/g, ' ')).toBe('1,50 ₽')
    expect([1, 2, 5, 11, 21].map((n) => positions(n).replace(/\s/g, ' '))).toEqual([
      '1 позиция',
      '2 позиции',
      '5 позиций',
      '11 позиций',
      '21 позиция',
    ])
  })
})
