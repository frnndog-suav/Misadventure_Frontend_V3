import type { RefObject } from 'react'
import type { PlayerState } from '../../api/parties'
import './Playmat.css'

function Pile({
  label,
  name,
  count,
  pileRef,
}: {
  label: string
  name: 'deck' | 'discard'
  count: number
  pileRef?: RefObject<HTMLSpanElement | null>
}) {
  return (
    <div className="playmat__area" data-pile={name}>
      <span
        ref={pileRef}
        className="playmat__pile"
        role="img"
        aria-label={`${label}: ${count} cartas`}
        // Só o volume da pilha; o número é o recebido.
        data-depth={Math.min(3, Math.ceil(count / 15))}
      >
        <span className="playmat__count">{count}</span>
      </span>
      <span className="playmat__label" aria-hidden="true">
        {label}
      </span>
    </div>
  )
}

/** Tapete à esquerda da mão com o deck e o descarte (REQ-128, REQ-349). */
export function Playmat({
  player,
  deck,
  discard,
}: {
  player: PlayerState
  deck?: RefObject<HTMLSpanElement | null>
  discard?: RefObject<HTMLSpanElement | null>
}) {
  return (
    <div className="playmat">
      <Pile
        label="Deck"
        name="deck"
        count={player.attributeDeckCount}
        pileRef={deck}
      />
      <Pile
        label="Descarte"
        name="discard"
        count={player.attributeDiscardPileCount}
        pileRef={discard}
      />
    </div>
  )
}
