import { Link } from 'react-router-dom'

/**
 * Atalho da tela inicial para o laboratório, entregue só pelo ponto de
 * entrada de dev (D-07, D-08, D-24). O controle de admin entra na FEAT-25.
 */
export const labLink = (
  <Link className="campaign-secondary" to="/lab">
    Laboratório
  </Link>
)
