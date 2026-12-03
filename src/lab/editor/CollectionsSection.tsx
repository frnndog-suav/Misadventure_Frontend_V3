import { useState, type ChangeEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ContentInvalidError,
  useEditorCollection,
  useEditorCollections,
  useImportCollection,
  type EditorCard,
} from '../../api/editor'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { CardFiltersButton } from './CardFilters'
import { CardsSection } from './CardsSection'
import { useCardFilters } from './useCardFilters'
import { CardViewer } from './CardViewer'
import { CollectionPicker } from './CollectionPicker'
import { EditorSplit } from './EditorSplit'
import { editorPaths, errorText, newCardId, noticeFrom } from './editorPaths'

/** Texto do botão "Ajuda da mesa" (REQ-165). */
const tableHelp =
  'Arraste as cartas para organizar. Arraste o fundo para mover a mesa. Ctrl + roda do mouse muda o zoom. Botão direito amplia a carta. Clique fixa a carta no visualizador; duplo clique ou Enter abre a edição.'

/**
 * Aba "Coleções" do editor (REQ-19, REQ-26, REQ-164, REQ-165): barra com o
 * campo "Coleção" e as ações, e a divisão entre mesa e visualizador da
 * coleção escolhida em `?colecao=`. A edição fica nas páginas próprias.
 */
export function CollectionsSection() {
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('colecao')
  const collections = useEditorCollections()
  const selected = useEditorCollection(selectedId)
  const importCollection = useImportCollection()
  const cardFilters = useCardFilters()

  const [pinned, setPinned] = useState<EditorCard | null>(null)
  const [preview, setPreview] = useState<EditorCard | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [replace, setReplace] = useState(false)
  const [notice] = useState(() => noticeFrom(location.state))
  const [message, setMessage] = useState(
    notice?.area === 'collections' ? notice.text : '',
  )

  function choose(id: string): void {
    if (id === selectedId) return
    setMessage('')
    setProblems([])
    setPinned(null)
    setPreview(null)
    cardFilters.clear()
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('colecao', id)
        return next
      },
      { replace: true },
    )
  }

  /** Lê o arquivo e envia o conteúdo como está; o backend valida (REQ-26). */
  async function importFile(file: File): Promise<void> {
    setMessage('')
    setProblems([])
    let content: unknown
    try {
      content = JSON.parse(await file.text())
    } catch {
      setMessage('O arquivo não é um JSON válido.')
      return
    }
    importCollection.mutate(
      { content, replace },
      {
        onSuccess: (result) => {
          choose(result.collectionId)
          setMessage(
            `Coleção importada: ${result.cardCount} cartas e ${result.classCount} classes.`,
          )
        },
        onError: (error) => {
          setMessage(errorText(error))
          if (
            error instanceof ContentInvalidError &&
            error.code === 'CONTENT_INVALID'
          ) {
            setProblems(
              error.fields.map((f) =>
                f.path === '' ? f.message : `${f.path}: ${f.message}`,
              ),
            )
          }
        },
      },
    )
  }

  function onFileChosen(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0]
    // Limpa o campo para poder escolher o mesmo arquivo de novo.
    event.target.value = ''
    if (file) void importFile(file)
  }

  // A carta mostrada é sempre da coleção escolhida (a URL pode trocá-la).
  const shown = preview ?? pinned

  let status = message
  if (!status) {
    if (collections.isPending) status = 'Carregando coleções…'
    else if (collections.isError) status = errorText(collections.error)
    else if (selected.isError) status = errorText(selected.error)
  }

  return (
    <section aria-label="Coleções" className="editor-collections">
      <div
        role="toolbar"
        aria-label="Ações da coleção"
        className="lab-actions editor-toolbar"
      >
        <CollectionPicker
          collections={collections.data ?? []}
          selectedId={selectedId}
          onChoose={choose}
        />
        <CardFiltersButton
          disabled={selectedId === null}
          filters={cardFilters}
        />
        <button type="button" disabled>
          Organizar
        </button>
        <button
          type="button"
          disabled={selectedId === null}
          onClick={() => {
            if (selectedId !== null)
              navigate(editorPaths.card(selectedId, newCardId))
          }}
        >
          Nova carta
        </button>
        <button
          type="button"
          onClick={() => navigate(editorPaths.newCollection)}
        >
          Nova coleção
        </button>
        <label>
          Importar coleção
          <input
            type="file"
            accept=".json,application/json"
            onChange={onFileChosen}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={replace}
            onChange={(event) => setReplace(event.target.checked)}
          />
          Substituir se já existir
        </label>
        <Tooltip text={tableHelp}>
          {(props) => (
            <button
              type="button"
              className="lab-help"
              aria-label="Ajuda da mesa"
              {...props}
            >
              ?
            </button>
          )}
        </Tooltip>
      </div>
      {problems.length > 0 && (
        <div className="editor-import-problems">
          <h3 id="editor-problems-title">Problemas</h3>
          <ul aria-labelledby="editor-problems-title">
            {problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
      <p role="status">{status}</p>
      <EditorSplit
        table={
          collections.isSuccess && collections.data.length === 0 ? (
            <p>Nenhuma coleção ainda.</p>
          ) : selectedId === null ? (
            <p>Escolha uma coleção para ver as cartas.</p>
          ) : (
            selectedId !== null &&
            selected.isSuccess && (
              <CardsSection
                key={selectedId}
                collectionId={selectedId}
                filters={cardFilters.state.filters}
                notice={notice?.area === 'cards' ? notice.text : ''}
                pinnedId={pinned?.card.id ?? null}
                onPin={setPinned}
                onPreview={setPreview}
              />
            )
          )
        }
        viewer={
          selectedId === null ? (
            <CardViewer collection={null} card={null} />
          ) : (
            selected.isSuccess && (
              <CardViewer
                collection={selected.data}
                card={shown?.card.collectionId === selectedId ? shown : null}
              />
            )
          )
        }
      />
    </section>
  )
}
