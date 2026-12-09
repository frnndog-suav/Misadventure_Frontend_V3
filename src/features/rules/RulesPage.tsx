import { Link } from 'react-router-dom'
import { RulesText } from '../../ui/rules/RulesText'

/** Rota `/regras`: a Parte I do README com sumário e âncoras (REQ-226). */
export function RulesPage() {
  return (
    <main className="campaign">
      <header className="campaign-panel">
        <h1>Regras</h1>
        <Link to="/">Voltar</Link>
      </header>
      <RulesText />
    </main>
  )
}
