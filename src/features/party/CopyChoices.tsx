import type { Card } from '../../api/catalog'
import { attributeIcons } from '../../ui/attributeIcons'
import { nameOf } from './cardNames'
import './CopyChoices.css'

/** Cópias da mão a descartar, uma caixa por carta (REQ-361, REQ-362). */
export function CopyChoices({
  copies,
  cards,
  picked,
  full = false,
  onChange,
}: {
  /** `note`: texto menor sob o nome. */
  copies: readonly { copyId: string; cardId?: string; note?: string }[]
  cards: ReadonlyMap<string, Card>
  picked: ReadonlySet<string>
  /** A quantidade pedida já foi escolhida: só dá para desmarcar. */
  full?: boolean
  onChange: (picked: ReadonlySet<string>) => void
}) {
  return (
    <ul className="copy-choices">
      {copies.map(({ copyId, cardId, note }) => {
        const card = cardId === undefined ? undefined : cards.get(cardId)
        return (
          <li key={copyId}>
            <label className="copy-choices__card">
              <input
                type="checkbox"
                checked={picked.has(copyId)}
                disabled={full && !picked.has(copyId)}
                onChange={(event) => {
                  const next = new Set(picked)
                  if (event.target.checked) next.add(copyId)
                  else next.delete(copyId)
                  onChange(next)
                }}
              />
              <span className="copy-choices__icons">
                {card?.type === 'attribute' &&
                  card.attributes.map((attribute) => (
                    <img
                      key={attribute}
                      src={attributeIcons[attribute]}
                      alt=""
                    />
                  ))}
              </span>
              <span>
                {nameOf(cards, cardId ?? '', cardId)}
                {note !== undefined && (
                  <>
                    {' '}
                    <small>{note}</small>
                  </>
                )}
              </span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}
