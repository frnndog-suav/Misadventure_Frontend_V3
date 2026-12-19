import { AbilityEditorPage } from './AbilityEditorPage'
import { AbilitiesSection } from './AbilitiesSection'
import { EditorRewards } from '../../ui/cards/EditorRewards'
import { useRef, type KeyboardEvent } from 'react'
import {
  Link,
  Route,
  Routes,
  useMatch,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { AssetsSection } from './AssetsSection'
import { AvatarsSection } from './AvatarsSection'
import { CardPage } from './CardPage'
import { CollectionPage, NewCollectionPage } from './CollectionPage'
import { CollectionsSection } from './CollectionsSection'
import './EditorPage.css'

const tabs = [
  ['colecoes', 'Coleções'],
  ['habilidades', 'Habilidades'],
  ['imagens', 'Imagens'],
  ['avatares', 'Avatares'],
] as const

type TabId = (typeof tabs)[number][0]

/** Abas do editor com `?aba=` (REQ-164). */
export function EditorPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const isHome = useMatch('/lab/editor') !== null
  const ability = useMatch('/lab/editor/habilidades/:abilityId')
  const requested = ability ? 'habilidades' : isHome ? params.get('aba') : null
  const tab: TabId = tabs.find(([id]) => id === requested)?.[0] ?? 'colecoes'
  const refs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})

  function select(id: TabId): void {
    if (id === tab && !ability) return
    // Trocar de aba descarta `colecao`, que só vale na aba "Coleções".
    navigate(id === 'colecoes' ? '/lab/editor' : `/lab/editor?aba=${id}`, {
      replace: isHome,
    })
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
    <main className="lab-editor">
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
        {tab === 'colecoes' && (
          <EditorRewards.Provider value={true}>
            <Routes>
              <Route index element={<CollectionsSection />} />
              <Route path="colecoes/nova" element={<NewCollectionPage />} />
              <Route
                path="colecoes/:collectionId"
                element={<CollectionPage />}
              />
              <Route
                path="colecoes/:collectionId/cartas/:cardId"
                element={<CardPage />}
              />
            </Routes>
          </EditorRewards.Provider>
        )}
        {tab === 'habilidades' &&
          (ability ? (
            <AbilityEditorPage
              key={ability.pathname}
              id={ability.params.abilityId!}
            />
          ) : (
            <AbilitiesSection />
          ))}
        {tab === 'imagens' && <AssetsSection />}
        {tab === 'avatares' && <AvatarsSection />}
      </div>
    </main>
  )
}
