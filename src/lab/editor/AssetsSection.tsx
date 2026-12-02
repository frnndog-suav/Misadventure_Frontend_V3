import { useState } from 'react'
import {
  useDeleteAsset,
  useEditorAssets,
  useUploadAsset,
  type Asset,
} from '../../api/editor'
import { ApiError } from '../../api/http'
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
  const [notice, setNotice] = useState('')
  const [deleting, setDeleting] = useState<Asset | null>(null)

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
                <span>{asset.id}</span>
                <span>
                  {asset.width}×{asset.height} px
                </span>
                <span>{Math.ceil(asset.bytes / 1024)} KB</span>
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
    </section>
  )
}
