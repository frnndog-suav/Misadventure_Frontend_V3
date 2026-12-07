import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardFrame, type CardFrameProps } from './CardFrame'

const base: CardFrameProps = {
  title: 'Cajado Rúnico',
  subtitle: 'Arma · cajado',
  rarity: 'rare',
  peak: 0,
  imageUrl: null,
}

afterEach(() => vi.restoreAllMocks())

function mockWidths(text: number, viewport: number) {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(text)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
    viewport,
  )
}

describe('CardFrame (D-84)', () => {
  it('REQ-196: cabeçalho só com título e sub-linha; raridade em losangos', () => {
    render(<CardFrame {...base} />)
    const card = screen.getByRole('article', { name: /Cajado Rúnico/ })
    expect(
      within(card).getByRole('heading', { name: 'Cajado Rúnico' }),
    ).toBeVisible()
    expect(card).toHaveTextContent('Arma · cajado')
    expect(card).toHaveTextContent('RARA ◆◆◆')
    expect(card).toHaveAttribute('data-rarity', 'rare')
    expect(card.querySelector('.ma-peak-badge')).toBeNull()
    expect(card.querySelector('footer')).toBeNull()
  })

  it.each([
    ['common', 'COMUM ◆'],
    ['uncommon', 'INCOMUM ◆◆'],
    ['rare', 'RARA ◆◆◆'],
    ['epic', 'ÉPICA ◆◆◆◆'],
    ['legendary', 'LENDÁRIA ◆◆◆◆◆'],
  ] as const)('REQ-196: raridade %s mostra %s', (rarity, text) => {
    render(<CardFrame {...base} rarity={rarity} />)
    expect(screen.getByText(text)).toBeVisible()
  })

  it('REQ-196: sem raridade, nada de losangos', () => {
    render(<CardFrame {...base} rarity={undefined} />)
    expect(screen.getByRole('article').textContent).not.toContain('◆')
  })

  it('REQ-196: "PICO {n}" só quando o Pico exigido é maior que 0', () => {
    const { rerender } = render(<CardFrame {...base} peak={30} />)
    expect(screen.getByText('PICO 30')).toBeVisible()
    rerender(<CardFrame {...base} peak={0} />)
    expect(screen.queryByText(/PICO/)).toBeNull()
  })

  it('REQ-196: sem modificadores, efeito nem flavor, a janela de vidro não aparece', () => {
    render(<CardFrame {...base} />)
    expect(
      screen.getByRole('article').querySelector('.ma-lower-third'),
    ).toBeNull()
  })

  it('REQ-196: com texto, a janela aparece com rolagem própria e os três campos', () => {
    render(
      <CardFrame
        {...base}
        modifiersLine="+2 Ataque"
        effectText={'Linha 1\nLinha 2'}
        flavorText="Uma frase."
      />,
    )
    const card = screen.getByRole('article')
    expect(card.querySelector('.ma-lower-third .ma-scroll-area')).not.toBeNull()
    expect(within(card).getByText('+2 Ataque')).toBeVisible()
    expect(card).toHaveTextContent('Linha 1')
    expect(within(card).getByText('Uma frase.')).toBeVisible()
  })

  it('REQ-196: a janela aparece mesmo só com o flavor text', () => {
    render(<CardFrame {...base} flavorText="Só uma frase." />)
    expect(
      screen.getByRole('article').querySelector('.ma-lower-third'),
    ).not.toBeNull()
  })

  it('REQ-196: setas de zona só nas bordas indicadas', () => {
    render(
      <CardFrame
        {...base}
        zoneArrows={{ top: true, right: false, bottom: true, left: false }}
      />,
    )
    const card = screen.getByRole('article')
    expect(card.querySelector('.ma-zone-arrow--top')).not.toBeNull()
    expect(card.querySelector('.ma-zone-arrow--bottom')).not.toBeNull()
    expect(card.querySelector('.ma-zone-arrow--left')).toBeNull()
    expect(card.querySelector('.ma-zone-arrow--right')).toBeNull()
  })

  it('REQ-196: sem setas informadas, nenhuma seta aparece', () => {
    render(<CardFrame {...base} />)
    expect(
      screen.getByRole('article').querySelector('.ma-zone-arrow'),
    ).toBeNull()
  })

  it('REQ-196: a arte usa pixelização; sem URL, a arte padrão "?" (REQ-155)', () => {
    render(<CardFrame {...base} />)
    const art = screen.getByRole('article').querySelector('img.ma-art-image')
    expect(art).not.toBeNull()
    expect(art).toHaveAttribute('alt', '')
  })

  it('REQ-196: com imageUrl, a arte vem dela', () => {
    render(<CardFrame {...base} imageUrl="/img/x.png" />)
    expect(
      screen.getByRole('article').querySelector('img.ma-art-image'),
    ).toHaveAttribute('src', '/img/x.png')
  })

  it('REQ-196: o carrossel do título começa ao passar o cursor quando o texto não cabe e para ao sair', () => {
    mockWidths(300, 100)
    render(<CardFrame {...base} />)
    const viewport = screen
      .getByRole('article')
      .querySelector('.ma-title-viewport') as HTMLElement
    expect(viewport).not.toHaveClass('is-sliding')
    fireEvent.pointerEnter(viewport)
    expect(viewport).toHaveClass('is-sliding')
    fireEvent.pointerLeave(viewport)
    expect(viewport).not.toHaveClass('is-sliding')
  })

  it('REQ-196: o carrossel não começa quando o texto cabe', () => {
    mockWidths(80, 100)
    render(<CardFrame {...base} />)
    const viewport = screen
      .getByRole('article')
      .querySelector('.ma-subtitle-viewport') as HTMLElement
    fireEvent.pointerEnter(viewport)
    expect(viewport).not.toHaveClass('is-sliding')
  })

  it('REQ-196: com movimento reduzido, o carrossel não desliza e o texto completo está no nome acessível', () => {
    mockWidths(300, 100)
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    )
    render(<CardFrame {...base} />)
    const card = screen.getByRole('article', {
      name: 'Cajado Rúnico. Arma · cajado',
    })
    const viewport = card.querySelector('.ma-title-viewport') as HTMLElement
    fireEvent.pointerEnter(viewport)
    expect(viewport).not.toHaveClass('is-sliding')
  })

  it('REQ-196: partículas só nas raridades épica e lendária', () => {
    const { rerender } = render(<CardFrame {...base} rarity="rare" />)
    expect(screen.getByRole('article').querySelector('canvas')).toBeNull()
    rerender(<CardFrame {...base} rarity="epic" />)
    expect(screen.getByRole('article').querySelector('canvas')).not.toBeNull()
    rerender(<CardFrame {...base} rarity="legendary" />)
    expect(screen.getByRole('article').querySelector('canvas')).not.toBeNull()
  })

  it('REQ-196: as partículas animam e, com movimento reduzido, não rodam', () => {
    const context = { clearRect: () => {}, fillRect: () => {}, fillStyle: '' }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    )
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(() => 1)
    const { unmount } = render(<CardFrame {...base} rarity="epic" />)
    expect(raf).toHaveBeenCalled()
    unmount()
    raf.mockClear()
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: true,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    )
    render(<CardFrame {...base} rarity="legendary" />)
    expect(raf).not.toHaveBeenCalled()
  })
})
