import { useState } from 'react'
import {
  useDeleteAsset,
  useEditorAssets,
  useRenameAsset,
  useUploadAsset,
  type Asset,
} from '../../api/editor'
import { ApiError } from '../../api/http'
import { Modal } from '../../ui/overlays/Modal'
import { ConfirmDialog } from './ConfirmDialog'

const unavailable = 'Servidor indisponível. Tente novamente.'

function errorText(error: Error): string {
  return error instanceof ApiError ? error.message : unavailable
}

/** Seção "Imagens" do editor (REQ-156). */
export function AssetsSection() {
  const assets = useEditorAssets()
  const upload = useUploadAsset()
  const remove = useDeleteAsset()
  const rename = useRenameAsset()
  const [notice, setNotice] = useState('')
  const [deleting, setDeleting] = useState<Asset | null>(null)
  const [editing, setEditing] = useState<{
    asset: Asset
    nickname: string
  } | null>(null)
  const [renameProblem, setRenameProblem] = useState('')

  function saveNickname(nickname: string | null): void {
    if (editing === null || rename.isPending) return
    setRenameProblem('')
    rename.mutate(
      { assetId: editing.asset.id, nickname },
      {
        onSuccess: () => {
          setEditing(null)
          setNotice(nickname === null ? 'Apelido removido.' : 'Apelido salvo.')
        },
        onError: (error) => setRenameProblem(errorText(error)),
      },
    )
  }

  function send(file: File): void {
    setNotice('')
    upload.mutate(file, {
      onSuccess: (asset) => setNotice(`Imagem enviada: ${asset.id}.`),
      onError: (error) => setNotice(errorText(error)),
    })
  }

  function confirmDelete(asset: Asset): void {
    setDeleting(null)
    setNotice('')
    remove.mutate(asset.id, {
      onSuccess: () => setNotice('Imagem excluída.'),
      onError: (error) => setNotice(errorText(error)),
    })
  }

  let statusText = notice
  if (assets.isPending) statusText = 'Carregando imagens…'
  else if (assets.isError) statusText = errorText(assets.error)

  return (
    <section aria-labelledby="editor-assets-title">
      <h2 id="editor-assets-title">Imagens</h2>
      <p role="status">{statusText}</p>
      <label>
        Enviar imagem
        <input
          type="file"
          accept=".png,.jpg,.jpeg,.webp"
          disabled={upload.isPending}
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Limpa para que escolher o mesmo arquivo de novo também envie.
            event.target.value = ''
            if (file !== undefined) send(file)
          }}
        />
      </label>
      {assets.isSuccess &&
        (assets.data.length === 0 ? (
          <p>Nenhuma imagem ainda.</p>
        ) : (
          <ul aria-label="Imagens" className="lab-assets">
            {assets.data.map((asset) => (
              <li key={asset.id}>
                <img src={asset.url} alt={asset.id} width={64} height={64} />
                {asset.nickname && <span>{asset.nickname}</span>}
                <span>{asset.id}</span>
                <span>
                  {asset.width}×{asset.height} px
                </span>
                <span>{Math.ceil(asset.bytes / 1024)} KB</span>
                <button
                  type="button"
                  onClick={() => {
                    setRenameProblem('')
                    setEditing({ asset, nickname: asset.nickname ?? '' })
                  }}
                >
                  Editar apelido
                </button>
                <button type="button" onClick={() => setDeleting(asset)}>
                  Excluir imagem
                </button>
              </li>
            ))}
          </ul>
        ))}
      {deleting !== null && (
        <ConfirmDialog
          title="Excluir imagem?"
          text={`A imagem ${deleting.id} será apagada do servidor. Não dá para desfazer.`}
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          onConfirm={() => confirmDelete(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
      {editing !== null && (
        <Modal
          open
          title="Editar apelido"
          onClose={() => {
            if (!rename.isPending) setEditing(null)
          }}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault()
              saveNickname(editing.nickname.trim())
            }}
          >
            <label>
              Apelido da imagem
              <input
                value={editing.nickname}
                disabled={rename.isPending}
                onChange={(event) =>
                  setEditing({ ...editing, nickname: event.target.value })
                }
              />
            </label>
            {renameProblem && <p role="alert">{renameProblem}</p>}
            <div className="lab-actions">
              <button type="submit" disabled={rename.isPending}>
                Salvar apelido
              </button>
              <button
                type="button"
                disabled={rename.isPending}
                onClick={() => saveNickname(null)}
              >
                Limpar apelido
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}
