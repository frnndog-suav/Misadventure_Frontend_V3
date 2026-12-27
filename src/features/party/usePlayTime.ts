import { useEffect, useRef } from 'react'
import { ApiError } from '../../api/http'
import { sendPlayTime, type PlayTimeState } from '../../api/parties'

const intervalMs = 30_000

/**
 * Avisos de tempo da partida (REQ-318); o backend faz a conta.
 * `opening` identifica a última abertura de sessão aceita (`null` enquanto não
 * há) e `counting` é falso com o painel de conclusão aberto ou fora da sessão:
 * nos dois casos os avisos param sem `paused`.
 */
export function usePlayTime(
  partyId: string,
  opening: number | null,
  counting: boolean,
): void {
  /* Há um `active` enviado ainda sem `paused`. */
  const running = useRef(false)
  const refused = useRef<number | null>(null)

  /* Sair da tela. Fica antes do efeito abaixo: as limpezas rodam na ordem de
     declaração, e a de baixo não deve enviar `paused` quando só as
     dependências mudam. */
  useEffect(
    () => () => {
      if (!running.current) return
      running.current = false
      void sendPlayTime(partyId, 'paused').catch(() => {})
    },
    [partyId],
  )

  useEffect(() => {
    if (opening === null || !counting || refused.current === opening) {
      running.current = false
      return
    }
    let timer: ReturnType<typeof setInterval> | undefined
    let live = true

    function send(state: PlayTimeState): void {
      sendPlayTime(partyId, state).catch((error: unknown) => {
        // As outras falhas são silenciosas: o próximo aviso segue no horário.
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 409)
        ) {
          // Uma recusa atrasada não desliga os avisos da abertura seguinte.
          if (!live) return
          refused.current = opening
          running.current = false
          clearInterval(timer)
        }
      })
    }
    function start(): void {
      clearInterval(timer)
      running.current = true
      send('active')
      timer = setInterval(() => send('active'), intervalMs)
    }
    function onVisibilityChange(): void {
      if (refused.current === opening) return
      if (document.visibilityState === 'visible') start()
      else if (running.current) {
        running.current = false
        clearInterval(timer)
        send('paused')
      }
    }

    if (document.visibilityState === 'visible') start()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      live = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [partyId, opening, counting])
}
