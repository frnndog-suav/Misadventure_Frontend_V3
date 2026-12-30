import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { toastDuration, type ToastLevel } from './toastDuration'
import type { ToastMemory } from './useToastMemory'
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
function useCountdown(
  key: string,
  duration: number | null,
  remaining: Map<string, number>,
  onEnd: () => void,
) {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (duration === null || paused) return
    const startedAt = performance.now()
    const left = remaining.get(key) ?? duration
    const timer = window.setTimeout(onEnd, left)
    return () => {
      window.clearTimeout(timer)
      remaining.set(key, Math.max(0, left - (performance.now() - startedAt)))
    }
  }, [key, duration, remaining, onEnd, paused])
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
  memory: { expire: onExpire, remaining },
}: {
  item: ToastItem
  role?: 'status'
  memory: ToastMemory
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  const leave = useCallback(() => {
    // Para a flutuação onde ela está: a saída começa dali, sem tranco.
    if (ref.current)
      ref.current.style.translate = getComputedStyle(ref.current).translate
    setLeaving(true)
  }, [])
  const pause = useCountdown(
    item.key,
    // Com detalhes há mais para ler.
    item.sticky ? null : toastDuration[item.detail ? 'attention' : item.level],
    remaining,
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
  memory,
}: {
  main: ToastItem | null
  others?: readonly ToastItem[]
  memory: ToastMemory
}) {
  const { expired } = memory
  const shown = main && !expired.has(main.key) ? main : null
  return (
    <div className="toast-stack">
      {shown ? (
        <Toast key={shown.key} item={shown} role="status" memory={memory} />
      ) : (
        <p role="status" />
      )}
      {others
        // O limite vem antes: um aviso cortado por ele não volta depois.
        .slice(-2)
        .filter(({ key }) => !expired.has(key))
        .map((item) => (
          <Toast key={item.key} item={item} memory={memory} />
        ))}
    </div>
  )
}
