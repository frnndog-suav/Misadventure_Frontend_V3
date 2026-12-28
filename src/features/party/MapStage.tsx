import { useRef, type PointerEvent, type ReactNode } from 'react'
import { useReducedMotion } from '@react-spring/web'
import { usePlayerPreferences } from '../../api/preferences'
import { RemoteImage } from '../../ui/RemoteImage'
import './MapStage.css'

/**
 * Palco do mapa (REQ-209, D-106): o fundo desfocado fica atrás e as peças
 * flutuam à frente, com paralaxe suave pelo cursor. A imagem vem pronta do
 * backend (`mapBackgroundUrl`); sem ela, ou se falhar, vale a padrão do CSS
 * (D-89). Sem paralaxe com movimento reduzido.
 */
export function MapStage({ children }: { children: ReactNode }) {
  const preferences = usePlayerPreferences()
  const reduced = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)

  /** Posição do cursor no palco, de -1 (início) a 1 (fim), sem re-renderizar. */
  function move(event: PointerEvent<HTMLDivElement>): void {
    const element = stage.current
    if (reduced !== false || element === null) return
    const box = element.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return
    const unit = (value: number): number =>
      Math.max(-1, Math.min(1, value * 2 - 1))
    element.style.setProperty(
      '--parallax-x',
      String(unit((event.clientX - box.left) / box.width)),
    )
    element.style.setProperty(
      '--parallax-y',
      String(unit((event.clientY - box.top) / box.height)),
    )
  }

  function leave(): void {
    stage.current?.style.setProperty('--parallax-x', '0')
    stage.current?.style.setProperty('--parallax-y', '0')
  }

  return (
    <div
      ref={stage}
      className="map-stage"
      data-map-stage=""
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div className="map-backdrop-frame">
        <div className="map-backdrop" data-map-backdrop="" aria-hidden="true">
          <RemoteImage
            src={preferences.data?.mapBackgroundUrl ?? null}
            fallback={null}
          />
        </div>
      </div>
      {children}
    </div>
  )
}
