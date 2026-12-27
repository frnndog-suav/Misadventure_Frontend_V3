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
  state: { message: string } | undefined
} {
  return {
    to: { pathname: homePathFrom(state), search: homeSearchFrom(state) },
    state: message === undefined ? undefined : { message },
  }
}
