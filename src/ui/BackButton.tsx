import { Link, useLocation, useNavigate } from 'react-router-dom'

/** Volta à tela de origem; aberta direto pela URL, volta ao início. */
export function BackButton({ homeLabel = 'Voltar' }: { homeLabel?: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  return location.key === 'default' ? (
    <Link className="campaign-secondary" to="/">
      {homeLabel}
    </Link>
  ) : (
    <button type="button" onClick={() => navigate(-1)}>
      Voltar
    </button>
  )
}
