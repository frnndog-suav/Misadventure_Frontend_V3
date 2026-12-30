import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { focusables, trapTab } from './focus'
import { CloseButton } from './CloseButton'
import './overlays.css'

export type ModalSize = 'narrow' | 'medium' | 'wide'

/**
 * Modal sobre a tela inteira (REQ-137): no `body`, `aria-modal`, foco preso,
 * "Fechar" e Esc fecham e devolvem o foco a quem abriu. Aberto de dentro de um
 * `<dialog>` modal, entra nele, para não ficar por baixo da camada do topo (REQ-233).
 * Com `bare`, sem caixa nem barra: o conteúdo ocupa a janela e traz o próprio
 * "Fechar"; o título fica só no nome acessível (REQ-306).
 * `size`: estreito (confirmações e menu), médio (formulários, o padrão) ou
 * largo (coleções de cartas e ficha), conforme o conteúdo (REQ-309).
 */
export function Modal({
  open,
  title,
  onClose,
  dismissible = true,
  backdropClassName,
  returnFocusRef,
  inert,
  initialFocus,
  bare = false,
  size = 'medium',
  children,
}: {
  open: boolean
  title: string
  onClose?: () => void
  /** `false`: exige uma escolha de dentro; sem "Fechar" nem Esc (REQ-356). */
  dismissible?: boolean
  backdropClassName?: string
  returnFocusRef?: RefObject<HTMLElement | null>
  inert?: boolean
  /** Seletor do que recebe o foco ao abrir; sem ele (ou sem achar), o primeiro foco possível. */
  initialFocus?: string
  bare?: boolean
  size?: ModalSize
  children: ReactNode
}) {
  if (!open) return null
  return (
    <ModalContent
      title={title}
      onClose={dismissible ? onClose : undefined}
      backdropClassName={backdropClassName}
      returnFocusRef={returnFocusRef}
      inert={inert}
      initialFocus={initialFocus}
      bare={bare}
      size={size}
    >
      {children}
    </ModalContent>
  )
}

/** O escurecimento some depois do modal (T-394), sem segurar cliques. */
function fadeBackdrop(container: Element) {
  const shade = document.createElement('div')
  shade.className = 'overlay-shade'
  shade.setAttribute('aria-hidden', 'true')
  container.append(shade)
  const animations = shade.getAnimations?.() ?? []
  // Sem animação (movimento reduzido), some na hora.
  void Promise.allSettled(animations.map(({ finished }) => finished)).then(() =>
    shade.remove(),
  )
}

function ModalContent({
  title,
  onClose,
  backdropClassName,
  returnFocusRef,
  inert,
  initialFocus,
  bare = false,
  size,
  children,
}: {
  title: string
  onClose: (() => void) | undefined
  backdropClassName?: string
  returnFocusRef?: RefObject<HTMLElement | null>
  inert?: boolean
  initialFocus?: string
  bare?: boolean
  size: ModalSize
  children: ReactNode
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [container, setContainer] = useState(
    () => document.activeElement?.closest('dialog[open]') ?? document.body,
  )
  // O `<dialog>` pode sair da tela no mesmo instante em que este modal abre.
  useLayoutEffect(() => {
    const root = ref.current
    if (root && !root.isConnected) setContainer(root.ownerDocument.body)
  }, [])

  useEffect(() => {
    const opener = returnFocusRef?.current ?? document.activeElement
    const root = ref.current
    const first = initialFocus
      ? root?.querySelector<HTMLElement>(initialFocus)
      : null
    if (root !== null) (first ?? focusables(root)[0] ?? root).focus()
    return () => {
      if (size === 'wide' && root && !root.isConnected) fadeBackdrop(container)
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [returnFocusRef, initialFocus, size, container])

  return createPortal(
    <div
      className={
        backdropClassName
          ? `overlay-backdrop ${backdropClassName}`
          : 'overlay-backdrop'
      }
    >
      <div
        ref={ref}
        inert={inert}
        aria-hidden={inert || undefined}
        className={`overlay-modal overlay-modal--${bare ? 'bare' : size}`}
        role="dialog"
        aria-modal="true"
        aria-label={bare ? title : undefined}
        aria-labelledby={bare ? undefined : titleId}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onClose?.()
          } else if (event.key === 'Tab' && ref.current !== null) {
            // Aberto de dentro de outro modal, o Tab não volta para o de baixo.
            event.stopPropagation()
            trapTab(ref.current, event)
          }
        }}
      >
        {bare ? (
          children
        ) : (
          <>
            <div className="overlay-modal__header">
              <h2 id={titleId}>{title}</h2>
              {onClose && <CloseButton onClose={onClose} />}
            </div>
            <div className="overlay-modal__body">{children}</div>
          </>
        )}
      </div>
    </div>,
    container,
  )
}
