/**
 * Diagramas do README como caixas e setas em HTML (REQ-226, D-209). Lê só a
 * notação que o README usa: fluxo, estados e pizza.
 */

type Edge = { from: string; to: string; label: string; arrow: string }
type Step = { id: string; text: string; decision: boolean; group?: string }

const arrows: Record<string, { sign: string; name: string }> = {
  '-->': { sign: '→', name: 'leva a' },
  '<-->': { sign: '↔', name: 'ida e volta com' },
  '-.->': { sign: '⇢', name: 'não chega a' },
}

const link = /\s*(<-->|-->|-\.->)(?:\|([^|]*)\|)?\s*/
const nodeSyntax =
  /^([\p{L}\d_]+)(?:\[\((.+)\)\]|\["(.+)"\]|\[(.+)\]|\{"(.+)"\}|\{(.+)\})?$/u

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/**
 * O README usa só `<br/>` e `<i>` nos rótulos. A caixa mantém a quebra; onde o
 * texto é citado em linha, `inline` a tira.
 */
const plain = (label: string) =>
  escapeHtml(
    label
      .replaceAll(/\s*<br\s*\/?>\s*/g, '\n')
      .replaceAll(/<\/?i>/g, '')
      .trim(),
  ).replaceAll('\n', ' <br>')

const inline = (text: string) => text.replaceAll('<br>', '')

const arrow = (sign: string, name: string) =>
  `<span role="img" aria-label="${name}">${sign}</span>`

/** `null` = notação desconhecida; quem chama mostra o texto original. */
export function renderDiagram(source: string): string | null {
  const [head = '', ...lines] = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  if (head.startsWith('pie title ')) return pie(head.slice(10), lines)
  if (head === 'stateDiagram-v2') return states(lines)
  if (/^flowchart (LR|TB)$/.test(head)) return flow(lines)
  return null
}

function pie(title: string, lines: string[]): string | null {
  const slices = lines.map((line) => /^"(.+)" : (\d+)$/.exec(line))
  if (slices.some((slice) => slice === null)) return null
  const total = slices.reduce((sum, slice) => sum + Number(slice![2]), 0)
  const rows = slices.map(
    (slice) =>
      `<li>${plain(slice![1])}<progress aria-hidden="true" max="${total}" value="${slice![2]}"></progress></li>`,
  )
  return `<div class="flow"><p class="flow__title">${plain(title)}</p><ul class="flow__bars">${rows.join('')}</ul></div>\n`
}

function states(lines: string[]): string | null {
  const steps = new Map<string, Step>()
  const edges: Edge[] = []
  for (const line of lines) {
    const match = /^(\S+) --> ([^\s:]+)(?:: (.+))?$/.exec(line)
    if (match === null) return null
    const [, from, to, label = ''] = match
    for (const id of [from, to])
      steps.set(id, {
        id,
        text: id === '[*]' ? 'Início' : plain(id),
        decision: false,
      })
    edges.push({ from, to, label: plain(label), arrow: '-->' })
  }
  return render(steps, new Map(), edges)
}

function flow(lines: string[]): string | null {
  const steps = new Map<string, Step>()
  const groups = new Map<string, string>()
  const edges: Edge[] = []
  let group: string | undefined
  for (const line of lines) {
    const opening = /^subgraph (\w+)\["(.+)"\]$/.exec(line)
    if (opening !== null) {
      group = opening[1]
      groups.set(group, plain(opening[2]))
      continue
    }
    if (line === 'end') {
      group = undefined
      continue
    }
    // Nó, seta, rótulo, nó, seta, rótulo, nó…
    const parts = line.split(link)
    let from: string | undefined
    for (let index = 0; index < parts.length; index += 3) {
      const node = nodeSyntax.exec(parts[index])
      if (node === null) return null
      const [, id, ...shapes] = node
      const label = shapes.find((shape) => shape !== undefined)
      const known = steps.get(id)
      if (!groups.has(id) && (known === undefined || label !== undefined))
        steps.set(id, {
          id,
          text: plain(label ?? id),
          decision: shapes[3] !== undefined || shapes[4] !== undefined,
          group: known?.group ?? group,
        })
      if (from !== undefined)
        edges.push({
          from,
          to: id,
          label: plain(parts[index - 1] ?? ''),
          arrow: parts[index - 2],
        })
      from = id
    }
  }
  return render(steps, groups, edges)
}

function render(
  steps: Map<string, Step>,
  groups: Map<string, string>,
  edges: Edge[],
): string {
  const textOf = (id: string) =>
    inline(groups.get(id) ?? steps.get(id)?.text ?? id)

  /** Passos na ordem em que o README os cita; a seta só liga vizinhos. */
  function list(items: Step[]): string {
    const rows = items.map((step, index) => {
      const exits = edges.filter(({ from }) => from === step.id)
      const [first] = exits
      const next =
        exits.length === 1 &&
        first.arrow === '-->' &&
        first.to === items[index + 1]?.id
      const box = `<span class="flow__box"${step.decision ? ' data-decision' : ''}>${step.text}</span>`
      if (next)
        return `<li class="flow__step">${box}<span class="flow__next">${arrow('↓', 'depois')}${first.label && ` ${inline(first.label)}`}</span></li>`
      const targets = exits.map(({ to, label, arrow: kind }) => {
        const { sign, name } = arrows[kind]
        const target =
          to === step.id
            ? `${arrow('↻', 'volta')} repete`
            : `${arrow(sign, name)} ${textOf(to)}`
        return `<li>${label && `<strong>${inline(label)}</strong> `}${target}</li>`
      })
      return `<li class="flow__step">${box}${targets.length > 0 ? `<ul class="flow__exits">${targets.join('')}</ul>` : ''}</li>`
    })
    return `<ol class="flow__steps">${rows.join('')}</ol>`
  }

  const all = [...steps.values()]
  const blocks = [...groups].map(
    ([id, title]) =>
      `<div class="flow__group"><p class="flow__title">${title}</p>${list(all.filter((step) => step.group === id))}</div>`,
  )
  const loose = all.filter((step) => step.group === undefined)
  if (loose.length > 0) blocks.push(list(loose))
  return `<div class="flow">${blocks.join('')}</div>\n`
}
