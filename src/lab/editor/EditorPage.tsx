import { useRef, type KeyboardEvent } from 'react'
import { Link, Outlet, Route, Routes, useSearchParams } from 'react-router-dom'
import { AssetsSection } from './AssetsSection'
import { AvatarsSection } from './AvatarsSection'
import { CardPage } from './CardPage'
import { CollectionPage, NewCollectionPage } from './CollectionPage'
import { CollectionsSection } from './CollectionsSection'
import './EditorPage.css'

const tabs = [
  ['colecoes', 'Coleções'],
  ['imagens', 'Imagens'],
  ['avatares', 'Avatares'],
] as const

type TabId = (typeof tabs)[number][0]

/** Abas "Coleções", "Imagens" e "Avatares" com `?aba=` (REQ-164). */
function EditorTabs() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('aba')
  const tab: TabId = tabs.find(([id]) => id === requested)?.[0] ?? 'colecoes'
  const refs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})

  function select(id: TabId): void {
    if (id === tab) return
    // Trocar de aba descarta `colecao`, que só vale na aba "Coleções".
    setParams(id === 'colecoes' ? {} : { aba: id }, { replace: true })
  }

  function onKeyDown(e: KeyboardEvent, index: number): void {
    const target =
      e.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : e.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : null
    if (target === null) return
    e.preventDefault()
    const id = tabs[target]![0]
    select(id)
    refs.current[id]?.focus()
  }

  return (
    <>
      <header role="banner" className="editor-header">
        <Link to="/lab" aria-label="Voltar ao laboratório">
          ←
        </Link>
        <h1>Editor de conteúdo</h1>
        <div role="tablist" aria-label="Seções do editor" className="lab-tabs">
          {tabs.map(([id, label], index) => (
            <button
              key={id}
              ref={(el) => {
                refs.current[id] = el
              }}
              type="button"
              role="tab"
              id={`editor-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`editor-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => select(id)}
              onKeyDown={(e) => onKeyDown(e, index)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      <div
        role="tabpanel"
        id={`editor-panel-${tab}`}
        aria-labelledby={`editor-tab-${tab}`}
      >
        {tab === 'colecoes' && <CollectionsSection />}
        {tab === 'imagens' && <AssetsSection />}
        {tab === 'avatares' && <AvatarsSection />}
      </div>
    </>
  )
}

/** Editor de conteúdo em /lab/editor, só no dev (REQ-18, REQ-164, D-39). */
export function EditorPage() {
  return (
    <main className="lab-editor">
      <Routes>
        <Route index element={<EditorTabs />} />
        <Route element={<EditorFormLayout />}>
          <Route path="colecoes/nova" element={<NewCollectionPage />} />
          <Route path="colecoes/:collectionId" element={<CollectionPage />} />
          <Route
            path="colecoes/:collectionId/cartas/:cardId"
            element={<CardPage />}
          />
        </Route>
      </Routes>
    </main>
  )
}

function EditorFormLayout() {
  return (
    <>
      <h1>Editor de conteúdo</h1>
      <nav aria-label="Editor">
        <Link to="/lab">Voltar ao laboratório</Link>
      </nav>
      <Outlet />
    </>
  )
}
