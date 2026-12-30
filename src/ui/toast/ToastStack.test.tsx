import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HighlightedText } from './HighlightedText'
import { ToastStack as Stack, type ToastItem } from './ToastStack'
import { useToastMemory } from './useToastMemory'

type Props = Omit<Parameters<typeof Stack>[0], 'memory'>
/** A memória fica em quem usa a pilha, como na partida. */
function ToastStack({
  hidden = false,
  ...props
}: Props & { hidden?: boolean }) {
  const memory = useToastMemory()
  return hidden ? null : <Stack {...props} memory={memory} />
}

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

  it('REQ-348: o normal some em 3,5 s e o de atenção em 6 s', async () => {
    const { rerender } = render(<ToastStack main={item()} />)
    await wait(3400)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    await wait(200)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    rerender(<ToastStack main={item({ key: 'b', level: 'attention' })} />)
    await wait(5900)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    await wait(200)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('REQ-348: o tempo para com o foco no aviso e continua de onde parou', async () => {
    render(<ToastStack main={item()} />)
    await wait(2000)
    const close = screen.getByRole('button', { name: 'Fechar aviso' })
    fireEvent.focus(close)
    await wait(20000)
    expect(screen.getByRole('status')).toHaveTextContent('Ponto salvo.')
    fireEvent.blur(close)
    await wait(1300)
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

  it('REQ-348: remontar a pilha não traz de volta o que sumiu nem reinicia o tempo', async () => {
    const props = { main: item(), others: [item({ key: 'b', text: 'Outro.' })] }
    const { rerender } = render(<ToastStack {...props} />)
    fireEvent.click(screen.getAllByRole('button')[0]!)
    await wait(2000)
    rerender(<ToastStack {...props} hidden />)
    await wait(5000)
    rerender(<ToastStack {...props} />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getByText('Outro.')).toBeVisible()
    await wait(1600)
    expect(screen.queryByText('Outro.')).toBeNull()
  })

  it('REQ-348: o cortado pelo limite não aparece quando os outros somem', async () => {
    const others = ['x', 'y', 'z'].map((key) => item({ key, text: key }))
    render(<ToastStack main={null} others={others} />)
    await wait(3600)
    for (const { key } of others) expect(screen.queryByText(key)).toBeNull()
  })

  it('REQ-348: interações distintas com o mesmo texto aparecem as duas', () => {
    render(<ToastStack main={item()} others={[item({ key: 'b' })]} />)
    expect(screen.getAllByText('Ponto salvo.')).toHaveLength(2)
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
