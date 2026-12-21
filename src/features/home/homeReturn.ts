/**
 * Volta de `/grupo/:partyId` a `/` com a mesma consulta de "Seus jogos"
 * (REQ-283): o "Continuar" guarda a query no `state` da navegação.
 */
export function homeReturnState(search: string): { homeSearch: string } {
  return { homeSearch: search }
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

export function homeReturnTo(
  state: unknown,
  message?: string,
): {
  to: { pathname: '/'; search: string }
  state: { message: string } | undefined
} {
  return {
    to: { pathname: '/', search: homeSearchFrom(state) },
    state: message === undefined ? undefined : { message },
  }
}
