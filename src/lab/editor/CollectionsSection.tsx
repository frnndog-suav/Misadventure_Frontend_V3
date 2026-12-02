import { useState, type ChangeEvent } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import type { CardType, Rarity } from '../../api/catalog'
import {
  ContentInvalidError,
  useEditorCollection,
  useEditorCollections,
  useImportCollection,
  type EditorCollection,
} from '../../api/editor'
import { cardTypeLabels, rarityLabels } from '../../ui/labels'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { CardsSection } from './CardsSection'
import { CollectionPicker } from './CollectionPicker'
import { EditorSplit } from './EditorSplit'
import { editorPaths, errorText, newCardId, noticeFrom } from './editorPaths'

/** Texto do botão "Ajuda da mesa" (REQ-165). */
const tableHelp =
  'Arraste as cartas para organizar. Arraste o fundo para mover a mesa. Ctrl + roda do mouse muda o zoom. Botão direito amplia a carta. Clique fixa a carta no visualizador; duplo clique ou Enter abre a edição.'

function CollectionPanel({ collection }: { collection: EditorCollection }) {
  return (
    <div className="lab-panel">
      <h3>{collection.name}</h3>
      {collection.description && <p>{collection.description}</p>}
      <ul className="lab-summary" aria-label="Por tipo">
        {(Object.keys(cardTypeLabels) as CardType[]).map((type) => (
          <li key={type}>
            {cardTypeLabels[type]}: {collection.cardCounts[type]}
          </li>
        ))}
      </ul>
      <ul className="lab-summary" aria-label="Por raridade">
        {(Object.keys(rarityLabels) as Rarity[]).map((rarity) => (
          <li key={rarity}>
            {rarityLabels[rarity]}: {collection.rarityCounts[rarity]}
          </li>
        ))}
      </ul>
      <div className="lab-actions">
        <Link to={editorPaths.collection(collection.id)}>Editar coleção</Link>
      </div>
    </div>
  )
}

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

  let status = message
  if (!status) {
    if (collections.isPending) status = 'Carregando coleções…'
    else if (collections.isError) status = errorText(collections.error)
    else if (selected.isError) status = errorText(selected.error)
  }

  return (
    <section aria-label="Coleções" className="editor-collections">
      <div role="toolbar" aria-label="Ações da coleção" className="lab-actions">
        <CollectionPicker
          collections={collections.data ?? []}
          selectedId={selectedId}
          onChoose={choose}
        />
        {/* O painel "Filtros da coleção" chega na T-162 (REQ-169). */}
        <button type="button" disabled={selectedId === null}>
          Filtros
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
        <div>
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
                notice={notice?.area === 'cards' ? notice.text : ''}
              />
            )
          )
        }
        viewer={
          selected.isSuccess &&
          selectedId !== null && <CollectionPanel collection={selected.data} />
        }
      />
    </section>
  )
}
