/** Estado da navegação que deixa os saves abertos (T-420 e T-424). */
export const savesState = { saves: true }

/** Mensagem deixada por outra tela ao voltar (D-37). */
export function messageFrom(state: unknown): string {
  return typeof state === 'object' &&
    state !== null &&
    'message' in state &&
    typeof state.message === 'string'
    ? state.message
    : ''
}

/**
 * Volta de `/grupo/:partyId` à tela de onde se saiu, com a mesma consulta dos
 * saves (REQ-283 e REQ-317): o "Continuar" guarda as duas no `state` da
 * navegação. Sem elas (URL direta, grupo novo), a volta é para `/`.
 */
type HomePath = '/' | '/jogar/campanha'

export function homeReturnState(
  search: string,
  path = '/',
): { homeSearch: string; homePath: string } {
  return { homeSearch: search, homePath: path }
}

function homeSearchFrom(state: unknown): string {
  return typeof state === 'object' &&
    state !== null &&
    'homeSearch' in state &&
    typeof state.homeSearch === 'string' &&
    state.homeSearch.startsWith('?')
    ? state.homeSearch
    : ''
}

function homePathFrom(state: unknown): HomePath {
  return typeof state === 'object' &&
    state !== null &&
    'homePath' in state &&
    state.homePath === '/jogar/campanha'
    ? state.homePath
    : '/'
}

export function homeReturnTo(
  state: unknown,
  message?: string,
): {
  to: { pathname: HomePath; search: string }
  state: { message?: string; saves?: boolean } | undefined
} {
  // Quem saiu pelo "Continuar" reencontra os saves abertos.
  const fromSaves =
    typeof state === 'object' && state !== null && 'homePath' in state
  return {
    to: { pathname: homePathFrom(state), search: homeSearchFrom(state) },
    state:
      message === undefined && !fromSaves
        ? undefined
        : {
            ...(fromSaves && savesState),
            ...(message !== undefined && { message }),
          },
  }
}
