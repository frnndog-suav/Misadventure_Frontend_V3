import { createContext } from 'react'
import type { EnemyInfo } from '../../api/vocabulary'

export const CardInfoContext = createContext(false)

/** REQ-338: no lugar do que o jogador ainda não sabe do inimigo. */
export const hiddenEnemyInfo = 'Outras informações deste inimigo estão ocultas.'

/**
 * Na partida, as explicações não revelam os desfechos do evento (REQ-306) nem
 * as informações ocultas do inimigo (REQ-338).
 */
export const HideOutcomesContext = createContext(false)

/**
 * REQ-344: o que já foi revelado de cada inimigo, na ordem dos blocos da carta.
 * Fora de um combate, nada.
 */
export const RevealedEnemyInfoContext = createContext<
  readonly (readonly EnemyInfo[] | undefined)[]
>([])
