import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HighlightedText } from './HighlightedText'
import { ToastStack, type ToastItem } from './ToastStack'

const item = (patch: Partial<ToastItem> = {}): ToastItem => ({
  key: 'a',
  level: 'normal',
  text: 'Ponto salvo.',
  ...patch,
})
const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

describe('REQ-348: avisos em toast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('REQ-348: o normal some em 5 s e o de atenção em 9 s', async () => {
    const { rerender } = render(<ToastStack main={item()} />)
    await wait(4900)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    await wait(200)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    rerender(<ToastStack main={item({ key: 'b', level: 'attention' })} />)
    await wait(8900)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    await wait(200)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('REQ-348: o tempo para com o foco no aviso e continua de onde parou', async () => {
    render(<ToastStack main={item()} />)
    await wait(3000)
    const close = screen.getByRole('button', { name: 'Fechar aviso' })
    fireEvent.focus(close)
    await wait(20000)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    fireEvent.blur(close)
    await wait(1800)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    await wait(400)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('REQ-348: "Fechar aviso" fecha, e a mesma chave não reabre', async () => {
    const { rerender } = render(<ToastStack main={item()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))
    await wait(0)
    rerender(<ToastStack main={item()} />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    rerender(<ToastStack main={item({ key: 'b' })} />)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
  })

  it('REQ-348: ação em andamento não some nem fecha', async () => {
    render(<ToastStack main={item({ sticky: true })} />)
    await wait(60000)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('REQ-348: no máximo três à vista', () => {
    const { container } = render(
      <ToastStack
        main={item()}
        others={['x', 'y', 'z'].map((key) => item({ key, text: key }))}
      />,
    )
    expect(container.querySelectorAll('.toast')).toHaveLength(3)
    expect(screen.queryByText('x')).toBeNull()
  })

  it('REQ-348: nomes e números ficam em destaque, sem mudar o texto', () => {
    const { container } = render(
      <p>
        <HighlightedText
          text="Ana (host) recuperou: vida 7/22 em Vila Alta."
          names={['Vila', 'Vila Alta', 'Ana (host)', '']}
        />
      </p>,
    )
    expect(container).toHaveTextContent(
      'Ana (host) recuperou: vida 7/22 em Vila Alta.',
    )
    expect(
      [...container.querySelectorAll('strong')].map((e) => e.textContent),
    ).toEqual(['Ana (host)', '7/22', 'Vila Alta'])
  })
})
