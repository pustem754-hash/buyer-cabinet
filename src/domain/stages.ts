import type { OrderItem } from './order.js'

export type StageId = 'received' | 'matching' | 'approval' | 'payment' | 'packing' | 'shipped'
export type PaymentState = 'none' | 'early' | 'due' | 'paid'
export type BuyerAction = 'approve' | 'pay' | null

export interface Stage {
  id: StageId
  /** Короткое имя для шкалы. */
  label: string
  title: string
  now: string
  next: string
  action: BuyerAction
  payment: PaymentState
}

/** Порядок в массиве и есть порядок этапов. Оплата хранится отдельным полем. */
export const STAGES: Stage[] = [
  {
    id: 'received',
    label: 'Получена',
    title: 'Заявка получена',
    now: 'Все 10 позиций у нас. Менеджер проверяет список и скоро начнёт подбор.',
    next: 'Найдём товары у поставщиков и покажем цены.',
    action: null,
    payment: 'none',
  },
  {
    id: 'matching',
    label: 'Подбор',
    title: 'Подбираем товары',
    now: 'Подобрали 9 позиций из 10. Ищем поставщика для тройника DN160/110.',
    next: 'Закончим подбор и попросим вас проверить предложение.',
    action: null,
    payment: 'early',
  },
  {
    id: 'approval',
    label: 'Согласование',
    title: 'Проверьте предложение',
    now: 'Подобрали 9 позиций. Тройник DN160/110 у поставщиков не нашли, нужно ваше решение.',
    next: 'После подтверждения можно оплатить счёт.',
    action: 'approve',
    payment: 'early',
  },
  {
    id: 'payment',
    label: 'Оплата',
    title: 'Счёт ждёт оплаты',
    now: 'Вы подтвердили заказ на 9 позиций. Цены и состав больше не меняются.',
    next: 'Когда деньги поступят, начнём собирать заказ.',
    action: 'pay',
    payment: 'due',
  },
  {
    id: 'packing',
    label: 'Сборка',
    title: 'Собираем заказ',
    now: 'Оплата получена. Поставщики готовят товары к отгрузке.',
    next: 'Отгрузим товары. Срок указан у каждой позиции.',
    action: null,
    payment: 'paid',
  },
  {
    id: 'shipped',
    label: 'Отгрузка',
    title: 'Заказ отгружен',
    now: 'Все 9 оплаченных позиций переданы в доставку.',
    next: 'Проверьте количество и целостность товаров при получении.',
    action: null,
    payment: 'paid',
  },
]

export const DEFAULT_STAGE: StageId = 'matching'

export function getStage(id: StageId): Stage {
  return STAGES.find((stage) => stage.id === id)!
}

export function parseStage(value: string | null): StageId {
  return STAGES.find((stage) => stage.id === value)?.id ?? DEFAULT_STAGE
}

export type Decision = 'approve' | 'continue-search'

/** Решение покупателя. null значит, что на этом этапе оно невозможно. */
export function decide(current: StageId, decision: Decision): StageId | null {
  if (current !== 'approval') return null
  return decision === 'approve' ? 'payment' : 'matching'
}

/** Как выглядят позиции на этапе. Исходные данные соответствуют этапу «Подбор». */
export function itemsAtStage(items: OrderItem[], stage: StageId): OrderItem[] {
  if (stage === 'received') {
    return items.map((item) => ({ ...item, state: 'pending', offer: null }))
  }
  if (stage === 'matching') return items
  return items.map((item) => (item.offer ? item : { ...item, state: 'unavailable' }))
}
