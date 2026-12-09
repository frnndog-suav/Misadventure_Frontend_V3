import { describe, expect, it } from 'vitest'
import editorCss from './EditorPage.css?raw'

describe('"?" de ajuda no Editor', () => {
  it('REQ-228: o estilo geral dos botões do Editor não espreme a imagem do "?"', () => {
    expect(editorCss).toMatch(
      /\.lab-editor button\.help-badge\s*\{[^}]*padding:\s*0[^}]*border:\s*0/,
    )
  })
})
