import '../../ui/game-background.css'
import { Link } from 'react-router-dom'
import { SavedGames } from '../home/SavedGames'
import { GameHeader } from './GameHeader'
import './play.css'

/** Rota `/jogar/campanha`: novo jogo ou continuar (REQ-316 e REQ-317). */
export function Campaign() {
  return (
    <main className="campaign play play--campaign game-background">
      <GameHeader />
      <h1>Campanha</h1>
      <Link className="campaign-primary play__new" to="/novo">
        Novo jogo
      </Link>
      <SavedGames campaign />
      <Link className="campaign-secondary play__back" to="/jogar">
        Voltar
      </Link>
    </main>
  )
}
