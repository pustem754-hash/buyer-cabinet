import { STAGES, parseStage, type StageId } from '../domain/stages'

interface Props {
  stageId: StageId
  busy: boolean
  onChange: (stage: StageId) => void
}

/** Служебная полоса для проверяющего. В рабочем кабинете её не будет. */
export function DemoBar({ stageId, busy, onChange }: Props) {
  const index = STAGES.findIndex((stage) => stage.id === stageId)
  const next = STAGES[(index + 1) % STAGES.length]

  return (
    <div className="demo">
      <div className="demo-inner">
        <label htmlFor="demo-stage">Демо: этап заявки</label>
        <select id="demo-stage" value={stageId} onChange={(event) => onChange(parseStage(event.target.value))}>
          {STAGES.map((stage, position) => (
            <option key={stage.id} value={stage.id}>
              {position + 1}. {stage.title}
            </option>
          ))}
        </select>
        <button type="button" disabled={busy} onClick={() => onChange(next.id)}>
          {index === STAGES.length - 1 ? 'В начало' : 'Следующий этап'}
        </button>
      </div>
    </div>
  )
}
