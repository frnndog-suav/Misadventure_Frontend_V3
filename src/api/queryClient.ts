import { QueryClient } from '@tanstack/react-query'

/**
 * Cliente do TanStack Query (estado do servidor e cache, spec 3.2). Padrão do
 * REQ-216: sem consulta ao focar a janela e dado sem refazer ao remontar
 * (`staleTime` infinito); só mudam o que uma mutação invalida ou grava. Quem
 * muda sozinho no servidor declara `staleTime: 0` na própria consulta.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { refetchOnWindowFocus: false, staleTime: Infinity },
    },
  })
}

export const queryClient = createQueryClient()
