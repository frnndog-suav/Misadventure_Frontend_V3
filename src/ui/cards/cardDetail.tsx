import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import type { Card } from '../../api/catalog'
import { Modal } from '../overlays/Modal'
import { CardInfoPopover } from './CardInfoPopover'
import { FullCard } from './FullCard'

export function cardTitle(card: Card): string {
  return 'name' in card ? card.name : card.title
}

/**
 * Detalhe da carta (REQ-129, REQ-138): botão direito, tecla de menu de contexto ou
 * Shift+F10 abrem o modal de tela inteira (REQ-137); Esc ou "Fechar" devolvem o foco ao elemento.
 * `ref` e `handlers` vão no elemento da carta e `modal` ao lado dele.
 */
export function useCardDetail<T extends HTMLElement>(
  card: Card | undefined,
  framed = false,
) {
  const [open, setOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const infoAnchor = useRef<HTMLButtonElement>(null)
  const ref = useRef<T>(null)

  function close() {
    setOpen(false)
    setInfoOpen(false)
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
      <Modal open={open} title={`Detalhe: ${cardTitle(card)}`} onClose={close}>
        {framed && (
          <>
            <button
              ref={infoAnchor}
              type="button"
              onClick={() => setInfoOpen(true)}
            >
              Ver informações da carta
            </button>
            <CardInfoPopover
              card={infoOpen ? card : null}
              anchor={infoAnchor}
              onClose={() => setInfoOpen(false)}
            />
          </>
        )}
        <div className="detail-card-zoom">
          <FullCard card={card} expanded framed={framed} />
        </div>
      </Modal>
    ) : null

  return {
    ref,
    handlers,
    modal,
    openInfo: () => {
      setInfoOpen(true)
    },
    info: (
      <CardInfoPopover
        card={!open && infoOpen ? (card ?? null) : null}
        anchor={ref}
        onClose={() => setInfoOpen(false)}
      />
    ),
  }
}
