import { describe, expect, it } from 'vitest'
import editorCss from './EditorPage.css?raw'

it('REQ-236: as tabelas de habilidades e efeitos preenchem o espaço do formulário', () => {
  expect(editorCss).toMatch(
    /\.lab-card-fields\s+\.list-table\s+table:is\(\s*\[aria-label\^='Habilidades'\],\s*\[aria-label='Efeitos'\][^)]*\)\s*\{[^}]*min-inline-size:\s*100%/,
  )
})

describe('"?" de ajuda no Editor', () => {
  it('REQ-228: o estilo geral dos botões do Editor não espreme a imagem do "?"', () => {
    expect(editorCss).toMatch(
      /\.lab-editor button\.help-badge\s*\{[^}]*padding:\s*0[^}]*border:\s*0/,
    )
  })
})
