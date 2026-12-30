import { termCatalog, type TermEntry, type TermId } from './terms'

export type TextPart = { text: string; id?: TermId }

// "Trava" e "Afinidade" são palavras comuns: só a etapa Build as explica.
const notInText: readonly TermId[] = ['classAffinity', 'classLock']
const ids = (Object.keys(termCatalog) as TermId[]).filter(
  (id) => !notInText.includes(id),
)

// Cada nome e as formas alternativas (D-131) apontam para o termo.
const idByName = new Map<string, TermId>(
  ids.flatMap((id) => {
    const entry: TermEntry = termCatalog[id]
    return [entry.name, ...(entry.forms ?? [])].map(
      (name) => [name, id] as const,
    )
  }),
)

// Nomes mais longos primeiro; palavra inteira. Fora das formas listadas, só a
// inicial maiúscula, para não marcar "poder" ou "sorte" na frase comum.
const names = [...idByName.keys()].sort((a, b) => b.length - a.length)
const source = String.raw`(?<![\p{L}\p{N}])(${names.join('|')})(?![\p{L}\p{N}])`

/** Separa o texto em trechos comuns e termos do catálogo (REQ-223). */
export function splitTerms(text: string): TextPart[] {
  const parts: TextPart[] = []
  // Com um grupo de captura, `split` devolve os termos nas posições ímpares.
  text.split(new RegExp(source, 'gu')).forEach((chunk, index) => {
    if (chunk === '') return
    const id = index % 2 === 1 ? idByName.get(chunk) : undefined
    parts.push(id === undefined ? { text: chunk } : { text: chunk, id })
  })
  return parts
}
