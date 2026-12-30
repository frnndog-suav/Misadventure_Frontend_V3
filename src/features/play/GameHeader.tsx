import { Link } from 'react-router-dom'

/** Cabeçalho do jogo nas telas de `/jogar` (REQ-314 e REQ-316). */
export function GameHeader() {
  return (
    <header className="campaign-menu campaign-panel play__header">
      <p className="play__brand">Misadventures</p>
      <nav aria-label="Jogo" className="campaign-controls">
        <Link className="campaign-secondary" to="/configuracoes">
          Configurações
        </Link>
        <Link className="campaign-secondary" to="/regras">
          Regras
        </Link>
      </nav>
    </header>
  )
}
