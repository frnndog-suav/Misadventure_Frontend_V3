import { Route } from 'react-router-dom'
import { ComponentsPage } from './ComponentsPage'
import { EditorPage } from './editor/EditorPage'
import { GrantSection } from './GrantSection'
import { LabIndex } from './LabHub'
import { LabLayout } from './LabLayout'
import LabPage from './LabPage'

/** Rotas do laboratório, montadas só pelo ponto de entrada de dev (D-07, D-08). */
export const labRoute = (
  <Route path="lab" element={<LabLayout />}>
    <Route index element={<LabIndex />} />
    <Route path="configuracoes" element={<LabPage />} />
    <Route path="componentes" element={<ComponentsPage />} />
    <Route path="editor/*" element={<EditorPage />} />
    <Route
      path="ferramentas/doacao"
      element={
        <main>
          <GrantSection />
        </main>
      }
    />
  </Route>
)
