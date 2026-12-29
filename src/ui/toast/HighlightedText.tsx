import { splitHighlights } from './splitHighlights'

/** Mensagem com os nomes e os números em destaque (REQ-348); o texto não muda. */
export function HighlightedText({
  text,
  names,
}: {
  text: string
  names: Iterable<string>
}) {
  return splitHighlights(text, names).map(({ text: part, strong }, i) =>
    strong ? (
      <strong key={i} className="toast__term">
        {part}
      </strong>
    ) : (
      part
    ),
  )
}
