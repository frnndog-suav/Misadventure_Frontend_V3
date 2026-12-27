import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/http'
import { sendPlayTime } from '../../api/parties'
import { usePlayTime } from './usePlayTime'

vi.mock('../../api/parties', () => ({ sendPlayTime: vi.fn() }))

const send = vi.mocked(sendPlayTime)
const states = () => send.mock.calls.map(([, state]) => state)

function setVisibility(value: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => value,
  })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

async function elapse(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms))
}

function play(opening: number | null = 1, counting = true) {
  return renderHook(
    (props: { opening: number | null; counting: boolean }) =>
      usePlayTime('party-1', props.opening, props.counting),
    { initialProps: { opening, counting } },
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  send.mockReset()
  send.mockResolvedValue(undefined)
  setVisibility('visible')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('REQ-318: contar o tempo da partida', () => {
  it('REQ-318: envia "active" na hora e a cada 30 s', async () => {
    play()
    expect(send).toHaveBeenCalledExactlyOnceWith('party-1', 'active')
    await elapse(29_999)
    expect(states()).toEqual(['active'])
    await elapse(1)
    await elapse(30_000)
    expect(states()).toEqual(['active', 'active', 'active'])
  })

  it('REQ-318: sem abertura aceita não envia; reabrir envia na hora e recomeça os 30 s', async () => {
    const view = play(null)
    await elapse(60_000)
    expect(send).not.toHaveBeenCalled()
    view.rerender({ opening: 1, counting: true })
    await elapse(20_000)
    view.rerender({ opening: null, counting: true })
    await elapse(60_000)
    expect(states()).toEqual(['active'])
    view.rerender({ opening: 2, counting: true })
    expect(states()).toEqual(['active', 'active'])
    await elapse(29_999)
    expect(states()).toHaveLength(2)
    await elapse(1)
    expect(states()).toHaveLength(3)
  })

  it('REQ-318: página oculta envia "paused" uma vez e para; visível recomeça', async () => {
    play()
    setVisibility('hidden')
    setVisibility('hidden')
    await elapse(90_000)
    expect(states()).toEqual(['active', 'paused'])
    setVisibility('visible')
    expect(states()).toEqual(['active', 'paused', 'active'])
  })

  it('REQ-318: aberta com a página oculta, só avisa quando ela fica visível', () => {
    setVisibility('hidden')
    const view = play()
    expect(send).not.toHaveBeenCalled()
    setVisibility('visible')
    expect(states()).toEqual(['active'])
    view.unmount()
  })

  it('REQ-318: sair da tela envia "paused" uma vez; já oculta, não repete', async () => {
    const view = play()
    view.unmount()
    await elapse(60_000)
    expect(states()).toEqual(['active', 'paused'])
    send.mockClear()

    const hidden = play()
    setVisibility('hidden')
    hidden.unmount()
    expect(states()).toEqual(['active', 'paused'])
  })

  it('REQ-318: com o painel de conclusão aberto nada é enviado, nem ao sair', async () => {
    const view = play()
    view.rerender({ opening: 1, counting: false })
    await elapse(90_000)
    setVisibility('hidden')
    setVisibility('visible')
    expect(states()).toEqual(['active'])
    view.rerender({ opening: 1, counting: true })
    expect(states()).toEqual(['active', 'active'])
    view.rerender({ opening: 1, counting: false })
    view.unmount()
    expect(states()).toEqual(['active', 'active'])
  })

  it('REQ-318: falha de rede não para os avisos', async () => {
    send.mockRejectedValue(new TypeError('Failed to fetch'))
    play()
    await elapse(30_000)
    expect(states()).toEqual(['active', 'active'])
  })

  it('REQ-318: um 409 atrasado da abertura anterior não afeta a nova', async () => {
    let refuse: (error: Error) => void = () => {}
    send.mockReturnValueOnce(
      new Promise((_, reject) => {
        refuse = reject
      }),
    )
    const view = play()
    view.rerender({ opening: 2, counting: true })
    refuse(new ApiError('X', 'x', undefined, 409))
    await elapse(30_000)
    expect(states()).toEqual(['active', 'active', 'active'])
    view.unmount()
    expect(states()).toEqual(['active', 'active', 'active', 'paused'])
  })

  it.each([404, 409])(
    'REQ-318: depois de %i os avisos param até a sessão abrir de novo',
    async (status) => {
      send.mockRejectedValueOnce(new ApiError('X', 'x', undefined, status))
      const view = play()
      await elapse(90_000)
      setVisibility('hidden')
      setVisibility('visible')
      view.rerender({ opening: 1, counting: false })
      view.rerender({ opening: 1, counting: true })
      expect(states()).toEqual(['active'])
      view.rerender({ opening: 2, counting: true })
      expect(states()).toEqual(['active', 'active'])
      view.unmount()
      expect(states()).toEqual(['active', 'active', 'paused'])
    },
  )
})
