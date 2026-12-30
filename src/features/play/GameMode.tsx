import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CampaignOrder } from './CampaignOrder'
import { GameHeader } from './GameHeader'
import '../../ui/game-background.css'
import './play.css'

/** A explicação e a ordem entram com um fade curto (REQ-227, D-85). */
function FadeIn({
  id,
  className,
  children,
}: {
  id?: string
  className: string
  children: ReactNode
}) {
  const reduced = useReducedMotion()
  const style = useSpring({
    from: { opacity: 0 },
    to: { opacity: 1 },
    immediate: reduced ?? false,
    config: { duration: 160 },
  })
  return (
    <animated.div id={id} className={className} style={style}>
      {children}
    </animated.div>
  )
}

/** Rota `/jogar`: escolha do modo de jogo (REQ-314 e REQ-315). */
export function GameMode() {
  const navigate = useNavigate()
  // Só a Campanha existe; os demais modos têm a mesma explicação.
  const [soon, setSoon] = useState(false)
  const showCampaign = () => setSoon(false)
  const showSoon = () => setSoon(true)

  return (
    <main className="campaign play play--mode game-background">
      <GameHeader />
      <h1>Modo de jogo</h1>
      <div className="play__body">
        <ul className="play__modes" aria-label="Modos de jogo">
          <li>
            <button
              type="button"
              aria-describedby="mode-explanation"
              onMouseEnter={showCampaign}
              onFocus={showCampaign}
              onClick={() => navigate('/jogar/campanha')}
            >
              Campanha
            </button>
          </li>
          {[1, 2, 3].map((slot) => (
            <li key={slot}>
              <button
                type="button"
                aria-disabled="true"
                aria-describedby="mode-explanation"
                onMouseEnter={showSoon}
                onFocus={showSoon}
              >
                Em breve
              </button>
            </li>
          ))}
        </ul>
        {soon ? (
          <FadeIn key="soon" id="mode-explanation" className="play__info">
            <p>Este modo ainda não está disponível.</p>
          </FadeIn>
        ) : (
          <FadeIn key="campaign" id="mode-explanation" className="play__info">
            <p>Jogue sozinho ou com ajudantes de IA.</p>
            <p>
              O grupo coopera para concluir cada dimensão, na ordem de
              lançamento, e leva tudo o que conquistou para a próxima.
            </p>
            <p>
              Uma dimensão concluída não pode ser jogada de novo pelo mesmo
              grupo.
            </p>
          </FadeIn>
        )}
      </div>
      {!soon && (
        <FadeIn className="play__band">
          <CampaignOrder />
        </FadeIn>
      )}
      <Link className="campaign-secondary play__back" to="/">
        Voltar
      </Link>
    </main>
  )
}
