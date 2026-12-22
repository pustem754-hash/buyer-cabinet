import type { ReactNode, RefObject } from 'react'
import { STAGES, type Decision, type Stage } from '../domain/stages'
import type { OrderView } from '../domain/view'
import { InvoiceLink } from './InvoiceLink'

interface Props {
  stage: Stage
  invoice: OrderView['invoice']
  busy: boolean
  headingRef: RefObject<HTMLHeadingElement | null>
  onDecide: (decision: Decision) => void
}

const STEP_STATE = { done: 'пройден', current: 'сейчас', ahead: 'впереди' }

/** Что нужно от покупателя. Главная кнопка всегда здесь, рядом со статусом. */
function BuyerTask({ stage, invoice, busy, onDecide }: Omit<Props, 'headingRef'>) {
  let title = 'От вас ничего не нужно'
  let text = 'Сейчас работаем мы.'
  let actions: ReactNode = null

  if (stage.action === 'approve') {
    title = 'Оформить заказ без тройника?'
    text = 'Можно взять 9 найденных позиций сейчас или подождать, пока ищем тройник DN160/110.'
    actions = (
      <>
        <button type="button" className="button primary" disabled={busy} onClick={() => onDecide('approve')}>
          Подтвердить 9 позиций
        </button>
        <button type="button" className="button" disabled={busy} onClick={() => onDecide('continue-search')}>
          Искать тройник дальше
        </button>
      </>
    )
  } else if (stage.action === 'pay') {
    title = 'Оплатите счёт'
    text = 'Скачайте его и передайте в бухгалтерию или оплатите через банк.'
    actions = invoice && <InvoiceLink invoice={invoice} primary />
  } else if (stage.id === 'shipped') {
    title = 'Проверьте товар при получении'
    text = 'Сверьте количество и осмотрите упаковку.'
  }

  return (
    <div className="card task" data-action={stage.action !== null}>
      <h3>{title}</h3>
      <p>{text}</p>
      {actions && <div className="task-actions">{actions}</div>}
    </div>
  )
}

export function StatusPanel({ stage, invoice, busy, headingRef, onDecide }: Props) {
  const current = STAGES.findIndex((item) => item.id === stage.id)

  return (
    <section className="status" aria-labelledby="status-title">
      <div className="status-main">
        <div aria-live="polite">
          <h2 id="status-title" ref={headingRef} tabIndex={-1}>
            {stage.title}
          </h2>
          <p className="status-now">{stage.now}</p>
          <p className="status-next">
            <strong>Что дальше:</strong> {stage.next}
          </p>
        </div>
        <BuyerTask stage={stage} invoice={invoice} busy={busy} onDecide={onDecide} />
      </div>

      <ol className="pipe" aria-label="Этапы заявки">
        {STAGES.map((item, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'ahead'
          return (
            <li key={item.id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <i className="pipe-fill" aria-hidden="true" />
              <i className="pipe-joint" aria-hidden="true" />
              <span className="pipe-label">{item.label}</span>
              <span className="sr-only">, {STEP_STATE[state]}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
