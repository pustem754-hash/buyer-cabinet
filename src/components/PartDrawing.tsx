/** Схематичный рисунок детали: помогает узнать товар, не вчитываясь в маркировку. */
interface Shape {
  match: RegExp
  body: string
  sockets: string
}

// Порядок важен: «Отвод … 87°» проверяется раньше остальных отводов.
const SHAPES: Shape[] = [
  { match: /^труба/i, body: 'M8 50 L54 14', sockets: 'M44 22 L54 14' },
  { match: /^отвод.*87/i, body: 'M8 20 H42 V56', sockets: 'M8 20 H18 M42 46 V56' },
  { match: /^отвод/i, body: 'M6 20 H30 L52 44', sockets: 'M6 20 H16 M45 36 L52 44' },
  { match: /^тройник/i, body: 'M6 44 H58 M26 44 L46 14', sockets: 'M6 44 H14 M50 44 H58 M41 21 L46 14' },
  { match: /^муфта/i, body: 'M14 32 H50', sockets: 'M18 32 H29 M35 32 H46' },
  { match: /^заглушка/i, body: 'M22 32 H42', sockets: 'M36 32 H44' },
  { match: /^клапан/i, body: 'M6 34 H58', sockets: 'M6 34 H14 M20 34 H44 M50 34 H58' },
]

export function PartDrawing({ name, found }: { name: string; found: boolean }) {
  const shape = SHAPES.find(({ match }) => match.test(name)) ?? SHAPES[0]
  return (
    <svg className="part" data-found={found} viewBox="0 0 64 64" aria-hidden="true">
      <path className="part-edge" d={shape.body} />
      <path className="part-fill" d={shape.body} />
      <path className="part-shine" d={shape.body} />
      <path className="part-edge socket" d={shape.sockets} />
      <path className="part-fill socket" d={shape.sockets} />
    </svg>
  )
}
