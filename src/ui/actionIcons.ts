// Ícones de ação de efeito (REQ-247, D-136). Imagens do autor em
// src/assets/actions/ (originais em assets-src/actions/). Só aparecem dentro
// de efeitos, onde o tooltip é o texto do efeito; por isso não têm ajuda própria.
import attributeSelect from '../assets/actions/attribute-select.webp'
import discard from '../assets/actions/discard.webp'

export const actionIconCatalog = {
  discard: { name: 'Descarte', icon: discard },
  attributeSelect: { name: 'Seleção de atributo', icon: attributeSelect },
} as const satisfies Record<string, { name: string; icon: string }>

export type ActionIconId = keyof typeof actionIconCatalog
