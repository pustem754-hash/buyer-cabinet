import { DatabaseSync } from 'node:sqlite'
import { DEFAULT_STAGE, parseStage, type StageId } from '../src/domain/stages.js'

/** Кто сменил этап: покупатель кнопкой или демо-переключатель. */
export type Actor = 'buyer' | 'demo'

export interface StageChange {
  stage: StageId
  actor: Actor
  changedAt: string
}

export interface Store {
  currentStage: (visitorId: string) => StageId
  changeStage: (visitorId: string, stage: StageId, actor: Actor) => void
  history: (visitorId: string) => StageChange[]
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Этап не перезаписывается: каждая смена добавляет строку, текущий этап берётся из последней.
 * Так всегда видно, кто и когда подтвердил заказ.
 */
export function openStore(path: string): Store {
  const db = new DatabaseSync(path)
  db.exec(`
    CREATE TABLE IF NOT EXISTS stage_changes (
      id INTEGER PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      stage TEXT NOT NULL,
      actor TEXT NOT NULL CHECK (actor IN ('buyer', 'demo')),
      changed_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS stage_changes_visitor ON stage_changes (visitor_id, id);
    CREATE INDEX IF NOT EXISTS stage_changes_date ON stage_changes (changed_at);
  `)

  const last = db.prepare('SELECT stage FROM stage_changes WHERE visitor_id = ? ORDER BY id DESC LIMIT 1')
  const all = db.prepare(
    'SELECT stage, actor, changed_at AS changedAt FROM stage_changes WHERE visitor_id = ? ORDER BY id',
  )
  const insert = db.prepare('INSERT INTO stage_changes (visitor_id, stage, actor, changed_at) VALUES (?, ?, ?, ?)')
  const removeOld = db.prepare('DELETE FROM stage_changes WHERE changed_at < ?')

  return {
    currentStage: (visitorId) => {
      const row = last.get(visitorId)
      return row ? parseStage(String(row.stage)) : DEFAULT_STAGE
    },
    changeStage: (visitorId, stage, actor) => {
      const now = Date.now()
      // Демо-копии живут сутки, как и cookie посетителя.
      removeOld.run(new Date(now - DAY_MS).toISOString())
      insert.run(visitorId, stage, actor, new Date(now).toISOString())
    },
    history: (visitorId) => all.all(visitorId) as unknown as StageChange[],
  }
}
