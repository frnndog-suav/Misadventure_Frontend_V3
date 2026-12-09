import { termCatalog, type TermId } from './terms'

export type TextPart = { text: string; id?: TermId }

const ids = Object.keys(termCatalog) as TermId[]

// Nomes mais longos primeiro; só a forma com a inicial maiúscula e palavra
// inteira, para não marcar "poder" ou "sorte" usados na frase comum.
const names = ids
  .map((id) => termCatalog[id].name as string)
  .sort((a, b) => b.length - a.length)
const source = String.raw`(?<![\p{L}\p{N}])(${names.join('|')})(?![\p{L}\p{N}])`

const idByName = new Map<string, TermId>(
  ids.map((id) => [termCatalog[id].name, id]),
)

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
