import type { AttributeAffinity } from '../../api/catalog'

/** Texto de cada nível de afinidade (D-90). */
export const affinityText: Record<AttributeAffinity, string> = {
  essential: 'Essencial',
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
}
