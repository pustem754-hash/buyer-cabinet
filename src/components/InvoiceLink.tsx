import type { OrderView } from '../domain/view'

interface Props {
  invoice: NonNullable<OrderView['invoice']>
  primary?: boolean
}

export function InvoiceLink({ invoice, primary = false }: Props) {
  return (
    <a
      className={primary ? 'button primary' : 'button'}
      href={invoice.url}
      download={`schet-${invoice.number}.pdf`}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 3v9m0 0 4-4m-4 4L6 8M4 16h12" />
      </svg>
      Скачать счёт, PDF
    </a>
  )
}
