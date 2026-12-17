import type { Card } from '../../api/catalog'
import { termCatalog } from '../../ui/terms'
import type { EquipmentState } from '../../api/blacksmith'

/**
 * REQ-79 e REQ-264: principal da cópia e indicadores que diferem do
 * padrão. Exibição do estado recebido; nenhum cálculo.
 */
export function equipmentStateSuffix(
  state: EquipmentState | null | undefined,
  card?: Card,
): string {
  if (state == null) return ''
  const parts: string[] = []
  if (state.broken) parts.push('quebrado')
  if (state.repairMarks > 0) parts.push(`Reparado ×${state.repairMarks}`)
  if (state.enchantments.length > 0)
    parts.push(
      `encantamentos: ${state.enchantments
        .map(
          ({ enchantment, active }) =>
            `${enchantment.name}${active ? '' : ' (desligado)'}`,
        )
        .join(', ')}`,
    )
  if (card?.type === 'equipment') {
    const primary = card.modifiers[state.primaryModifierIndex]
    if (primary) parts.push(`Principal: ${termCatalog[primary.modifier].name}`)
  }
  if (state.realigned) parts.push('Realinhado')
  const refinement = state.refinement > 0 ? ` +${state.refinement}` : ''
  return refinement + parts.map((p) => `, ${p}`).join('')
}
