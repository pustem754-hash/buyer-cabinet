import type { Order } from '../domain/order'

export function PayerCard({ payer }: { payer: Order['payer'] }) {
  return (
    <section className="card" aria-labelledby="payer-title">
      <h2 id="payer-title">Плательщик</h2>
      <p className="payer-name">{payer.name}</p>
      <dl className="requisites">
        <div>
          <dt>ИНН</dt>
          <dd>{payer.inn}</dd>
        </div>
        <div>
          <dt>КПП</dt>
          <dd>{payer.kpp}</dd>
        </div>
        <div>
          <dt>Адрес</dt>
          <dd>{payer.address}</dd>
        </div>
        <div>
          <dt>Почта</dt>
          <dd>{payer.email}</dd>
        </div>
      </dl>
      <p className="note">Проверьте реквизиты до оплаты: на них оформлен счёт.</p>
    </section>
  )
}
