import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ApiError } from '../api/http'
import type {} from '../api/labMutationMeta'
import { Modal } from '../ui/overlays/Modal'
import './LabToasts.css'
import './LabHub.css'

const toastDuration = 6000

interface Toast {
  id: number
  variant: 'success' | 'error' | 'warning'
  message: string
  detail?: string
}

function LabToast({
  toast,
  dismiss,
}: {
  toast: Toast
  dismiss: (id: number) => void
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), toastDuration)
    return () => window.clearTimeout(timer)
  }, [dismiss, toast.id])

  return (
    <li className="lab-toast" data-variant={toast.variant}>
      <div role={toast.variant === 'error' ? 'alert' : 'status'}>
        <strong>{toast.message}</strong>
        {toast.detail && <div>{toast.detail}</div>}
      </div>
      <button
        type="button"
        aria-label="Fechar notificação"
        onClick={() => dismiss(toast.id)}
      >
        ×
      </button>
      <div className="lab-toast__time" aria-hidden="true" />
    </li>
  )
}

function distinctDetail(title: string, value: unknown): string | undefined {
  if (typeof value === 'object' && value !== null && 'message' in value) {
    value = value.message
  }
  if (typeof value !== 'string') return undefined
  const detail = value.trim()
  return detail && detail !== title.trim() ? detail : undefined
}

export function LabLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const closeMenu = () => setMenuOpen(false)
  const cache = useQueryClient().getMutationCache()
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = useCallback((id: number) => {
    setToasts((active) => active.filter((toast) => toast.id !== id))
  }, [])

  useEffect(
    () =>
      cache.subscribe((event) => {
        if (event.type !== 'updated') return
        const { mutation, action } = event
        const notification = mutation.meta?.labToast
        if (!notification) return

        const id = mutation.mutationId
        let toast: Toast
        if (action.type === 'success') {
          const warning = notification.warning?.(action.data)
          toast = {
            id,
            variant: warning ? 'warning' : 'success',
            message: warning ?? notification.success,
            detail: warning
              ? distinctDetail(
                  warning,
                  notification.warningDetail?.(action.data),
                )
              : undefined,
          }
        } else if (action.type === 'error') {
          toast = {
            id,
            variant: 'error',
            message:
              action.error instanceof ApiError
                ? action.error.message
                : 'Servidor indisponível. Tente novamente.',
            detail:
              action.error instanceof ApiError
                ? distinctDetail(action.error.message, action.error.details)
                : undefined,
          }
        } else {
          return
        }
        setToasts((active) => [...active, toast])
      }),
    [cache],
  )

  return (
    <>
      <div className="lab-shell" inert={menuOpen}>
        <div className="lab-menu-bar">
          <button
            type="button"
            ref={menuTrigger}
            aria-haspopup="dialog"
            onClick={() => setMenuOpen(true)}
          >
            Menu do laboratório
          </button>
        </div>
        <Outlet />
      </div>
      <Modal
        open={menuOpen}
        title="Menu do laboratório"
        onClose={closeMenu}
        backdropClassName="lab-menu-backdrop"
        returnFocusRef={menuTrigger}
      >
        <nav aria-label="Laboratório" className="lab-menu">
          <NavLink end to="/lab" onClick={closeMenu}>
            Início
          </NavLink>
          <NavLink to="/lab/configuracoes" onClick={closeMenu}>
            Configurações
          </NavLink>
          <NavLink to="/lab/editor" onClick={closeMenu}>
            Editor de conteúdo
          </NavLink>
          <h3>Ferramentas de teste</h3>
          <NavLink to="/lab/ferramentas/doacao" onClick={closeMenu}>
            Doação
          </NavLink>
        </nav>
      </Modal>
      {toasts.length > 0 && (
        <section
          className="lab-toasts"
          aria-label="Notificações do laboratório"
          style={
            { '--lab-toast-duration': `${toastDuration}ms` } as CSSProperties
          }
        >
          <ul>
            {toasts.map((toast) => (
              <LabToast key={toast.id} toast={toast} dismiss={dismiss} />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
