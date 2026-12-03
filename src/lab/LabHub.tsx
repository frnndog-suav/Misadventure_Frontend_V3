import { Navigate, useSearchParams } from 'react-router-dom'
import { useEditorAssets, useEditorCollections } from '../api/editor'
import { useHealth } from '../api/health'
import { LabTimeline } from './LabTimeline'

const formatCount = new Intl.NumberFormat('pt-BR').format

function LabHub() {
  const health = useHealth()
  const collections = useEditorCollections()
  const images = useEditorAssets()
  const counts = collections.data?.reduce(
    (sum, collection) => ({
      published: sum.published + collection.publishedCount,
      drafts: sum.drafts + collection.draftCount,
    }),
    { published: 0, drafts: 0 },
  )

  return (
    <main className="lab-hub">
      <h1>Laboratório</h1>
      <p aria-live="polite">
        Contrato da API{' '}
        <strong>
          {health.isError
            ? 'indisponível'
            : (health.data?.contractVersion ?? 'carregando…')}
        </strong>
      </p>
      <section aria-labelledby="lab-library-title" aria-live="polite">
        <h2 id="lab-library-title">Biblioteca</h2>
        <dl className="lab-hub-stats">
          {[
            ['Cartas', counts && counts.published + counts.drafts],
            ['Publicadas', counts?.published],
            ['Rascunhos', counts?.drafts],
            ['Coleções', collections.data?.length],
            ['Imagens', images.data?.length],
          ].map(([label, count]) => {
            const unavailable =
              label === 'Imagens' ? images.isError : collections.isError
            return (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {unavailable || typeof count !== 'number'
                    ? '—'
                    : formatCount(count)}
                </dd>
              </div>
            )
          })}
        </dl>
        {collections.isPending && <p>Carregando coleções e cartas…</p>}
        {collections.isError && (
          <p>Não foi possível consultar as coleções e cartas.</p>
        )}
        {images.isPending && <p>Carregando imagens…</p>}
        {images.isError && <p>Não foi possível consultar as imagens.</p>}
      </section>
      <LabTimeline />
    </main>
  )
}

export function LabIndex() {
  const [params] = useSearchParams()
  const tab = params.get('aba')
  switch (tab) {
    case 'valores':
    case 'comportamento':
    case 'ia':
      return <Navigate replace to={`/lab/configuracoes?aba=${tab}`} />
    case 'doacao':
      return <Navigate replace to="/lab/ferramentas/doacao" />
    default:
      return <LabHub />
  }
}
