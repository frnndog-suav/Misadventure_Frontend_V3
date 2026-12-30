import { useRef, type ReactNode } from 'react'
import { ApiError } from '../../api/http'
import {
  useMapBackgrounds,
  usePlayerPreferences,
  useSetMapBackground,
  useUploadMapBackground,
} from '../../api/preferences'
import mapDefault from '../../assets/backgrounds/map-default.jpg'
import { BackButton } from '../../ui/BackButton'
import { RemoteImage } from '../../ui/RemoteImage'
import './Settings.css'

const unavailableText = 'Servidor indisponível. Tente novamente.'
const standardName = 'Padrão (capa da coleção mais recente)'

/** Mensagem pronta do backend (§1.4) ou a genérica; nunca lança. */
function errorText(error: Error): string {
  return error instanceof ApiError ? error.message : unavailableText
}

/** Miniatura e prévia têm a mesma proporção, com ou sem imagem. */
function Picture({ src }: { src: string }) {
  return (
    <RemoteImage
      src={src}
      className="settings__image"
      fallback={<span className="settings__image">Imagem indisponível</span>}
    />
  )
}

/** Uma opção da galeria: a ativa tem a marca do rádio e o texto "Em uso". */
function Option({
  name,
  picture,
  checked,
  disabled,
  onChoose,
}: {
  name: string
  picture: ReactNode
  checked: boolean
  disabled: boolean
  onChoose: () => void
}) {
  return (
    <label>
      {picture}
      <input
        type="radio"
        name="map-background"
        checked={checked}
        disabled={disabled}
        onChange={onChoose}
      />
      <span>{name}</span>
      {checked && <strong className="settings__used">Em uso</strong>}
    </label>
  )
}

/** Configurações do jogador (REQ-209): fundo do mapa. */
export function Settings() {
  const preferences = usePlayerPreferences()
  const backgrounds = useMapBackgrounds()
  const choose = useSetMapBackground()
  const upload = useUploadMapBackground()
  const fileInput = useRef<HTMLInputElement>(null)

  const loadError = preferences.error ?? backgrounds.error
  const chosenId = preferences.data?.mapBackgroundId ?? null
  const busy = choose.isPending || upload.isPending

  function pick(id: string | null): void {
    upload.reset()
    choose.mutate(id)
  }

  function send(file: File | undefined): void {
    if (file === undefined) return
    choose.reset()
    upload.mutate(file, {
      onSuccess: (background) => choose.mutate(background.id),
    })
  }

  // Cada mensagem fica junto do controle que a causou (T-422).
  let chooseState = ''
  if (choose.isPending) chooseState = 'Aplicando o fundo…'
  else if (choose.isSuccess) chooseState = 'Fundo aplicado.'
  let uploadState = ''
  if (upload.isPending) uploadState = 'Enviando a imagem…'
  else if (upload.isSuccess) uploadState = 'Imagem adicionada à galeria.'

  const chosen = backgrounds.data?.find(({ id }) => id === chosenId)

  return (
    <main className="campaign settings">
      <header className="campaign-panel settings__header">
        <h1>Configurações</h1>
        <BackButton homeLabel="Voltar ao início" />
      </header>
      <section className="campaign-panel" aria-labelledby="map-background">
        <h2 id="map-background">Fundo do mapa</h2>
        {loadError !== null ? (
          <p role="status">{errorText(loadError)}</p>
        ) : preferences.data === undefined || backgrounds.data === undefined ? (
          <p role="status">Carregando…</p>
        ) : (
          <div className="settings__layout">
            <figure className="settings__preview">
              <Picture src={preferences.data.mapBackgroundUrl ?? mapDefault} />
              <figcaption>
                {`Fundo atual: ${chosenId === null ? standardName : (chosen?.name ?? 'imagem escolhida')}`}
              </figcaption>
            </figure>
            <div>
              <div
                role="radiogroup"
                aria-label="Fundo do mapa"
                className="settings__options"
              >
                <Option
                  name={standardName}
                  picture={
                    <span className="settings__image" aria-hidden="true">
                      Capa mais recente
                    </span>
                  }
                  checked={chosenId === null}
                  disabled={busy}
                  onChoose={() => pick(null)}
                />
                {backgrounds.data.map((background) => (
                  <Option
                    key={background.id}
                    name={background.name}
                    picture={<Picture src={background.imageUrl} />}
                    checked={chosenId === background.id}
                    disabled={busy}
                    onChoose={() => pick(background.id)}
                  />
                ))}
              </div>
              {backgrounds.data.length === 0 && (
                <p>Ainda não há outras imagens. Envie uma abaixo.</p>
              )}
              {choose.error !== null ? (
                <p role="alert" className="settings__state">
                  {errorText(choose.error)}
                </p>
              ) : (
                <p role="status" className="settings__state">
                  {chooseState}
                </p>
              )}
            </div>
          </div>
        )}
        <div className="settings__upload">
          <button
            type="button"
            disabled={busy}
            aria-describedby="map-background-file"
            onClick={() => fileInput.current?.click()}
          >
            Enviar imagem
          </button>
          <p id="map-background-file">PNG, JPEG ou WebP, até 2 MB.</p>
          {upload.error !== null ? (
            <p role="alert">{errorText(upload.error)}</p>
          ) : (
            uploadState !== '' && <p role="status">{uploadState}</p>
          )}
        </div>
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
      </section>
    </main>
  )
}
