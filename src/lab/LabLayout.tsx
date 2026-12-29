import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { ApiError } from '../api/http'
import type {} from '../api/labMutationMeta'
import { Modal } from '../ui/overlays/Modal'
import { fieldIssueLines } from './editor/fieldPaths'
import {
  LabToastContainerContext,
  LabToastContext,
  type LabToastNotice,
} from './useLabToast'
import './LabToasts.css'
import './LabHub.css'

const toastDuration = 6000

const editorQueryErrors: Record<string, string> = {
  collections: 'Não foi possível consultar as coleções.',
  collection: 'Não foi possível consultar a coleção.',
  cards: 'Não foi possível consultar as cartas.',
  card: 'Não foi possível consultar a carta.',
  classes: 'Não foi possível consultar as classes.',
  class: 'Não foi possível consultar a classe.',
  assets: 'Não foi possível consultar as imagens.',
  avatars: 'Não foi possível consultar os avatares.',
}

interface Toast extends LabToastNotice {
  id: number
  expiresAt: number
}

function LabToast({
  toast,
  dismiss,
}: {
  toast: Toast
  dismiss: (id: number) => void
}) {
  const [elapsed] = useState(() =>
    Math.max(0, toastDuration - (toast.expiresAt - Date.now())),
  )
  useEffect(() => {
    const timer = window.setTimeout(
      () => dismiss(toast.id),
      Math.max(0, toast.expiresAt - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [dismiss, toast.expiresAt, toast.id])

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
      <div
        className="lab-toast__time"
        aria-hidden="true"
        style={{ animationDelay: `-${elapsed}ms` }}
      />
    </li>
  )
}

function distinctDetail(title: string, value: unknown): string | undefined {
  const issues = fieldIssueLines(value)
  let text = value
  if (typeof value === 'object' && value !== null && 'message' in value) {
    text = value.message
  }
  const detail = typeof text === 'string' ? text.trim() : ''
  const parts = detail && detail !== title.trim() ? [detail, ...issues] : issues
  return parts.length > 0 ? parts.join(' ') : undefined
}

export function LabLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const closeMenu = () => setMenuOpen(false)
  const queryClient = useQueryClient()
  const cache = queryClient.getMutationCache()
  const [toasts, setToasts] = useState<Toast[]>([])
  const [toastContainer, setToastContainer] = useState<HTMLElement | null>(null)
  const nextToastId = useRef(0)
  const notify = useCallback((notice: LabToastNotice) => {
    const toast = {
      ...notice,
      id: nextToastId.current++,
      expiresAt: Date.now() + toastDuration,
    }
    setToasts((active) => [...active, toast])
  }, [])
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

        let toast: LabToastNotice
        if (action.type === 'success') {
          const warning = notification.warning?.(action.data)
          const message = warning ?? notification.success
          if (!message) return
          toast = {
            variant: warning ? 'warning' : 'success',
            message,
            detail: warning
              ? distinctDetail(
                  warning,
                  notification.warningDetail?.(action.data),
                )
              : undefined,
          }
        } else if (action.type === 'error') {
          toast = {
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
        notify(toast)
      }),
    [cache, notify],
  )

  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return
        const [area, resource] = event.query.queryKey
        let message: string | undefined
        if (area === 'editor' && typeof resource === 'string') {
          message = editorQueryErrors[resource]
        } else if (area === 'health') {
          message = 'Não foi possível consultar o estado do servidor.'
        } else if (area === 'lab' && resource === 'config') {
          message = 'Não foi possível consultar as configurações.'
        }
        if (!message) return

        const error = event.action.error
        notify({
          variant: 'error',
          message,
          detail:
            error instanceof ApiError
              ? [
                  distinctDetail(message, error.message),
                  distinctDetail(error.message, error.details),
                ]
                  .filter(Boolean)
                  .join(' ') || undefined
              : undefined,
        })
      }),
    [queryClient, notify],
  )

  return (
    <LabToastContext.Provider value={notify}>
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
          <Link to="/">Voltar ao início</Link>
        </div>
        <LabToastContainerContext.Provider value={setToastContainer}>
          <Outlet />
        </LabToastContainerContext.Provider>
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
          <NavLink to="/lab/componentes" onClick={closeMenu}>
            Componentes
          </NavLink>
          <h3>Ferramentas de teste</h3>
          <NavLink to="/lab/ferramentas/doacao" onClick={closeMenu}>
            Doação
          </NavLink>
        </nav>
      </Modal>
      {toasts.length > 0 &&
        createPortal(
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
          </section>,
          toastContainer ?? document.body,
        )}
    </LabToastContext.Provider>
  )
}
