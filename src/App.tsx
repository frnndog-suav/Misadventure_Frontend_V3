import type { ReactNode } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { useHealth } from './api/health'
import { ApiError } from './api/http'
import { SavesButton } from './features/home/SavesModal'
import { NewGame } from './features/party/NewGame'
import { Campaign } from './features/play/Campaign'
import { GameMode } from './features/play/GameMode'
import { PartySession } from './features/party/PartySession'
import { RulesPage } from './features/rules/RulesPage'
import { ScrollToTop } from './ui/ScrollToTop'
import { Settings } from './features/settings/Settings'
import './ui/game-background.css'
import './features/home/home.css'

/** Área de status da ponte com o servidor (REQ-01). */
function HealthStatus() {
  const health = useHealth()

  let statusText: string
  if (health.isPending) {
    statusText = 'Conectando ao servidor…'
  } else if (health.isSuccess) {
    statusText = `Servidor conectado · contrato v${health.data.contractVersion}`
  } else if (health.error instanceof ApiError) {
    statusText = health.error.message
  } else {
    statusText = 'Servidor indisponível. Tente novamente.'
  }

  return <p role="status">{statusText}</p>
}

function Home({ devNav }: { devNav?: ReactNode }) {
  return (
    <main className="campaign home game-background">
      <h1>Misadventures</h1>
      <nav aria-label="Campanha" className="home__menu">
        <Link className="campaign-primary" to="/jogar">
          Jogar
        </Link>
        <SavesButton label="Carregar jogo" />
        <Link to="/configuracoes">Configurações</Link>
        <Link to="/regras">Regras</Link>
        {devNav}
      </nav>
      <HealthStatus />
    </main>
  )
}

/**
 * `devRoutes` e `devNav` (atalho na tela inicial): só de dev (laboratório),
 * entregues por `src/main.tsx` atrás de `import.meta.env.DEV` — o App não
 * importa `src/lab/` (D-07, D-08).
 */
export default function App({
  devRoutes,
  devNav,
}: {
  devRoutes?: ReactNode
  devNav?: ReactNode
}) {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route index element={<Home devNav={devNav} />} />
        <Route path="jogar" element={<GameMode />} />
        <Route path="jogar/campanha" element={<Campaign />} />
        <Route path="novo" element={<NewGame />} />
        <Route path="configuracoes" element={<Settings />} />
        <Route path="regras" element={<RulesPage />} />
        <Route path="grupo/:partyId" element={<PartySession />} />
        {devRoutes}
      </Routes>
    </>
  )
}
