import type { ClassDefinition } from '../../api/catalog'
import type { ClassTechnique } from '../../api/parties'

/** Quantidade de cartas do custo da Técnica (REQ-362). */
export const cardCount = (count: number): string =>
  `${count} ${count === 1 ? 'carta' : 'cartas'}`

/** Nome da Técnica; repetido entre as classes ativas, leva o da classe (REQ-362). */
export function techniqueLabel(
  { name, playerClass }: ClassTechnique,
  techniques: readonly ClassTechnique[],
  classes: readonly ClassDefinition[],
): string {
  if (techniques.filter((other) => other.name === name).length < 2) return name
  return `${name} (${classes.find((c) => c.playerClass === playerClass)?.name ?? '…'})`
}
