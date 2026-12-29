import type { ReactNode } from 'react'
import { Modal } from '../../ui/overlays/Modal'
import { ResourceIcon } from '../../ui/ResourceIcon'
import './ZoneScreen.css'

/**
 * Tela cheia de uma ação da zona (REQ-359), por cima da partida. Voltar não
 * envia nada: o ponto de ação só sai quando o backend aceita a confirmação.
 */
export function ZoneScreen({
  title,
  gold,
  busy,
  onBack,
  children,
}: {
  title: string
  gold: number
  /** Ação em andamento: não dá para voltar no meio. */
  busy: boolean
  onBack: () => void
  children: ReactNode
}) {
  const back = () => {
    if (!busy) onBack()
  }
  return (
    <Modal
      open
      bare
      title={title}
      onClose={back}
      initialFocus=".zone-screen__bar button"
    >
      <div className="zone-screen campaign">
        <header className="zone-screen__bar">
          {/* O título lido é o da seção; este é só o visual. */}
          <p className="zone-screen__title" aria-hidden="true">
            {title}
          </p>
          <p className="zone-screen__gold">
            <ResourceIcon resource="gold" inline /> {gold} de ouro
          </p>
          <button type="button" disabled={busy} onClick={back}>
            Voltar ao mapa
          </button>
        </header>
        <div className="zone-screen__content">{children}</div>
      </div>
    </Modal>
  )
}

/** Junto do botão de confirmar de cada tela (REQ-359). */
export function NothingSpentYet() {
  return <p className="zone-screen__note">Nada é gasto até você confirmar.</p>
}
