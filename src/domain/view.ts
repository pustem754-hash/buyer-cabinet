import { order, summarize, type Order, type OrderItem } from './order.js'
import { getStage, itemsAtStage, type StageId } from './stages.js'

/** Всё, что нужно странице. Одинаково собирается на сервере и в копии без сервера. */
export interface OrderView {
  number: string
  payer: Order['payer']
  stageId: StageId
  items: OrderItem[]
  summary: ReturnType<typeof summarize>
  invoice: { number: string; url: string } | null
}

export function buildView(stageId: StageId, invoiceUrl: string): OrderView {
  const items = itemsAtStage(order.items, stageId)
  return {
    number: order.number,
    payer: order.payer,
    stageId,
    items,
    summary: summarize(items),
    invoice: getStage(stageId).payment === 'none' ? null : { number: order.invoice.number, url: invoiceUrl },
  }
}
