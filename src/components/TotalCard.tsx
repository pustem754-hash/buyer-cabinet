import { formatMoney, positions } from '../domain/format'
import type { summarize } from '../domain/order'
import type { PaymentState, Stage } from '../domain/stages'
import type { OrderView } from '../domain/view'
import { InvoiceLink } from './InvoiceLink'

interface Props {
  stage: Stage
  summary: ReturnType<typeof summarize>
  invoice: OrderView['invoice']
}

const PAYMENT: Record<PaymentState, { label: string; hint: string }> = {
  none: { label: 'Счёта пока нет', hint: 'Он появится, когда подберём товары.' },
  early: { label: 'Не оплачено', hint: 'Платить пока рано: состав заказа ещё не подтверждён.' },
  due: { label: 'Ждёт оплаты', hint: 'Состав подтверждён, счёт можно оплатить.' },
  paid: { label: 'Оплачено', hint: 'Деньги получены полностью.' },
}

function totalNote(stage: Stage, matched: number): string {
  switch (stage.id) {
    case 'received':
      return 'Посчитаем, когда подберём товары.'
    case 'matching':
      return `Это сумма за ${positions(matched)}. Итог вырастет, если найдём последнюю.`
    case 'approval':
      return `Это сумма за ${positions(matched)}. Она изменится, если продолжим поиск и найдём тройник.`
    default:
      return `Окончательная сумма за ${positions(matched)}.`
  }
}

export function TotalCard({ stage, summary, invoice }: Props) {
  const payment = PAYMENT[stage.payment]

  return (
    <section className="card" aria-labelledby="total-title">
      <h2 id="total-title">{stage.payment === 'due' || stage.payment === 'paid' ? 'Итого' : 'Итог на сейчас'}</h2>
      <p className="total">{summary.matched > 0 ? formatMoney(summary.totalKopecks) : 'Ещё не рассчитан'}</p>
      <p className="note">{totalNote(stage, summary.matched)}</p>

      <div className="payment" data-payment={stage.payment}>
        <h3>Оплата</h3>
        <p className="payment-label">{payment.label}</p>
        <p className="note">{payment.hint}</p>
      </div>

      {invoice && (
        <div className="invoice">
          <InvoiceLink invoice={invoice} />
          <p className="note">
            № {invoice.number}, {positions(summary.matched)}. Счёт учебный, оплачивать его по-настоящему нельзя.
          </p>
        </div>
      )}
    </section>
  )
}
