import '../../ui/game-background.css'
import { Link } from 'react-router-dom'
import { SavesButton } from '../home/SavesModal'
import { GameHeader } from './GameHeader'
import './play.css'

/** Rota `/jogar/campanha`: novo jogo ou continuar (REQ-316 e REQ-317). */
export function Campaign() {
  return (
    <main className="campaign play game-background">
      <GameHeader />
      <div className="play__start">
        <h1>Campanha</h1>
        <Link className="campaign-primary" to="/novo">
          Novo jogo
        </Link>
        <SavesButton campaign label="Continuar jogo" />
      </div>
      <Link className="campaign-secondary play__back" to="/jogar">
        Voltar
      </Link>
    </main>
  )
}
