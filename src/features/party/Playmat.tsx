import type { RefObject } from 'react'
import type { PlayerState } from '../../api/parties'
import './Playmat.css'

function Pile({
  label,
  name,
  count,
  pileRef,
  onOpen,
}: {
  label: string
  name: 'deck' | 'discard'
  count: number
  pileRef?: RefObject<HTMLSpanElement | null>
  /** Abre as cartas da pilha (T-394). */
  onOpen?: (() => void) | undefined
}) {
  const accessibleName = `${label}: ${count} cartas`
  const pile = (
    <span
      ref={pileRef}
      className="playmat__pile"
      {...(!onOpen && { role: 'img', 'aria-label': accessibleName })}
      // Só o volume da pilha; o número é o recebido.
      data-depth={Math.min(3, Math.ceil(count / 15))}
    >
      <span className="playmat__count">{count}</span>
    </span>
  )
  return (
    <div className="playmat__area" data-pile={name}>
      {onOpen ? (
        <button
          type="button"
          className="playmat__open"
          aria-label={accessibleName}
          aria-haspopup="dialog"
          onClick={onOpen}
        >
          {pile}
        </button>
      ) : (
        pile
      )}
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
  onOpenDiscard,
}: {
  player: PlayerState
  deck?: RefObject<HTMLSpanElement | null>
  discard?: RefObject<HTMLSpanElement | null>
  onOpenDiscard?: (() => void) | undefined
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
        onOpen={onOpenDiscard}
      />
    </div>
  )
}
