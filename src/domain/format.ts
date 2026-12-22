const whole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const exact = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Деньги храним в копейках целым числом, в рубли переводим только для показа. */
export function formatMoney(kopecks: number): string {
  const formatter = kopecks % 100 === 0 ? whole : exact
  return `${formatter.format(kopecks / 100)}\u00a0₽`
}

/** «3 м» и «3000 мм» не должны разрываться переносом строки. */
export function keepUnits(name: string): string {
  return name.replace(/(\d) (мм|м)(?![а-яё])/gi, '$1\u00a0$2')
}

export function plural(count: number, one: string, few: string, many: string): string {
  const tens = count % 100
  const units = count % 10
  if (tens >= 11 && tens <= 14) return many
  if (units === 1) return one
  if (units >= 2 && units <= 4) return few
  return many
}

export function positions(count: number): string {
  return `${count}\u00a0${plural(count, 'позиция', 'позиции', 'позиций')}`
}
