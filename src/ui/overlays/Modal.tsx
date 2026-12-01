import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { focusables, trapTab } from './focus'
import './overlays.css'

/**
 * Modal sobre a tela inteira (REQ-137): no `body`, `aria-modal`, foco preso,
 * "Fechar" e Esc fecham e devolvem o foco a quem abriu.
 */
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  if (!open) return null
  return (
    <ModalContent title={title} onClose={onClose}>
      {children}
    </ModalContent>
  )
}

function ModalContent({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement
    const root = ref.current
    if (root !== null) (focusables(root)[0] ?? root).focus()
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  return createPortal(
    <div className="overlay-backdrop">
      <div
        ref={ref}
        className="overlay-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onClose()
          } else if (ref.current !== null) trapTab(ref.current, event)
        }}
      >
        <div className="overlay-modal__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={onClose}>
            Fechar
          </button>
        </div>
        <div className="overlay-modal__body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
