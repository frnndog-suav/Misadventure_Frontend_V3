import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { toastDuration, type ToastLevel } from './toastDuration'
import './toast.css'

export type ToastItem = {
  /** Identifica o aviso: mudar a chave mostra de novo; repetir, não. */
  key: string
  level: ToastLevel
  text: ReactNode
  /** Imagem do autor, decorativa: o texto já diz tudo. */
  icon?: string
  detail?: ReactNode
  /** Marca o desfecho de uma negociação (REQ-134). */
  tradeOutcome?: string
  /** Não some sozinho nem pode ser fechado (ação em andamento ou a retomar). */
  sticky?: boolean
}

/** Some depois do tempo do nível, que para com o ponteiro ou o foco no aviso. */
function useCountdown(duration: number | null, onEnd: () => void) {
  const [paused, setPaused] = useState(false)
  const remaining = useRef(duration)
  useEffect(() => {
    if (duration === null || paused) return
    const startedAt = performance.now()
    const timer = window.setTimeout(onEnd, remaining.current ?? duration)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(
        0,
        (remaining.current ?? duration) - (performance.now() - startedAt),
      )
    }
  }, [duration, onEnd, paused])
  return {
    onPointerEnter: () => setPaused(true),
    onPointerLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
  }
}

function Toast({
  item,
  role,
  onExpire,
}: {
  item: ToastItem
  role?: 'status'
  onExpire: (key: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  const leave = useCallback(() => setLeaving(true), [])
  const pause = useCountdown(
    // Com detalhes há mais para ler.
    item.sticky ? null : toastDuration[item.detail ? 'attention' : item.level],
    leave,
  )
  useEffect(() => {
    if (!leaving) return
    let active = true
    const animations = ref.current?.getAnimations?.() ?? []
    void Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      if (active) onExpire(item.key)
    })
    return () => {
      active = false
    }
  }, [leaving, item.key, onExpire])
  return (
    <div
      ref={ref}
      className="toast"
      data-level={item.level}
      data-leaving={leaving || undefined}
      {...pause}
    >
      <span className="toast__icon" aria-hidden="true">
        {item.icon && <img src={item.icon} alt="" />}
      </span>
      <div className="toast__body">
        <p
          role={role}
          aria-live="polite"
          className="toast__text"
          data-trade-outcome={item.tradeOutcome}
        >
          {item.text}
        </p>
        {item.detail}
      </div>
      {!item.sticky && (
        <button
          type="button"
          className="toast__close"
          aria-label="Fechar aviso"
          onClick={leave}
        />
      )}
    </div>
  )
}

/**
 * Avisos no topo da tela (REQ-348). O primeiro (`main`) é a área de status e
 * existe sempre, mesmo vazio, para o leitor de tela anunciar o que chega.
 * Quem chama decide os avisos atuais; aqui só se guarda quais já sumiram.
 */
export function ToastStack({
  main,
  others = [],
}: {
  main: ToastItem | null
  others?: readonly ToastItem[]
}) {
  const [expired, setExpired] = useState<readonly string[]>([])
  const expire = useCallback(
    (key: string) => setExpired((keys) => [...keys.slice(-9), key]),
    [],
  )
  const shown = main && !expired.includes(main.key) ? main : null
  return (
    <div className="toast-stack">
      {shown ? (
        <Toast key={shown.key} item={shown} role="status" onExpire={expire} />
      ) : (
        <p role="status" />
      )}
      {others
        .filter(({ key }) => !expired.includes(key))
        .slice(-2)
        .map((item) => (
          <Toast key={item.key} item={item} onExpire={expire} />
        ))}
    </div>
  )
}
