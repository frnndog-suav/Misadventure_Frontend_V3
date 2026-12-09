import { describe, expect, it } from 'vitest'
import { fieldIssueLines, fieldPathLabel } from './fieldPaths'

describe('REQ-229: nome legível do caminho de um campo', () => {
  it.each([
    ['name', 'Nome'],
    ['slug', 'Identificador'],
    ['refinement.maxLevel', 'Refino › Nível máximo'],
    ['refinement.materials.0.cardId', 'Refino › Material 1 › Carta'],
    ['refinement.materials.2.quantity', 'Refino › Material 3 › Quantidade'],
    ['enchantment.slots.1.type', 'Encantamento › Slot 2 › Tipo'],
    ['modifiers.1.value', 'Modificador 2 › Valor'],
    ['abilities.0.cost', 'Habilidade 1 › Custo'],
    ['requirements.0.text', 'Requisito 1 › Texto'],
    ['goodOutcome.text', 'Coisa boa › Texto'],
    ['attributes', 'Atributos'],
  ])('%s → %s', (path, label) => {
    expect(fieldPathLabel(path)).toBe(label)
  })

  it('REQ-229: caminho desconhecido vira texto legível, sem pontos nem camelCase', () => {
    expect(fieldPathLabel('someStrange.field.3.innerValue')).toBe(
      'Some strange › Field 4 › Inner value',
    )
  })

  it('REQ-229: caminho vazio (o corpo inteiro) não tem nome', () => {
    expect(fieldPathLabel('')).toBe('')
  })
})

describe('REQ-229: linhas do detalhe do toast', () => {
  it('REQ-229: lista cada campo com o nome em pt-BR e a mensagem', () => {
    expect(
      fieldIssueLines({
        fields: [
          {
            path: 'refinement.materials.0.cardId',
            message: 'Carta inexistente.',
          },
          { path: '', message: 'Envie um objeto JSON.' },
          { path: 'name', message: 'Informe o nome.' },
        ],
      }),
    ).toEqual([
      'Refino › Material 1 › Carta: Carta inexistente.',
      'Envie um objeto JSON.',
      'Nome: Informe o nome.',
    ])
  })

  it.each([
    [undefined],
    ['texto'],
    [{ fields: 'x' }],
    [{ fields: [] }],
    [{ fields: [{ field: 'a', reason: 'b' }] }],
  ])(
    'REQ-229: details sem fields de conteúdo (%j) não gera linhas',
    (value) => {
      expect(fieldIssueLines(value)).toEqual([])
    },
  )
})
