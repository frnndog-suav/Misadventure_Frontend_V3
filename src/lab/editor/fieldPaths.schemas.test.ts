import { describe, expect, it } from 'vitest'
import {
  cardSchema,
  classDefinitionSchema,
  libraryAbilitySchema,
} from '../../api/catalog'
import { attributeSchema, modifierSchema } from '../../api/vocabulary'
import { termCatalog } from '../../ui/terms'
import { fieldPathLabel, hasFieldName, hasItemName } from './fieldPaths'

/** O que o percurso precisa da definição interna de um esquema Zod. */
interface Def {
  type: string
  shape?: Record<string, Node>
  element?: Node
  options?: Node[]
  innerType?: Node
  keyType?: { options?: string[] }
  valueType?: Node
  getter?: () => Node
  in?: Node
  out?: Node
}
interface Node {
  _zod: { def: unknown }
}

const defOf = (node: Node) => node._zod.def as Def

/** Todos os campos, e quais deles são listas, de um esquema do contrato. */
function collect(root: Node) {
  const fields = new Set<string>()
  const lists = new Set<string>()
  const seen = new Set<string>()
  const ids = new Map<Node, number>()

  function walk(node: Node, key: string) {
    if (!ids.has(node)) ids.set(node, ids.size)
    const visit = `${ids.get(node)}:${key}`
    if (seen.has(visit)) return
    seen.add(visit)
    const def = defOf(node)
    switch (def.type) {
      case 'object':
        for (const [name, child] of Object.entries(def.shape!)) {
          if (defOf(child).type === 'never') continue
          fields.add(name)
          walk(child, name)
        }
        break
      case 'array':
        if (!key) throw new Error('Lista sem nome de campo no esquema')
        lists.add(key)
        walk(def.element!, '')
        break
      case 'record':
        for (const name of def.keyType!.options!) fields.add(name)
        walk(def.valueType!, '')
        break
      case 'union':
        for (const option of def.options!) walk(option, key)
        break
      case 'optional':
      case 'nullable':
      case 'default':
      case 'prefault':
      case 'readonly':
      case 'catch':
      case 'nonoptional':
        walk(def.innerType!, key)
        break
      case 'pipe':
        walk(def.in!, key)
        walk(def.out!, key)
        break
      case 'lazy':
        walk(def.getter!(), key)
        break
      case 'string':
      case 'number':
      case 'int':
      case 'boolean':
      case 'enum':
      case 'literal':
      case 'null':
      case 'never':
      case 'transform':
        break
      default:
        throw new Error(`Tipo de esquema sem percurso: ${def.type}`)
    }
  }

  walk(root, '')
  return { fields: [...fields].sort(), lists: [...lists].sort() }
}

describe.each([
  ['carta', cardSchema],
  ['habilidade', libraryAbilitySchema],
  ['classe', classDefinitionSchema],
])('REQ-347: campos do esquema de %s', (_, schema) => {
  const { fields, lists } = collect(schema)

  it('REQ-347: todo campo tem nome em pt-BR', () => {
    expect(fields.filter((name) => !hasFieldName(name))).toEqual([])
  })

  it('REQ-347: toda lista tem o nome do item no singular', () => {
    expect(lists.filter((name) => !hasItemName(name))).toEqual([])
  })
})

describe('REQ-347: caminhos de efeito, requisito e custo', () => {
  it.each([
    ['effects.0.activation.0.info.0', 'Efeito 1 › Ativação 1 › Informação 1'],
    ['effects.0.activation.0.target', 'Efeito 1 › Ativação 1 › Alvo'],
    ['completion.requirement.0.hint', 'Conclusão › Requisito 1 › Dica'],
    ['effects.0.cost.0.amount', 'Efeito 1 › Custo 1 › Valor'],
  ])('REQ-347: %s → %s', (path, label) => {
    expect(fieldPathLabel(path)).toBe(label)
  })

  it('REQ-347: modificadores e atributos usam o nome do catálogo de termos', () => {
    for (const id of [...modifierSchema.options, ...attributeSchema.options]) {
      expect(fieldPathLabel(id)).toBe(termCatalog[id].name)
    }
  })
})
