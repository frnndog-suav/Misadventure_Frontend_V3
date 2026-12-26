import { Link } from 'react-router-dom'

/** Cabeçalho do jogo nas telas de `/jogar` (REQ-314 e REQ-316). */
export function GameHeader() {
  return (
    <header className="campaign-menu campaign-panel">
      <p className="play__brand">Misadventures</p>
      <nav aria-label="Jogo" className="campaign-controls">
        <Link to="/configuracoes">Configurações</Link>
        <Link to="/regras">Regras</Link>
      </nav>
    </header>
  )
}
