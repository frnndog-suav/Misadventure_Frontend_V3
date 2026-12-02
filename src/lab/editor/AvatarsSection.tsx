import { useState, type FormEvent } from 'react'
import type { AvatarOption } from '../../api/catalog'
import {
  ContentInvalidError,
  useCreateAvatar,
  useDeleteAvatar,
  useEditorAssets,
  useEditorAvatars,
  useSaveAvatar,
  type AvatarInput,
} from '../../api/editor'
import { ApiError } from '../../api/http'
import { SelectField, TextField } from './CardForm'
import { ConfirmDialog } from './ConfirmDialog'
import { useFieldErrors, type FieldErrors } from './formHelpers'

const unavailable = 'Servidor indisponível. Tente novamente.'

function errorText(error: Error): string {
  return error instanceof ApiError ? error.message : unavailable
}

/** Avatar novo (`saved: null`) ou existente, como o formulário o abriu. */
interface Opened {
  saved: AvatarOption | null
}

function AvatarForm({
  opened,
  onSaved,
  onDeleted,
  onStatus,
}: {
  opened: Opened
  onSaved: (avatar: AvatarOption, text: string) => void
  onDeleted: () => void
  onStatus: (text: string) => void
}) {
  const assets = useEditorAssets().data ?? []
  const create = useCreateAvatar()
  const save = useSaveAvatar()
  const remove = useDeleteAvatar()
  /** `id` da rota do PUT/DELETE: muda só quando o backend devolve o avatar. */
  const [saved, setSaved] = useState(opened.saved)
  const [values, setValues] = useState<AvatarInput>({
    id: saved?.id ?? '',
    name: saved?.name ?? '',
    assetId: saved?.assetId ?? '',
  })
  const [fields, setFields] = useState<FieldErrors>([])
  const [deleting, setDeleting] = useState(false)
  const errors = useFieldErrors(fields)
  const image = assets.find((asset) => asset.id === values.assetId)
  const complete =
    values.id !== '' && values.name !== '' && values.assetId !== ''
  const pending = create.isPending || save.isPending || remove.isPending

  function onError(error: Error): void {
    if (error instanceof ContentInvalidError) {
      setFields(error.fields)
      onStatus('')
    } else {
      setFields([])
      onStatus(errorText(error))
    }
  }

  function done(avatar: AvatarOption, text: string): void {
    setFields([])
    setSaved(avatar)
    onSaved(avatar, text)
  }

  function onSubmit(event: FormEvent): void {
    event.preventDefault()
    if (!complete) return
    onStatus('')
    if (saved === null) {
      create.mutate(values, {
        onSuccess: (avatar) => done(avatar, 'Avatar criado.'),
        onError,
      })
    } else {
      save.mutate(
        { avatarId: saved.id, input: values },
        { onSuccess: (avatar) => done(avatar, 'Avatar salvo.'), onError },
      )
    }
  }

  function confirmDelete(avatarId: string): void {
    setDeleting(false)
    onStatus('')
    remove.mutate(avatarId, {
      onSuccess: onDeleted,
      onError: (error) => onStatus(errorText(error)),
    })
  }

  return (
    <section aria-labelledby="editor-avatar-title">
      <h3 id="editor-avatar-title">Avatar</h3>
      <form noValidate onSubmit={onSubmit}>
        <TextField
          label="Identificador"
          path="id"
          value={values.id}
          onChange={(id) => setValues({ ...values, id })}
          errors={errors}
        />
        <TextField
          label="Nome"
          path="name"
          value={values.name}
          onChange={(name) => setValues({ ...values, name })}
          errors={errors}
        />
        <div className="lab-art-field">
          <SelectField
            label="Imagem"
            path="assetId"
            value={values.assetId}
            options={assets.map(({ id }) => ({ value: id, label: id }))}
            onChange={(assetId) => setValues({ ...values, assetId })}
            errors={errors}
          />
          {image !== undefined && (
            <img
              src={image.url}
              alt={`Miniatura de ${image.id}`}
              width={64}
              height={64}
            />
          )}
        </div>
        <div className="lab-actions">
          <button type="submit" disabled={!complete || pending}>
            {saved === null ? 'Criar avatar' : 'Salvar avatar'}
          </button>
          {saved !== null && (
            <button
              type="button"
              disabled={pending}
              onClick={() => setDeleting(true)}
            >
              Excluir avatar
            </button>
          )}
        </div>
      </form>
      {deleting && saved !== null && (
        <ConfirmDialog
          title={`Excluir “${saved.name}”?`}
          text="O avatar sai da galeria do novo jogo. Não dá para desfazer."
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          onConfirm={() => confirmDelete(saved.id)}
          onCancel={() => setDeleting(false)}
        />
      )}
    </section>
  )
}

/** Seção "Avatares" do editor (REQ-158). */
export function AvatarsSection() {
  const avatars = useEditorAvatars()
  /** `id` do avatar escolhido; salvar muda só ele (o formulário continua). */
  const [selected, setSelected] = useState<string | null>(null)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [notice, setNotice] = useState('')

  function open(next: Opened): void {
    setSelected(next.saved?.id ?? null)
    setOpened(next)
    setFormKey((key) => key + 1)
    setNotice('')
  }

  let statusText = notice
  if (avatars.isPending) statusText = 'Carregando avatares…'
  else if (avatars.isError) statusText = errorText(avatars.error)

  return (
    <section className="lab-region" aria-labelledby="editor-avatars-title">
      <div>
        <h2 id="editor-avatars-title">Avatares</h2>
        <p role="status">{statusText}</p>
        <div className="lab-actions">
          <button type="button" onClick={() => open({ saved: null })}>
            Novo avatar
          </button>
        </div>
        {avatars.isSuccess &&
          (avatars.data.length === 0 ? (
            <p>Nenhum avatar ainda.</p>
          ) : (
            <ul aria-label="Avatares" className="lab-assets">
              {avatars.data.map((avatar) => {
                const pressed = selected === avatar.id
                return (
                  <li key={avatar.id}>
                    <button
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => {
                        if (!pressed) open({ saved: avatar })
                      }}
                    >
                      {avatar.imageUrl !== null && (
                        <img
                          src={avatar.imageUrl}
                          alt=""
                          width={64}
                          height={64}
                        />
                      )}
                      <span>{`${avatar.name} · ${avatar.id}`}</span>
                    </button>
                    {/* fora do botão: o nome acessível fica "{name} · {id}" */}
                    {avatar.imageUrl === null && <span>Sem imagem</span>}
                  </li>
                )
              })}
            </ul>
          ))}
      </div>
      <div className="lab-region__detail">
        {opened !== null && (
          <AvatarForm
            key={formKey}
            opened={opened}
            onStatus={setNotice}
            onSaved={(avatar, text) => {
              setSelected(avatar.id)
              setNotice(text)
            }}
            onDeleted={() => {
              setSelected(null)
              setOpened(null)
              setNotice('Avatar excluído.')
            }}
          />
        )}
      </div>
    </section>
  )
}
