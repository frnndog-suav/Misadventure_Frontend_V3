import type { PlayerState } from '../../api/parties'

type Hand = Pick<
  PlayerState,
  'handCopies' | 'attributeDiscardPileCount' | 'attributeDeckCount'
>

export type HandMove = {
  copyId: string
  /** Do deck à mão, da mão ao descarte, da mão ao deck. */
  kind: 'draw' | 'discard' | 'return'
}

/**
 * O que mudou de lugar entre dois estados recebidos (REQ-349). As saídas vão
 * para o descarte até o tanto que ele cresceu; o resto, para o deck se ele
 * cresceu. Carta que não foi para nenhuma das pilhas só some.
 */
export function handMoves(
  before: Hand,
  after: Hand,
  /** Cartas na área de pagamento do evento: ficam lá, sem voo (T-391). */
  held: ReadonlySet<string> = new Set(),
): HandMove[] {
  const had = new Set(before.handCopies.map(({ copyId }) => copyId))
  const has = new Set(after.handCopies.map(({ copyId }) => copyId))
  const gone = [...had].filter((id) => !has.has(id))
  const left = gone.filter((id) => !held.has(id))
  const thrown = Math.max(
    0,
    after.attributeDiscardPileCount -
      before.attributeDiscardPileCount -
      (gone.length - left.length),
  )
  const returned = after.attributeDeckCount > before.attributeDeckCount
  return [
    ...left.slice(0, thrown).map((copyId) => ({
      copyId,
      kind: 'discard' as const,
    })),
    ...(returned ? left.slice(thrown) : []).map((copyId) => ({
      copyId,
      kind: 'return' as const,
    })),
    ...[...has]
      .filter((id) => !had.has(id))
      .map((copyId) => ({ copyId, kind: 'draw' as const })),
  ]
}
