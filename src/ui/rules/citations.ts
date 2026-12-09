export type RuleCitation = { section: string }
export type CitationPart = string | RuleCitation

const NUMBER = String.raw`\d+(?:\.\d+)?`
const CITATION = new RegExp(
  String.raw`README (${NUMBER})((?:(?:, | e )${NUMBER})*)`,
  'g',
)
const LIST_ITEM = new RegExp(String.raw`(, | e )(${NUMBER})`, 'g')

/**
 * Separa as citações de seção do README ("README 5.1, 7.3", "README 24.3 e 24.4")
 * do texto em volta (REQ-226). Cada seção citada vira `{ section }`; citações de
 * apêndice ("README B.Q2") ficam como texto.
 */
export function splitRuleCitations(text: string): CitationPart[] {
  const parts: CitationPart[] = []
  let last = 0
  const push = (value: CitationPart) => {
    const previous = parts[parts.length - 1]
    if (typeof value === 'string' && typeof previous === 'string')
      parts[parts.length - 1] = previous + value
    else if (value !== '') parts.push(value)
  }
  for (const match of text.matchAll(CITATION)) {
    push(text.slice(last, match.index))
    push({ section: match[1] })
    for (const item of match[2].matchAll(LIST_ITEM)) {
      push(item[1])
      push({ section: item[2] })
    }
    last = match.index + match[0].length
  }
  push(text.slice(last))
  return parts
}
