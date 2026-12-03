import { useRef, useState, type RefObject } from 'react'
import {
  ContentInvalidError,
  useImportBatch,
  useValidateImportBatch,
  type BatchImport,
  type BatchPreview,
} from '../../api/editor'
import { Modal } from '../../ui/overlays/Modal'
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
  const [busy, setBusy] = useState<'validate' | 'write' | null>(null)
  const [preview, setPreview] = useState<{
    content: unknown
    result: BatchPreview
  } | null>(null)
  const [receipt, setReceipt] = useState<BatchImport | null>(null)
  const [fileName, setFileName] = useState('')
  const [problems, setProblems] = useState<string[]>([])

  function report(error: unknown) {
    if (error instanceof ContentInvalidError) {
      setProblems([
        error.message,
        ...error.fields.map(({ path, message }) => `${path} · ${message}`),
      ])
    } else {
      setProblems([errorText(error instanceof Error ? error : new Error())])
    }
  }

  async function validateFile(file: File) {
    setBusy('validate')
    setPreview(null)
    setReceipt(null)
    setProblems([])
    setFileName(file.name)
    try {
      if (file.size > 50 * 1024 * 1024) {
        setProblems(['O arquivo de importação passa de 50 MiB.'])
        return
      }

      let content: unknown
      try {
        content = JSON.parse(await file.text())
      } catch {
        setProblems(['O arquivo não é um JSON válido.'])
        return
      }

      if (
        typeof content === 'object' &&
        content !== null &&
        'mode' in content &&
        content.mode === 'cards'
      ) {
        if (collection === null) {
          setProblems(['Selecione uma coleção no Editor para importar cartas.'])
          return
        }
        content = { ...content, collectionId: collection.id }
      }

      const result = await validate.mutateAsync(content)
      setPreview({ content, result })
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
    setPreview(null)
    try {
      setReceipt(await write.mutateAsync(preview.content))
    } catch (error) {
      report(error)
    } finally {
      setBusy(null)
    }
  }

  const result = receipt ?? preview?.result

  return (
    <Modal
      open
      title="Importar lote"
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
      {problems.length > 0 && (
        <ul role="alert">
          {problems.map((problem, index) => (
            <li key={index}>{problem}</li>
          ))}
        </ul>
      )}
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
                      <ul>
                        {item.error.fields.map(({ path, message }, index) => (
                          <li key={index}>
                            {path} · {message}
                          </li>
                        ))}
                      </ul>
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
}
