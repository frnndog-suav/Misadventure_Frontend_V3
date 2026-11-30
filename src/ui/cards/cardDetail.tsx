import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import type { Card } from '../../api/catalog'
import { FullCard } from './FullCard'

export function cardTitle(card: Card): string {
  return 'name' in card ? card.name : card.title
}

/**
 * Detalhe da carta (REQ-129): botão direito, tecla de menu de contexto ou
 * Shift+F10 abrem o modal; Esc ou "Fechar" devolvem o foco ao elemento.
 * `ref` e `handlers` vão no elemento da carta e `modal` ao lado dele.
 */
export function useCardDetail<T extends HTMLElement>(card: Card | undefined) {
  const [open, setOpen] = useState(false)
  const ref = useRef<T>(null)

  function close() {
    setOpen(false)
    ref.current?.focus()
  }

  const handlers = {
    onContextMenu: (event: MouseEvent<T>) => {
      if (card === undefined) return
      event.preventDefault()
      setOpen(true)
    },
    onKeyDown: (event: KeyboardEvent<T>) => {
      if (
        card !== undefined &&
        event.target === event.currentTarget &&
        (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))
      ) {
        event.preventDefault()
        setOpen(true)
      }
    },
  }

  const modal: ReactNode =
    open && card !== undefined ? (
      <div
        className="detail-card-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhe: ${cardTitle(card)}`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
      >
        <div className="detail-card-modal__body">
          <FullCard card={card} />
          <button type="button" autoFocus onClick={close}>
            Fechar
          </button>
        </div>
      </div>
    ) : null

  return { ref, handlers, modal }
}
