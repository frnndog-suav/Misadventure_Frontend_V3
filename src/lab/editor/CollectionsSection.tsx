import { editorAbilitySchema, type EditorAbility } from '../../api/abilities'
import { CardInfoPopover } from '../../ui/cards/CardInfoPopover'
import { HelpIcon } from '../../ui/HelpIcon'
import { useId, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ContentInvalidError,
  useEditorCards,
  useEditorCollection,
  useEditorCollections,
  useImportCollection,
  type EditorCard,
} from '../../api/editor'
import { Popover } from '../../ui/overlays/Popover'
import { CardFiltersButton } from './CardFilters'
import { useLabToast } from '../useLabToast'
import {
  ImportProblemList,
  ImportProblems,
  type ImportProblem,
} from './ImportProblems'
import { BatchImportButton } from './BatchImport'
import type { CardTableHandle } from './CardTable'
import { CardsSection } from './CardsSection'
import { useCardFilters } from './useCardFilters'
import { CardEnlargement } from './CardEnlargement'
import { CardViewer } from './CardViewer'
import { CollectionPicker } from './CollectionPicker'
import { EditorSplit } from './EditorSplit'
import { editorPaths, errorText, newCardId } from './editorPaths'
import type { TableOrganization } from './tableLayout'

const organizationOptions = {
  grid: 'Grade',
  type: 'Pilhas por tipo',
  rarity: 'Pilhas por raridade',
} satisfies Record<TableOrganization, string>

const tableCommands = [
  'Arrastar a carta: move a carta.',
  'Arrastar o fundo: move a mesa.',
  'Roda sobre o fundo: muda o zoom da mesa.',
  'Roda sobre uma carta: mostra a carta e rola o visualizador.',
  'Clique: fixa a carta no visualizador.',
  'Duplo clique ou Enter: abre a edição.',
  'Botão direito na carta: ações rápidas.',
  'Botão direito na carta do visualizador: amplia a carta.',
  'Organizar: arruma as cartas em grade ou pilhas.',
]

/**
 * Aba "Coleções" do editor (REQ-19, REQ-26, REQ-164, REQ-165): barra com o
 * campo "Coleção" e as ações, e a divisão entre mesa e visualizador da
 * coleção escolhida em `?colecao=`. A edição fica nas páginas próprias.
 */
export function CollectionsSection() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('colecao')
  const collections = useEditorCollections()
  const selected = useEditorCollection(selectedId)
  const importCollection = useImportCollection()
  const notify = useLabToast()
  const cardFilters = useCardFilters(selectedId)
  const cards = useEditorCards(
    selectedId ?? '',
    cardFilters.state.filters,
    selectedId !== null && selected.isSuccess,
  )
  const canOrganize =
    selectedId !== null &&
    selected.isSuccess &&
    cards.isSuccess &&
    cards.data.length > 0

  const [pinned, setPinned] = useState<EditorCard | null>(null)
  const [preview, setPreview] = useState<EditorCard | null>(null)
  const [affected, setAffected] = useState<EditorAbility['usedBy']>([])
  const [problems, setProblems] = useState<ImportProblem[]>([])
  const [problemsOpen, setProblemsOpen] = useState(false)
  const [openPopover, setOpenPopover] = useState<
    'organize' | 'import' | 'help' | null
  >(null)
  const organizeButton = useRef<HTMLButtonElement>(null)
  const tableRef = useRef<CardTableHandle>(null)
  const [enlarged, setEnlarged] = useState<{
    card: EditorCard['card']
    from: HTMLElement
    startWithArt?: boolean
  } | null>(null)
  const infoAnchor = useRef<HTMLElement>(null)
  const [infoCard, setInfoCard] = useState<EditorCard['card'] | null>(null)
  function showInfo(card: EditorCard['card'], from: HTMLElement) {
    infoAnchor.current = from
    setInfoCard(card)
  }
  const importButton = useRef<HTMLButtonElement>(null)
  const helpButton = useRef<HTMLButtonElement>(null)
  const replaceDescription = useId()
  const [replace, setReplace] = useState(false)
  const [message, setMessage] = useState('')

  function choose(id: string): void {
    if (id === selectedId) return
    setMessage('')
    setProblems([])
    setAffected([])
    setProblemsOpen(false)
    setEnlarged(null)
    setInfoCard(null)
    setPinned(null)
    setPreview(null)
    if (openPopover === 'organize') setOpenPopover(null)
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
    setAffected([])
    setProblemsOpen(false)
    let content: unknown
    try {
      content = JSON.parse(await file.text())
    } catch {
      const message = 'O arquivo não é um JSON válido.'
      notify({ variant: 'error', message })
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
          if (error instanceof ContentInvalidError) {
            const cards =
              replace && error.code === 'CONTENT_INVALID'
                ? editorAbilitySchema
                    .pick({ usedBy: true })
                    .safeParse(error.details).data?.usedBy
                : undefined
            if (cards?.length) {
              setAffected(cards)
              setMessage(error.message)
            }
            setProblems(error.fields)
            setProblemsOpen(!cards?.length && error.fields.length > 0)
          }
        },
      },
    )
  }

  function onFileChosen(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0]
    // Limpa o campo para poder escolher o mesmo arquivo de novo.
    event.target.value = ''
    if (file) {
      setOpenPopover(null)
      void importFile(file)
    }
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
        <button
          ref={organizeButton}
          type="button"
          disabled={!canOrganize}
          aria-haspopup="dialog"
          aria-expanded={canOrganize && openPopover === 'organize'}
          onClick={() =>
            setOpenPopover(openPopover === 'organize' ? null : 'organize')
          }
        >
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
        <button
          ref={importButton}
          type="button"
          aria-expanded={openPopover === 'import'}
          aria-haspopup="dialog"
          onClick={() =>
            setOpenPopover(openPopover === 'import' ? null : 'import')
          }
        >
          Importar coleção
        </button>
        <BatchImportButton
          collection={
            collections.data?.find(({ id }) => id === selectedId) ??
            selected.data ??
            null
          }
        />
        <button
          ref={helpButton}
          type="button"
          className="help-badge lab-help"
          aria-label="Ajuda da mesa"
          aria-expanded={openPopover === 'help'}
          aria-haspopup="dialog"
          onClick={() => setOpenPopover(openPopover === 'help' ? null : 'help')}
        >
          <HelpIcon />
        </button>
        <Popover
          open={canOrganize && openPopover === 'organize'}
          anchor={organizeButton}
          title="Organizar a mesa"
          onClose={() => setOpenPopover(null)}
        >
          <div className="editor-organize-options">
            {(Object.keys(organizationOptions) as TableOrganization[]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    tableRef.current?.organize(mode)
                    setOpenPopover(null)
                  }}
                >
                  {organizationOptions[mode]}
                </button>
              ),
            )}
          </div>
        </Popover>
        <Popover
          open={openPopover === 'import'}
          anchor={importButton}
          title="Importar coleção"
          onClose={() => setOpenPopover(null)}
          restoreFocusOnOutsidePress
        >
          <div className="editor-import-fields">
            <p>
              Escolha um arquivo .json gerado por “Exportar” na página de uma
              coleção. O backend confere o arquivo; se houver problemas, eles
              aparecem em “Problemas” e nada é importado.
            </p>
            <label>
              Arquivo da coleção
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
                aria-describedby={replaceDescription}
                onChange={(event) => setReplace(event.target.checked)}
              />
              Substituir se já existir
            </label>
            <p id={replaceDescription}>
              Marcada: se já existir uma coleção com o mesmo identificador, ela
              é trocada pela do arquivo. Desmarcada: a importação é recusada
              nesse caso.
            </p>
          </div>
        </Popover>
        <Popover
          open={openPopover === 'help'}
          anchor={helpButton}
          title="Comandos da mesa"
          onClose={() => setOpenPopover(null)}
          restoreFocusOnOutsidePress
        >
          <ul className="editor-table-commands">
            {tableCommands.map((command) => (
              <li key={command}>{command}</li>
            ))}
          </ul>
        </Popover>
      </div>
      {affected.length > 0 && (
        <div className="editor-import-problems">
          <h3>Cartas afetadas</h3>
          <ul aria-label="Cartas afetadas">
            {affected.map(({ collectionId, cardId, name, enchantmentId }) => (
              <li key={[collectionId, cardId, enchantmentId].join('/')}>
                {name} &middot; {collectionId}
              </li>
            ))}
          </ul>
        </div>
      )}
      {problems.length > 0 && !problemsOpen && (
        <div className="editor-import-problems">
          <h3>Problemas</h3>
          <ImportProblemList problems={problems} />
        </div>
      )}
      <ImportProblems
        problems={problemsOpen ? problems : []}
        returnFocusRef={importButton}
        onClose={() => setProblemsOpen(false)}
      />
      <p role="status">{status}</p>
      <EditorSplit
        viewerScrollable={pinned !== null}
        table={
          collections.isSuccess && collections.data.length === 0 ? (
            <p>Nenhuma coleção ainda.</p>
          ) : selected.isError ||
            (selectedId === null && collections.isError) ? (
            <p className="card-table__empty">Nenhuma carta disponível</p>
          ) : selectedId === null ? (
            <p>Escolha uma coleção para ver as cartas.</p>
          ) : (
            selectedId !== null &&
            selected.isSuccess && (
              <CardsSection
                key={selectedId}
                collectionId={selectedId}
                filters={cardFilters.state.filters}
                cards={cards}
                tableRef={tableRef}
                pinnedId={pinned?.card.id ?? null}
                onPin={setPinned}
                onPreview={setPreview}
                onViewArt={(card, from) =>
                  setEnlarged({ card, from, startWithArt: true })
                }
                onEnlarge={(card, from) => setEnlarged({ card, from })}
                onInfo={showInfo}
                overlay={
                  enlarged !== null && (
                    <CardEnlargement
                      card={enlarged.card}
                      startWithArt={enlarged.startWithArt}
                      onClose={() => {
                        setEnlarged(null)
                        enlarged.from.focus({ preventScroll: true })
                      }}
                    />
                  )
                }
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
                onEnlarge={(card, from) => setEnlarged({ card, from })}
                onInfo={showInfo}
                card={shown?.card.collectionId === selectedId ? shown : null}
              />
            )
          )
        }
      />
      <CardInfoPopover
        card={infoCard}
        anchor={infoAnchor}
        onClose={() => setInfoCard(null)}
      />
    </section>
  )
}
