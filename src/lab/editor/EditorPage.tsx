import { Link } from 'react-router-dom'
import { AssetsSection } from './AssetsSection'
import { AvatarsSection } from './AvatarsSection'
import { CollectionsSection } from './CollectionsSection'
import './EditorPage.css'

/** Editor de conteúdo em /lab/editor, só no dev (REQ-18, D-39). */
export function EditorPage() {
  return (
    <main className="lab-editor">
      <h1>Editor de conteúdo</h1>
      <nav aria-label="Editor">
        <Link to="/lab">Voltar ao laboratório</Link>
      </nav>
      <CollectionsSection />
      <AssetsSection />
      <AvatarsSection />
    </main>
  )
}
