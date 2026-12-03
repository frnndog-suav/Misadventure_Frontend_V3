import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Outlet } from 'react-router-dom'
import { ApiError } from '../api/http'
import type {} from '../api/labMutationMeta'
import './LabToasts.css'

const toastDuration = 6000

interface Toast {
  id: number
  variant: 'success' | 'error' | 'warning'
  message: string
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
      <span role={toast.variant === 'error' ? 'alert' : 'status'}>
        {toast.message}
      </span>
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

export function LabLayout() {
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
          }
        } else if (action.type === 'error') {
          toast = {
            id,
            variant: 'error',
            message:
              action.error instanceof ApiError
                ? action.error.message
                : 'Servidor indisponível. Tente novamente.',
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
      <Outlet />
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
