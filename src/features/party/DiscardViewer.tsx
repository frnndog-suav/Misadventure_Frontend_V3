import { useLayoutEffect, useRef, useState } from 'react'
import type { Card } from '../../api/catalog'
import type { PlayerState } from '../../api/parties'
import { DetailCard } from '../../ui/cards/DetailCard'
import { Modal } from '../../ui/overlays/Modal'
import { nameOf } from './cardNames'
import './DiscardViewer.css'

/**
 * Descarte do jogador em carrossel (T-394): da carta mais antiga, à esquerda,
 * à última que entrou, que abre no centro.
 */
export function DiscardViewer({
  pile,
  cards,
  onClose,
}: {
  pile: NonNullable<PlayerState['attributeDiscardPile']>
  cards: ReadonlyMap<string, Card>
  onClose: () => void
}) {
  const last = pile.length - 1
  const list = useRef<HTMLUListElement>(null)
  const [center, setCenter] = useState(last)
  const shown = Math.min(center, last)

  function goTo(index: number, behavior: ScrollBehavior = 'smooth') {
    const item = list.current?.children[index]
    const self = list.current
    if (!self || !(item instanceof HTMLElement)) return
    self.scrollTo?.({
      left: item.offsetLeft + item.offsetWidth / 2 - self.clientWidth / 2,
      behavior,
    })
  }

  useLayoutEffect(() => goTo(last, 'instant'), [last])

  /** A carta mais perto do meio é a central. */
  function onScroll() {
    const self = list.current
    if (!self) return
    const middle = self.scrollLeft + self.clientWidth / 2
    const distances = Array.from(self.children, (item) =>
      item instanceof HTMLElement
        ? Math.abs(item.offsetLeft + item.offsetWidth / 2 - middle)
        : Infinity,
    )
    setCenter(distances.indexOf(Math.min(...distances)))
  }

  function step(delta: -1 | 1) {
    const next = Math.max(0, Math.min(last, shown + delta))
    setCenter(next)
    goTo(next)
  }

  return (
    <Modal
      open
      title={`Descarte (${pile.length})`}
      onClose={onClose}
      size="wide"
      initialFocus=".discard-viewer__list"
    >
      {pile.length === 0 ? (
        <p>A pilha de descarte está vazia.</p>
      ) : (
        <div className="discard-viewer">
          <ul
            ref={list}
            className="discard-viewer__list"
            aria-label="Cartas do descarte, da mais antiga à mais recente"
            tabIndex={0}
            onScroll={onScroll}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
                return
              event.preventDefault()
              step(event.key === 'ArrowLeft' ? -1 : 1)
            }}
          >
            {pile.map(({ copyId, cardId }, index) => {
              const card = cards.get(cardId)
              return (
                <li
                  key={copyId}
                  aria-current={index === shown || undefined}
                  onClick={() => goTo(index)}
                >
                  {card ? (
                    <DetailCard card={card} framed />
                  ) : (
                    nameOf(cards, cardId)
                  )}
                </li>
              )
            })}
          </ul>
          <div className="discard-viewer__controls">
            <button
              type="button"
              aria-label="Carta anterior"
              disabled={shown === 0}
              onClick={() => step(-1)}
            >
              ‹
            </button>
            <p aria-live="polite">
              {nameOf(cards, pile[shown].cardId)} · {shown + 1} de {pile.length}
            </p>
            <button
              type="button"
              aria-label="Próxima carta"
              disabled={shown === last}
              onClick={() => step(1)}
            >
              ›
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
