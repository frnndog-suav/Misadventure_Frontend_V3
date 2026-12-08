import { useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/http'
import {
  useMapBackgrounds,
  usePlayerPreferences,
  useSetMapBackground,
  useUploadMapBackground,
} from '../../api/preferences'
import { RemoteImage } from '../../ui/RemoteImage'
import './Settings.css'

const unavailableText = 'Servidor indisponível. Tente novamente.'

/** Mensagem pronta do backend (§1.4) ou a genérica; nunca lança. */
function errorText(error: Error): string {
  return error instanceof ApiError ? error.message : unavailableText
}

/** Configurações do jogador (REQ-209): fundo do mapa. */
export function Settings() {
  const preferences = usePlayerPreferences()
  const backgrounds = useMapBackgrounds()
  const choose = useSetMapBackground()
  const upload = useUploadMapBackground()
  const fileInput = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const loadError = preferences.error ?? backgrounds.error
  const chosenId = preferences.data?.mapBackgroundId ?? null
  const actionError = upload.error ?? choose.error
  const busy = choose.isPending || upload.isPending

  function send(file: File | undefined): void {
    if (file === undefined) return
    upload.mutate(file, {
      onSuccess: (background) => choose.mutate(background.id),
    })
  }

  return (
    <main className="campaign settings">
      <header className="campaign-panel settings__header">
        <h1>Configurações</h1>
        {location.key === 'default' ? (
          <Link to="/">Voltar ao início</Link>
        ) : (
          <button type="button" onClick={() => navigate(-1)}>
            Voltar
          </button>
        )}
      </header>
      <section className="campaign-panel" aria-labelledby="map-background">
        <h2 id="map-background">Fundo do mapa</h2>
        {loadError !== null ? (
          <p role="status">{errorText(loadError)}</p>
        ) : preferences.data === undefined || backgrounds.data === undefined ? (
          <p role="status">Carregando…</p>
        ) : (
          <div
            role="radiogroup"
            aria-label="Fundo do mapa"
            className="settings__options"
          >
            <label>
              <input
                type="radio"
                name="map-background"
                checked={chosenId === null}
                disabled={busy}
                onChange={() => choose.mutate(null)}
              />
              Padrão (capa da coleção mais recente)
            </label>
            {backgrounds.data.map((background) => (
              <label key={background.id}>
                <input
                  type="radio"
                  name="map-background"
                  checked={chosenId === background.id}
                  disabled={busy}
                  onChange={() => choose.mutate(background.id)}
                />
                <RemoteImage src={background.imageUrl} fallback={null} />
                {background.name}
              </label>
            ))}
          </div>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInput.current?.click()}
        >
          Enviar imagem
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Arquivo do fundo do mapa"
          className="settings__file"
          tabIndex={-1}
          onChange={(event) => {
            send(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <p>PNG, JPEG ou WebP, até 2 MB.</p>
        {actionError !== null && <p role="alert">{errorText(actionError)}</p>}
      </section>
    </main>
  )
}
