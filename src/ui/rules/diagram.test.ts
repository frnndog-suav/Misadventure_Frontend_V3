import { describe, expect, it } from 'vitest'
import readme from '../../../docs/README.md?raw'
import { renderDiagram } from './diagram'
import { buildRules } from './rulesDocument'

function draw(source: string): HTMLElement {
  const root = document.createElement('div')
  root.innerHTML = renderDiagram(source) ?? ''
  return root
}

/** Cada passo com o texto da caixa e as saídas, como se lê na tela. */
function steps(root: ParentNode) {
  return [...root.querySelectorAll('.flow__step')].map((step) => [
    step.querySelector(':scope > .flow__box')?.textContent,
    ...[
      ...step.querySelectorAll(
        ':scope > .flow__exits > li, :scope > .flow__next',
      ),
    ].map((exit) => exit.textContent),
  ])
}

describe('renderDiagram', () => {
  it('REQ-226: a sequência vira caixas ligadas por seta, com o rótulo dela (T-433)', () => {
    const root = draw(
      'flowchart LR\n  A[Um<br/>dois] --> B{Três?} -->|missão| C["(Quatro)"]',
    )
    expect(steps(root)).toEqual([
      ['Um dois', '↓'],
      ['Três?', '↓ missão'],
      ['(Quatro)'],
    ])
    expect(root.querySelector('[data-decision]')).toHaveTextContent('Três?')
  })

  it('REQ-226: a bifurcação lista cada saída com o destino, e a volta também (T-433)', () => {
    const root = draw(
      'flowchart TB\n  A[Início] --> B{Fugir?}\n  B -->|Sim| C[Fim]\n  B -->|Não| A\n  C --> C',
    )
    expect(steps(root)).toEqual([
      ['Início', '↓'],
      ['Fugir?', 'Sim → Fim', 'Não → Início'],
      ['Fim', '↻ repete'],
    ])
  })

  it('REQ-226: os grupos têm título, e uma seta pode levar a um grupo (T-433)', () => {
    const root = draw(
      'flowchart TB\n  subgraph JOGO["Em jogo"]\n    D[Deck] --> M[Mão] --> D\n  end\n  P[Pasta] <-->|Ajustar| JOGO\n  P -.-> D',
    )
    const group = root.querySelector('.flow__group')!
    expect(group.querySelector('.flow__title')).toHaveTextContent('Em jogo')
    expect(steps(group)).toEqual([
      ['Deck', '↓'],
      ['Mão', '→ Deck'],
    ])
    expect(steps(root).at(-1)).toEqual(['Pasta', 'Ajustar ↔ Em jogo', '⇢ Deck'])
  })

  it('REQ-226: o diagrama de estados usa o mesmo desenho (T-433)', () => {
    const root = draw(
      'stateDiagram-v2\n  [*] --> Normal: Vigor > 0\n  Normal --> Caído: vida 0',
    )
    expect(steps(root)).toEqual([
      ['Início', '↓ Vigor > 0'],
      ['Normal', '↓ vida 0'],
      ['Caído'],
    ])
  })

  it('REQ-226: a pizza vira barras proporcionais com o valor no texto (T-433)', () => {
    const root = draw(
      'pie title Build\n  "Força (15)" : 15\n  "Livres (45)" : 45',
    )
    expect(root).toHaveTextContent('Build')
    expect(root).toHaveTextContent('Força (15)')
    expect(
      [...root.querySelectorAll('progress')].map(({ value, max }) => [
        value,
        max,
      ]),
    ).toEqual([
      [15, 60],
      [45, 60],
    ])
  })

  it('REQ-226: escapa o texto e recusa o que não entende (T-433)', () => {
    expect(draw('flowchart LR\n  A["a & b > c"] --> B').innerHTML).toContain(
      'a &amp; b &gt; c',
    )
    expect(renderDiagram('gantt\n  title X')).toBeNull()
    expect(renderDiagram('flowchart LR\n  A ==> B')).toBeNull()
  })

  it('REQ-226: nenhum diagrama do README aparece como código (T-433)', () => {
    const part = readme.slice(
      readme.search(/^# Parte I\b/m),
      readme.search(/^# Parte II\b/m),
    )
    const root = document.createElement('div')
    root.innerHTML = buildRules(readme).html
    expect(root.querySelectorAll('.flow')).toHaveLength(
      part.match(/^```mermaid/gm)!.length,
    )
    expect(root.innerHTML).not.toMatch(
      /flowchart|stateDiagram|language-mermaid/,
    )
    for (const box of root.querySelectorAll('.flow__box'))
      expect(box.textContent).not.toMatch(/[[\]{}"|]|^$/)
  })
})
