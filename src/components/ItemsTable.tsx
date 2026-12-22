import { formatMoney, keepUnits, positions } from '../domain/format'
import type { OrderItem, summarize } from '../domain/order'
import type { StageId } from '../domain/stages'
import { PartDrawing } from './PartDrawing'

interface Props {
  items: OrderItem[]
  stageId: StageId
  summary: ReturnType<typeof summarize>
}

function missingText(item: OrderItem, stageId: StageId): { title: string; note: string } {
  if (stageId === 'received') {
    return { title: 'Ждёт подбора', note: 'Цена и срок появятся, когда найдём товар.' }
  }
  if (item.state === 'pending') {
    return { title: 'Подбираем товар', note: 'Цены пока нет, в итог позиция не входит.' }
  }
  if (stageId === 'approval') {
    return { title: 'Не нашли у поставщиков', note: 'В итог и счёт позиция не входит.' }
  }
  return { title: 'Заказ оформлен без этой позиции', note: 'Вы за неё не платите.' }
}

function ItemRow({ item, stageId }: { item: OrderItem; stageId: StageId }) {
  const { offer } = item
  const missing = offer ? null : missingText(item, stageId)

  return (
    <tr data-state={item.state}>
      <td className="cell-id">
        <span className="cell-id-inner">
          {item.id}
          <PartDrawing name={item.clientName} found={offer !== null} />
        </span>
      </td>
      <td className="cell-client">
        <span className="cell-label">Вы просили</span>
        {keepUnits(item.clientName)}
      </td>
      <td className="cell-offer">
        <span className="cell-label">Предлагаем</span>
        {offer ? (
          <>
            <strong>{keepUnits(offer.name)}</strong>
            <span className="muted">Артикул {offer.sku}</span>
          </>
        ) : (
          <span className="missing">
            <strong>{missing?.title}</strong>
            <span>{missing?.note}</span>
          </span>
        )}
      </td>
      <td className="cell-num cell-quantity">
        <span className="cell-label">Количество</span>
        {item.quantity}&nbsp;{item.unit}
      </td>
      <td className="cell-num cell-price">
        <span className="cell-label">Цена</span>
        {offer ? formatMoney(offer.unitPriceKopecks) : <span className="muted">Нет цены</span>}
      </td>
      <td className="cell-num cell-sum">
        <span className="cell-label">Сумма</span>
        {offer ? <strong>{formatMoney(offer.lineTotalKopecks)}</strong> : <span className="muted">Не в итоге</span>}
      </td>
      <td className="cell-eta">
        <span className="cell-label">Отгрузка</span>
        {offer?.shippingEta?.replace('-', '–') ?? <span className="muted">Срок неизвестен</span>}
      </td>
    </tr>
  )
}

export function ItemsTable({ items, stageId, summary }: Props) {
  return (
    <section className="items" aria-labelledby="items-title">
      <div className="items-head">
        <h2 id="items-title">Товары</h2>
        <p>
          {summary.matched === 0
            ? `${positions(summary.total)}, подбор ещё не начался`
            : `Подобрано ${summary.matched} из ${summary.total}`}
        </p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">№</th>
            <th scope="col">Вы просили</th>
            <th scope="col">Предлагаем</th>
            <th scope="col" className="cell-num">Кол-во</th>
            <th scope="col" className="cell-num">Цена</th>
            <th scope="col" className="cell-num">Сумма</th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <ItemRow key={item.id} item={item} stageId={stageId} />
          ))}
        </tbody>
      </table>
    </section>
  )
}
