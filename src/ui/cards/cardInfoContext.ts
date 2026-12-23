import { createContext } from 'react'

export const CardInfoContext = createContext(false)

/** Na partida, as explicações não revelam os desfechos do evento (REQ-306). */
export const HideOutcomesContext = createContext(false)
