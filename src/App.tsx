import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'
import { DemoBar } from './components/DemoBar'
import { ItemsTable } from './components/ItemsTable'
import { PayerCard } from './components/PayerCard'
import { StatusPanel } from './components/StatusPanel'
import { ThemeToggle } from './components/ThemeToggle'
import { TotalCard } from './components/TotalCard'
import { getStage, parseStage, type Decision, type StageId } from './domain/stages'
import type { OrderView } from './domain/view'

/** Этап хранится и в адресе: ссылкой можно показать любое состояние. */
function rememberInUrl(stage: StageId) {
  const url = new URL(window.location.href)
  url.searchParams.set('stage', stage)
  window.history.replaceState(null, '', url)
}

function loadFirst(): Promise<OrderView> {
  const requested = new URLSearchParams(window.location.search).get('stage')
  return requested ? api.setDemoStage(parseStage(requested)) : api.load()
}

export function App() {
  const [view, setView] = useState<OrderView | null>(null)
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const statusRef = useRef<HTMLHeadingElement>(null)

  const run = useCallback(async (request: () => Promise<OrderView>): Promise<OrderView | null> => {
    setBusy(true)
    setFailed(false)
    try {
      const next = await request()
      setView(next)
      return next
    } catch {
      setFailed(true)
      return null
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    void run(loadFirst)
  }, [run])

  async function changeStage(stage: StageId) {
    const next = await run(() => api.setDemoStage(stage))
    if (next) rememberInUrl(next.stageId)
  }

  // Решение покупателя меняет экран, поэтому возвращаем его к новому статусу.
  async function decide(decision: Decision) {
    const next = await run(() => api.decide(decision))
    if (!next) return
    rememberInUrl(next.stageId)
    statusRef.current?.focus({ preventScroll: true })
    statusRef.current?.scrollIntoView({ block: 'center' })
  }

  if (!view) {
    return (
      <main className="page">
        <section className="card" aria-live="polite">
          <h1>{failed ? 'Не удалось загрузить заявку' : 'Загружаем заявку'}</h1>
          {failed && (
            <>
              <p className="retry-text">Проверьте интернет и попробуйте ещё раз.</p>
              <button type="button" className="button primary" onClick={() => void run(loadFirst)}>
                Загрузить снова
              </button>
            </>
          )}
        </section>
      </main>
    )
  }

  const stage = getStage(view.stageId)

  return (
    <>
      <DemoBar stageId={view.stageId} busy={busy} onChange={(next) => void changeStage(next)} />
      <main aria-busy={busy}>
        <div className="top">
          <header className="order-head">
            <div>
              <h1>Заявка № {view.number}</h1>
              <p>{view.payer.name}</p>
            </div>
            <ThemeToggle />
          </header>

          {failed && (
            <p className="alert" role="alert">
              Не удалось сохранить изменение. Заявка осталась на прежнем этапе, попробуйте ещё раз.
            </p>
          )}

          <StatusPanel
            stage={stage}
            invoice={view.invoice}
            busy={busy}
            headingRef={statusRef}
            onDecide={(decision) => void decide(decision)}
          />
        </div>

        <div className="page columns">
          <ItemsTable items={view.items} stageId={view.stageId} summary={view.summary} />
          <aside className="side" aria-label="Сумма, счёт и реквизиты">
            <TotalCard stage={stage} summary={view.summary} invoice={view.invoice} />
            <PayerCard payer={view.payer} />
          </aside>
        </div>
      </main>
    </>
  )
}
