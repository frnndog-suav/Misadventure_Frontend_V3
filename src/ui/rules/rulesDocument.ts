import { Marked } from 'marked'
import { renderDiagram } from './diagram'

export type RulesTocEntry = { id: string; depth: 2 | 3; text: string }

export type RulesDocument = {
  html: string
  toc: RulesTocEntry[]
  /** Id do título da seção citada ("24.3" → "243-boosters"); `null` se não existe. */
  sectionId: (section: string) => string | null
}

/** Mesmo id que o GitHub dá ao título: é o dos links internos do README. */
function slugOf(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s/g, '-')
}

/**
 * Transforma a Parte I do README (o manual de regras) em HTML com ids de título e
 * sumário (REQ-226). O README é conteúdo do próprio repositório, não entrada do jogador.
 */
export function buildRules(source: string): RulesDocument {
  const start = source.search(/^# Parte I\b/m)
  const end = source.search(/^# Parte II\b/m)
  const part = source.slice(start < 0 ? 0 : start, end < 0 ? undefined : end)

  const toc: RulesTocEntry[] = []
  const bySection = new Map<string, string>()
  const used = new Map<string, number>()
  const marked = new Marked({
    renderer: {
      // Os outros blocos são quadros em texto, alinhados por coluna.
      code({ text, lang }) {
        return lang === 'mermaid' ? (renderDiagram(text) ?? false) : false
      },
      heading({ tokens, depth, text }) {
        const inner = this.parser.parseInline(tokens)
        if (depth !== 2 && depth !== 3)
          return `<h${depth}>${inner}</h${depth}>\n`
        const base = slugOf(text)
        const seen = used.get(base) ?? 0
        used.set(base, seen + 1)
        const id = seen === 0 ? base : `${base}-${seen}`
        toc.push({ id, depth, text })
        const number = /^(\d+(?:\.\d+)?)\.?\s/.exec(text)
        if (number !== null) bySection.set(number[1], id)
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`
      },
    },
  })
  // Só a tabela ou o quadro que exceder o texto rola; focável, para o teclado.
  const html = marked
    .parse(part, { async: false })
    .replaceAll(
      '<table>',
      '<div class="rules__table" role="region" aria-label="Tabela" tabindex="0"><table>',
    )
    .replaceAll('</table>', '</table></div>')
    .replaceAll('<pre>', '<pre role="region" aria-label="Quadro" tabindex="0">')
  return { html, toc, sectionId: (section) => bySection.get(section) ?? null }
}
