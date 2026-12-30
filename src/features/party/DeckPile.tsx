import { useState, type CSSProperties } from 'react'
import type { Attribute } from '../../api/catalog'
import { attributeIcons } from '../../ui/attributeIcons'
import { termCatalog } from '../../ui/terms'
import './DeckPile.css'

type Block = { attribute: Attribute; copies: number }

/** Só apresentação: a fatia do total atual, em inteiros. */
function share(copies: number, total: number): string {
  const percent = Math.round((copies / total) * 100)
  return percent === 0 ? '<1%' : `${percent}%`
}

/**
 * Pilha do deck em montagem (T-397): um bloco por atributo, na ordem da linha,
 * com a fatia de cada um, e o espaço que falta até o mínimo recebido.
 */
export function DeckPile({
  blocks,
  minimum,
}: {
  blocks: readonly Block[]
  minimum: number | undefined
}) {
  // A carta que entrou ou saiu, por qualquer caminho: clique, build ou padrão.
  const [seen, setSeen] = useState(blocks)
  const [changes, setChanges] = useState<{
    id: number
    deltas: Partial<Record<Attribute, number>>
  }>({ id: 0, deltas: {} })
  const copiesIn = (list: readonly Block[], attribute: Attribute) =>
    list.find((block) => block.attribute === attribute)?.copies ?? 0
  const deltas = blocks.flatMap(({ attribute, copies }) => {
    const delta = copies - copiesIn(seen, attribute)
    return delta === 0 ? [] : [[attribute, delta] as const]
  })
  if (deltas.length > 0 || blocks.length !== seen.length) {
    setSeen(blocks)
    // A primeira lista completa não é uma mudança do jogador.
    if (seen.length > 0)
      setChanges({ id: changes.id + 1, deltas: Object.fromEntries(deltas) })
  }

  const total = blocks.reduce((sum, { copies }) => sum + copies, 0)
  const missing = Math.max(0, (minimum ?? 0) - total)
  const filled = blocks.filter(({ copies }) => copies > 0)

  return (
    <div className="deck-pile">
      <ul className="visually-hidden" aria-label="Cartas por atributo no deck">
        {filled.map(({ attribute, copies }) => (
          <li key={attribute}>
            {termCatalog[attribute].name}: {copies}{' '}
            {copies === 1 ? 'carta' : 'cartas'}, {share(copies, total)}
          </li>
        ))}
      </ul>
      <div className="deck-pile__stack" aria-hidden="true">
        {missing > 0 && (
          <div className="deck-pile__missing" style={{ flexGrow: missing }}>
            {missing === 1 ? 'Falta 1' : `Faltam ${missing}`}
          </div>
        )}
        {blocks.map(({ attribute, copies }) => {
          const delta = changes.deltas[attribute] ?? 0
          if (copies === 0 && delta === 0) return null
          return (
            <div
              key={attribute}
              className="deck-pile__block"
              data-empty={copies === 0 || undefined}
              style={
                { flexGrow: copies, '--copies': copies || 1 } as CSSProperties
              }
            >
              <span className="deck-pile__cards" />
              {copies > 0 && (
                <span className="deck-pile__label">
                  <img src={attributeIcons[attribute]} alt="" />
                  {share(copies, total)}
                </span>
              )}
              {delta !== 0 && (
                <span
                  key={changes.id}
                  className="deck-pile__card"
                  data-direction={delta > 0 ? 'in' : 'out'}
                >
                  <img src={attributeIcons[attribute]} alt="" />
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
