import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Modal } from '../../ui/overlays/Modal'
import { messageFrom, savesState } from './homeReturn'
import { SavedGames } from './SavedGames'
import './saves.css'

/**
 * Botão que abre os saves num modal grande (REQ-14, REQ-316). Aberto ou não
 * vive na navegação: abre também com uma consulta na URL ou ao voltar da
 * partida, e "Voltar" do navegador desfaz.
 */
export function SavesButton({
  campaign = false,
  label,
}: {
  campaign?: boolean
  label: string
}) {
  const button = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const state: unknown = location.state
  const open =
    location.search !== '' ||
    messageFrom(state) !== '' ||
    (typeof state === 'object' && state !== null && 'saves' in state)

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        onClick={() => navigate(location.pathname, { state: savesState })}
      >
        {label}
      </button>
      <Modal
        open={open}
        title={campaign ? 'Continuar um jogo' : 'Seus jogos'}
        size="wide"
        backdropClassName="saves-modal"
        initialFocus="input"
        returnFocusRef={button}
        onClose={() => navigate(location.pathname, { replace: true })}
      >
        <SavedGames campaign={campaign} />
      </Modal>
    </>
  )
}
