import { createContext } from 'react'

export const CardInfoContext = createContext(false)

/** REQ-338: no lugar do que o jogador ainda não sabe do inimigo. */
export const hiddenEnemyInfo = 'Outras informações deste inimigo estão ocultas.'

/**
 * Na partida, as explicações não revelam os desfechos do evento (REQ-306) nem
 * as informações ocultas do inimigo (REQ-338).
 */
export const HideOutcomesContext = createContext(false)
