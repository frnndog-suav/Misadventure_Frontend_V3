import { lazy, Suspense } from 'react'

const RulesBody = lazy(() => import('./RulesBody'))

/** Regras do jogo (Parte I do README), opcionalmente já rolada até `section` (REQ-226). */
export function RulesText({ section }: { section?: string }) {
  return (
    <Suspense fallback={<p role="status">Carregando as regras…</p>}>
      <RulesBody section={section} />
    </Suspense>
  )
}
