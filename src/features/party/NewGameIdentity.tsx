import { useRef, useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { AvatarOption } from '../../api/catalog'
import { useUploadAvatar } from '../../api/newGame'
import { ApiError } from '../../api/http'
import { Modal } from '../../ui/overlays/Modal'
import { RemoteImage } from '../../ui/RemoteImage'
import type { Feedback } from './NewGame'

const uploadFailedText = 'Servidor indisponível. Tente novamente.'

/** Galeria de avatares num modal, com o envio de uma imagem (REQ-212, REQ-152). */
function AvatarGallery({
  avatars,
  avatarId,
  onChoose,
  onClose,
}: {
  avatars: AvatarOption[]
  avatarId: string | null
  onChoose: (id: string) => void
  onClose: () => void
}) {
  const upload = useUploadAvatar()
  const fileInput = useRef<HTMLInputElement>(null)

  function send(file: File | undefined): void {
    if (file === undefined) return
    upload.mutate(file, {
      onSuccess: (avatar) => {
        onChoose(avatar.id)
        onClose()
      },
    })
  }

  return (
    <Modal
      open
      title="Avatar"
      onClose={onClose}
      backdropClassName="new-game__avatar-backdrop"
    >
      {avatars.length > 0 && (
        <section className="new-game__avatar-section">
          <h3 id="avatar-gallery-label">Escolher um avatar</h3>
          <div
            role="radiogroup"
            className="new-game__avatars"
            aria-labelledby="avatar-gallery-label"
          >
            {avatars.map((a) => (
              <label key={a.id}>
                <input
                  type="radio"
                  name="avatar"
                  value={a.id}
                  checked={avatarId === a.id}
                  onChange={() => {
                    onChoose(a.id)
                    onClose()
                  }}
                />
                {/* Sem imagem (ou sem carregar), só o nome (REQ-155). */}
                <span className="new-game__portrait">
                  <RemoteImage src={a.imageUrl} fallback={null} />
                </span>
                {a.name}
              </label>
            ))}
          </div>
        </section>
      )}
      <section className="new-game__avatar-section new-game__upload">
        <h3>Enviar do computador</h3>
        <p>PNG, JPEG ou WebP</p>
        <button
          type="button"
          disabled={upload.isPending}
          onClick={() => fileInput.current?.click()}
        >
          Escolher arquivo
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Arquivo do avatar"
          className="new-game__visually-hidden"
          tabIndex={-1}
          onChange={(event) => {
            send(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        {upload.isError && (
          <p role="alert">
            {upload.error instanceof ApiError
              ? upload.error.message
              : uploadFailedText}
          </p>
        )}
      </section>
    </Modal>
  )
}

/** Etapa Identidade (REQ-212): nomes, avatar e ajudantes de IA (REQ-102). */
export function NewGameIdentity({
  name,
  onName,
  characterName,
  onCharacterName,
  avatars,
  avatarId,
  onAvatar,
  options,
  aiHelperCount,
  minHelpers,
  maxHelpers,
  countInRange,
  onHelpers,
  busy,
  feedback,
  messageOf,
}: {
  name: string
  onName: (value: string) => void
  characterName: string
  onCharacterName: (value: string) => void
  avatars: AvatarOption[]
  avatarId: string | null
  onAvatar: (id: string) => void
  options: UseQueryResult<{ minPlayers: number; maxPlayers: number }, Error>
  aiHelperCount: number
  minHelpers: number
  maxHelpers: number
  countInRange: boolean
  onHelpers: (count: number) => void
  busy: boolean
  feedback: Feedback
  messageOf: (error: Error) => string
}) {
  const [galleryOpen, setGalleryOpen] = useState(false)
  const chosen = avatars.find((a) => a.id === avatarId)
  const countError = feedback.aiHelperCount
  const helperChoices = options.data
    ? Array.from(
        { length: maxHelpers - minHelpers + 1 },
        (_, i) => minHelpers + i,
      )
    : []

  return (
    <div className="new-game__identity glass-panel">
      <button
        type="button"
        className="new-game__avatar"
        aria-label="Escolher avatar"
        aria-describedby={feedback.avatarId ? 'avatar-error' : undefined}
        onClick={() => setGalleryOpen(true)}
      >
        <RemoteImage
          src={chosen?.imageUrl ?? null}
          fallback={
            <span aria-hidden="true">
              {chosen === undefined ? '?' : chosen.name.slice(0, 1)}
            </span>
          }
        />
      </button>
      {galleryOpen && (
        <AvatarGallery
          avatars={avatars}
          avatarId={avatarId}
          onChoose={onAvatar}
          onClose={() => setGalleryOpen(false)}
        />
      )}
      {feedback.avatarId && <p id="avatar-error">{feedback.avatarId}</p>}

      <label htmlFor="party-name">Nome do grupo</label>
      <input
        id="party-name"
        type="text"
        value={name}
        onChange={(event) => onName(event.target.value)}
        aria-describedby={feedback.name ? 'party-name-error' : undefined}
      />
      {feedback.name && <p id="party-name-error">{feedback.name}</p>}

      <label htmlFor="character-name">Nome do personagem</label>
      <input
        id="character-name"
        type="text"
        value={characterName}
        onChange={(event) => onCharacterName(event.target.value)}
        aria-describedby={
          feedback.characterName ? 'character-name-error' : undefined
        }
      />
      {feedback.characterName && (
        <p id="character-name-error">{feedback.characterName}</p>
      )}

      <label htmlFor="ai-helper-count">Ajudantes de IA</label>
      <select
        id="ai-helper-count"
        value={options.data ? aiHelperCount : ''}
        disabled={!options.data || options.isFetching || busy}
        aria-invalid={countError ? true : undefined}
        aria-describedby={
          countError
            ? 'ai-helper-count-error'
            : options.data
              ? 'ai-helper-count-hint'
              : undefined
        }
        onChange={(event) => onHelpers(Number(event.target.value))}
      >
        {!options.data && <option value="">—</option>}
        {!countInRange && (
          <option value={aiHelperCount} disabled>
            {aiHelperCount}
          </option>
        )}
        {helperChoices.map((count) => (
          <option key={count} value={count}>
            {count}
          </option>
        ))}
      </select>
      {options.data && (
        <p id="ai-helper-count-hint">
          De {minHelpers} a {maxHelpers} ajudantes de IA.
        </p>
      )}
      {countError && (
        <p id="ai-helper-count-error" role="alert">
          {countError}
        </p>
      )}
      {options.isPending && <p>Carregando limites de criação…</p>}
      {options.isError && (
        <>
          <p role="alert">{messageOf(options.error)}</p>
          <button type="button" onClick={() => void options.refetch()}>
            Recarregar limites
          </button>
        </>
      )}
    </div>
  )
}
