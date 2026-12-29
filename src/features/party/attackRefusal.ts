import { ApiError } from '../../api/http'

const outdated = 'O combate mudou. Escolha o ataque de novo.'

const reasons: ReadonlyMap<unknown, string> = new Map([
  ['boostCardNotInHand', 'Uma das cartas escolhidas não está mais na sua mão.'],
  [
    'boostCardNotEligible',
    'Uma das cartas escolhidas não pode ser usada no Reforço.',
  ],
  ['combatDecisionPending', 'O combate está esperando outra decisão.'],
  ['combatDecisionExpired', outdated],
  ['staleCombat', outdated],
  ['staleCombatTurn', outdated],
  ['combatTargetUnavailable', 'Este inimigo não pode ser atacado agora.'],
])

/**
 * Motivo da recusa do ataque básico e da prévia do Reforço (REQ-361), no lugar
 * da frase genérica. Motivo sem texto aqui mantém a mensagem do backend, mesmo
 * se o cliente não o conhecer (o erro original vem em `cause`). Falha sem
 * resposta do backend → `undefined`.
 */
export function attackRefusalText(error: Error): string | undefined {
  const refusal = error instanceof ApiError ? error : error.cause
  if (!(refusal instanceof ApiError)) return undefined
  const { details } = refusal
  const reason =
    typeof details === 'object' && details !== null && 'reason' in details
      ? details.reason
      : undefined
  return reasons.get(reason) ?? refusal.message
}
