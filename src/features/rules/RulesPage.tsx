import { BackButton } from '../../ui/BackButton'
import { RulesText } from '../../ui/rules/RulesText'
import '../../ui/game-background.css'
import './rules-page.css'

/** Rota `/regras`: a Parte I do README com sumário e âncoras (REQ-226). */
export function RulesPage() {
  return (
    <main className="campaign rules-page game-background">
      <header className="campaign-panel rules-page__header">
        <h1>Regras</h1>
        <BackButton />
      </header>
      <div className="campaign-panel">
        <RulesText />
      </div>
    </main>
  )
}
