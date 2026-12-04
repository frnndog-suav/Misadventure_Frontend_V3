import { useRef, useState, type RefObject } from 'react'
import {
  ContentInvalidError,
  useImportBatch,
  useValidateImportBatch,
  type BatchImport,
  type BatchPreview,
} from '../../api/editor'
import { Modal } from '../../ui/overlays/Modal'
import { useLabToast } from '../useLabToast'
import {
  ImportProblemList,
  ImportProblems,
  type ImportProblem,
} from './ImportProblems'
import { errorText } from './editorPaths'

const itemLabels = {
  accepted: 'Aceito na prévia',
  imported: 'Importado',
  rejected: 'Recusado',
}

export function BatchImportButton({
  collection,
}: {
  collection: { id: string; name: string } | null
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState<{
    collection: typeof collection
  } | null>(null)

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        ref={trigger}
        onClick={() => setDialog({ collection })}
      >
        Importar lote
      </button>
      {dialog && (
        <BatchImportDialog
          collection={dialog.collection}
          trigger={trigger}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}

function BatchImportDialog({
  collection,
  trigger,
  onClose,
}: {
  collection: { id: string; name: string } | null
  trigger: RefObject<HTMLButtonElement | null>
  onClose: () => void
}) {
  const validate = useValidateImportBatch()
  const write = useImportBatch()
  const notify = useLabToast()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'validate' | 'write' | null>(null)
  const [preview, setPreview] = useState<{
    content: unknown
    result: BatchPreview
  } | null>(null)
  const [receipt, setReceipt] = useState<BatchImport | null>(null)
  const [fileName, setFileName] = useState('')
  const [problems, setProblems] = useState<ImportProblem[]>([])
  const [message, setMessage] = useState('')

  function report(error: unknown) {
    setMessage(errorText(error instanceof Error ? error : new Error()))
    if (error instanceof ContentInvalidError) setProblems(error.fields)
  }

  function reportFileError(message: string) {
    setMessage(message)
    notify({ variant: 'error', message })
  }

  function reportResult(result: BatchPreview | BatchImport, written: boolean) {
    const rejected = result.items.filter((item) => item.status === 'rejected')
    if (rejected.length === 0) {
      if (written) notify({ variant: 'success', message: 'Lote importado.' })
      return
    }

    const count = rejected.length
    notify({
      variant: 'warning',
      message:
        count === 1
          ? '1 item recusado no lote.'
          : count + ' itens recusados no lote.',
    })
    setProblems(
      rejected.flatMap(({ index, error }) => [
        { path: '', message: 'Item ' + (index + 1) + ': ' + error.message },
        ...error.fields,
      ]),
    )
  }

  async function validateFile(file: File) {
    setBusy('validate')
    setPreview(null)
    setReceipt(null)
    setProblems([])
    setMessage('')
    setFileName(file.name)
    try {
      if (file.size > 50 * 1024 * 1024) {
        reportFileError('O arquivo de importação passa de 50 MiB.')
        return
      }

      let content: unknown
      try {
        content = JSON.parse(await file.text())
      } catch {
        reportFileError('O arquivo não é um JSON válido.')
        return
      }

      if (
        typeof content === 'object' &&
        content !== null &&
        'mode' in content &&
        content.mode === 'cards'
      ) {
        if (collection === null) {
          reportFileError(
            'Selecione uma coleção no Editor para importar cartas.',
          )
          return
        }
        content = { ...content, collectionId: collection.id }
      }

      const result = await validate.mutateAsync(content)
      setPreview({ content, result })
      reportResult(result, false)
    } catch (error) {
      report(error)
    } finally {
      setBusy(null)
    }
  }

  async function confirm() {
    if (preview === null || busy !== null) return
    setBusy('write')
    setProblems([])
    setMessage('')
    setPreview(null)
    try {
      const result = await write.mutateAsync(preview.content)
      setReceipt(result)
      reportResult(result, true)
    } catch (error) {
      report(error)
    } finally {
      setBusy(null)
    }
  }

  const result = receipt ?? preview?.result

  const importDialog = (
    <Modal
      open
      inert={problems.length > 0}
      title="Importar lote"
      backdropClassName="editor-import-backdrop"
      returnFocusRef={trigger}
      onClose={() => {
        if (busy === null) onClose()
      }}
    >
      <p>
        {collection
          ? `Destino do lote de cartas: ${collection.name}.`
          : 'Selecione uma coleção no Editor para importar cartas.'}
      </p>
      <details>
        <summary>Formato e limites</summary>
        <ul>
          <li>
            <code>formatVersion: 1</code> para o lote.
          </li>
          <li>
            <code>mode: "cards"</code> e <code>cards</code> com 1 a 500 objetos
            CardInput. Use <code>slug</code> e os campos do tipo de carta. O
            Editor envia o <code>collectionId</code> selecionado. As cartas
            entram como rascunhos e podem usar imagens existentes por{' '}
            <code>artAssetId</code>.
          </li>
          <li>
            <code>mode: "collections"</code> e <code>collections</code> com 1 a
            20 arquivos exportados (v1 ou v2), somando até 500 posições de
            cartas, inclusive inválidas. Uma recusa interna afeta a coleção
            inteira.
          </li>
          <li>
            Até 50 MiB de JSON, incluindo base64, e até 2 MB por imagem. IDs
            ocupados são recusados. Referências podem usar conteúdo existente ou
            elegível de posições anteriores.
          </li>
        </ul>
      </details>
      <p>
        A prévia é informativa e não grava dados. Ao confirmar, o servidor
        revalida todo o lote. O resultado pode mudar.
      </p>
      <label>
        Arquivo do lote
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          disabled={busy !== null}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void validateFile(file)
          }}
        />
      </label>
      {fileName && <p>{fileName}</p>}
      {busy && (
        <p role="status">
          {busy === 'validate' ? 'Validando lote…' : 'Importando lote…'}
        </p>
      )}
      {message && <p>{message}</p>}
      {result && (
        <>
          <h3>
            {receipt ? 'Resultado da importação' : 'Prévia da importação'}
          </h3>
          <ol className="lab-batch-results">
            {result.items.map((item) => (
              <li key={item.index} value={item.index + 1}>
                <strong>
                  {item.id ?? 'ID indisponível'} · {itemLabels[item.status]}
                </strong>
                {item.status === 'rejected' && (
                  <>
                    <p>{item.error.message}</p>
                    {item.error.fields.length > 0 && (
                      <ImportProblemList problems={item.error.fields} />
                    )}
                  </>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      {preview && (
        <button type="button" onClick={() => void confirm()}>
          Confirmar importação
        </button>
      )}
    </Modal>
  )

  return (
    <>
      {importDialog}
      <ImportProblems
        problems={problems}
        returnFocusRef={input}
        onClose={() => setProblems([])}
      />
    </>
  )
}
