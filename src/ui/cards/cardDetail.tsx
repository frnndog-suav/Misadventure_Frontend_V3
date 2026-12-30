import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import type { Card } from '../../api/catalog'
import { Modal } from '../overlays/Modal'
import { CardStage, type DecidedOutcome } from './CardStage'

export function cardTitle(card: Card): string {
  return 'name' in card ? card.name : card.title
}

/**
 * Detalhe da carta na partida (REQ-129, REQ-138, REQ-306): botão direito, tecla
 * de menu de contexto ou Shift+F10 abrem só a carta, na maior escala que cabe
 * na janela; Esc, "Fechar" ou clique fora devolvem o foco ao elemento.
 * `ref` e `handlers` vão no elemento da carta e `modal` ao lado dele.
 */
export function useCardDetail<T extends HTMLElement>(
  card: Card | undefined,
  outcome?: DecidedOutcome,
) {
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
    card !== undefined ? (
      <Modal
        bare
        open={open}
        title={`Detalhe: ${cardTitle(card)}`}
        onClose={close}
      >
        <CardStage card={card} outcome={outcome} onClose={close} />
      </Modal>
    ) : null

  return { ref, handlers, modal, show: () => setOpen(true) }
}
