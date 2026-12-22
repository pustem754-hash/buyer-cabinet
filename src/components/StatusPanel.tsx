import type { RefObject } from 'react'
import { STAGES, type Decision, type Stage } from '../domain/stages'

interface Props {
  stage: Stage
  busy: boolean
  headingRef: RefObject<HTMLHeadingElement | null>
  onDecide: (decision: Decision) => void
}

const STEP_STATE = { done: 'пройден', current: 'сейчас', ahead: 'впереди' }

export function StatusPanel({ stage, busy, headingRef, onDecide }: Props) {
  const current = STAGES.findIndex((item) => item.id === stage.id)

  return (
    <section className="status" data-action={stage.action !== null} aria-labelledby="status-title">
      <div className="status-main">
        <div aria-live="polite">
          <h2 id="status-title" ref={headingRef} tabIndex={-1}>
            {stage.title}
          </h2>
          <p className="status-now">{stage.now}</p>
        </div>

        <dl className="status-facts">
          <div>
            <dt>Что дальше</dt>
            <dd>{stage.next}</dd>
          </div>
          <div>
            <dt>От вас сейчас</dt>
            <dd>
              {stage.action === null && 'Ничего не нужно.'}
              {stage.action === 'approve' && 'Решите, оформлять ли заказ без тройника DN160/110.'}
              {stage.action === 'pay' && 'Скачайте счёт и оплатите его.'}
            </dd>
          </div>
        </dl>

        {stage.action === 'approve' && (
          <div className="status-actions">
            <button type="button" className="button primary" disabled={busy} onClick={() => onDecide('approve')}>
              Подтвердить 9 позиций
            </button>
            <button type="button" className="button" disabled={busy} onClick={() => onDecide('continue-search')}>
              Искать тройник дальше
            </button>
          </div>
        )}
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
