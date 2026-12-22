import raw from '../data/order.json' with { type: 'json' }

/** Что сейчас с позицией: подобрана, ищем, не нашли у поставщиков. */
export type ItemState = 'matched' | 'pending' | 'unavailable'

export interface OrderItem {
  id: number
  clientName: string
  quantity: number
  unit: string
  state: ItemState
  /** Заполнено только у подобранной позиции: цены «0 ₽» у неподобранной быть не может. */
  offer: {
    name: string
    sku: string
    unitPriceKopecks: number
    lineTotalKopecks: number
    shippingEta: string | null
  } | null
}

export interface Order {
  number: string
  payer: { name: string; inn: string; kpp: string; address: string; email: string }
  invoice: { number: string; filename: string }
  items: OrderItem[]
}

function toItem(source: (typeof raw.items)[number]): OrderItem {
  const base = {
    id: source.id,
    clientName: source.clientName,
    quantity: source.quantity,
    unit: source.unit,
  }
  if (
    source.status !== 'matched' ||
    source.supplierName === null ||
    source.supplierSku === null ||
    source.unitPriceKopecks === null ||
    source.lineTotalKopecks === null
  ) {
    return { ...base, state: 'pending', offer: null }
  }
  return {
    ...base,
    state: 'matched',
    offer: {
      name: source.supplierName,
      sku: source.supplierSku,
      unitPriceKopecks: source.unitPriceKopecks,
      lineTotalKopecks: source.lineTotalKopecks,
      shippingEta: source.shippingEta,
    },
  }
}

export const order: Order = {
  number: raw.number,
  payer: raw.payer,
  invoice: raw.invoice,
  items: raw.items.map(toItem),
}

/** Итог считаем по строкам, а не берём готовым числом: он всегда сходится с таблицей. */
export function summarize(items: OrderItem[]) {
  const priced = items.filter((item) => item.offer !== null)
  return {
    total: items.length,
    matched: priced.length,
    unmatched: items.length - priced.length,
    totalKopecks: priced.reduce((sum, item) => sum + (item.offer?.lineTotalKopecks ?? 0), 0),
  }
}
