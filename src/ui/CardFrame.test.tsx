import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardFrame, type CardFrameProps } from './CardFrame'
import css from './CardFrame.css?raw'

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
  it.each([
    'consumable',
    'material',
    'relic',
    'tool',
    'treasure',
    'document',
    'booster',
    'special',
    'mount',
  ] as const)(
    'REQ-242: mantém o fundo %s sob a arte e após falha de carga',
    (artBackground) => {
      const { container } = render(
        <CardFrame
          {...base}
          artBackground={artBackground}
          imageUrl="/arte.webp"
        />,
      )
      const background = container.querySelector('.ma-item-background')
      const art = container.querySelector('img[src="/arte.webp"]')
      expect(background).toHaveAttribute(
        'src',
        expect.stringContaining(`${artBackground}.webp`),
      )
      expect(background?.nextElementSibling).toBe(art)
      expect(art).toHaveClass('ma-item-art')
      fireEvent.error(art!)
      expect(container.querySelector('.ma-item-background')).toBe(background)
      expect(container.querySelector('.ma-art-image--pending')).toBeNull()
    },
  )

  it('REQ-242: centraliza a arte inteira sobre o fundo da categoria', () => {
    expect(css).toMatch(
      /\.ma-item-art\s*\{[^}]*object-fit: contain[^}]*object-position: center/,
    )
  })

  it('REQ-235: mostra o tipo como ícone com tooltip acessível antes do título', async () => {
    render(<CardFrame {...base} cardType="equipment" />)
    const icon = screen.getByRole('img', { name: 'Equipamento' })
    expect(icon.querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('equipment.webp'),
    )
    expect(icon.nextElementSibling).toHaveTextContent(base.title)
    fireEvent.focus(icon)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Equipamento')
  })
  it('REQ-261: no evento de combate o subtítulo não tem tooltip nem foco; o ícone de tipo mantém a ajuda', async () => {
    render(
      <CardFrame
        {...base}
        cardType="combatEvent"
        subtitle="Matriarca da Caldeira · Elite"
      />,
    )
    const subtitle = document.querySelector('.ma-category-label')
    expect(subtitle).not.toBeNull()
    expect(subtitle).not.toHaveAttribute('tabindex')
    fireEvent.mouseEnter(subtitle!)
    fireEvent.focus(subtitle!)
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.focus(screen.getByRole('img', { name: 'Evento de combate' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Encontro de combate com inimigos, recompensas e condições próprias.',
    )
  })

  it('REQ-261: nas demais cartas o subtítulo mantém o tooltip da categoria', async () => {
    render(<CardFrame {...base} cardType="equipment" />)
    const subtitle = document.querySelector('.ma-category-label')
    fireEvent.focus(subtitle!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'O tipo de equipamento indica qual espaço ele ocupa ao ser equipado.',
    )
  })

  it('REQ-196: cabeçalho só com título e sub-linha; raridade em losangos', () => {
    render(<CardFrame {...base} />)
    const card = screen.getByRole('article', { name: /Cajado Rúnico/ })
    expect(
      within(card).getByRole('heading', { name: 'Cajado Rúnico' }),
    ).toBeVisible()
    expect(card).toHaveTextContent('Arma · cajado')
    expect(card).toHaveTextContent('◆◆◆')
    expect(card).not.toHaveTextContent('RARA')
    expect(card).toHaveAttribute('data-rarity', 'rare')
    expect(card.querySelector('.ma-peak-badge')).toBeNull()
    expect(card.querySelector('footer')).toBeNull()
  })

  it.each([
    ['common', '◆', 'Comum'],
    ['uncommon', '◆◆', 'Incomum'],
    ['rare', '◆◆◆', 'Rara'],
    ['epic', '◆◆◆◆', 'Épica'],
    ['legendary', '◆◆◆◆◆', 'Lendária'],
  ] as const)(
    'REQ-220: raridade %s mostra só %s, com o nome no nome acessível e no tooltip',
    async (rarity, pips, name) => {
      render(<CardFrame {...base} rarity={rarity} />)
      const pipsEl = screen.getByRole('img', { name: `Raridade: ${name}` })
      expect(pipsEl.textContent).toBe(pips)
      fireEvent.focus(pipsEl)
      expect(await screen.findByRole('tooltip')).toHaveTextContent(name)
    },
  )

  it('REQ-196: sem raridade, nada de losangos', () => {
    render(<CardFrame {...base} rarity={undefined} />)
    expect(screen.getByRole('article').textContent).not.toContain('◆')
  })

  it('REQ-220 / REQ-237: o medalhão mantém o número e explica o Pico mínimo no tooltip', async () => {
    const { rerender } = render(<CardFrame {...base} peak={30} />)
    const card = screen.getByRole('article')
    const medal = screen.getByRole('img', { name: 'Pico mínimo: 30' })
    expect(medal.textContent).toBe('30')
    expect(card.textContent).not.toContain('PICO')
    expect(
      card.querySelector('.ma-hud-overlay > .ma-peak-medal'),
    ).not.toBeNull()
    fireEvent.focus(medal)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Pico mínimo: 30',
    )
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Equipamentos exigem esse Pico para equipar e usar.',
    )
    rerender(<CardFrame {...base} peak={0} />)
    expect(screen.queryByRole('img', { name: /Pico mínimo/ })).toBeNull()
  })

  it('REQ-243: resume a habilidade com Vigor e ícones e mantém o destaque de efeitos', () => {
    render(
      <CardFrame
        {...base}
        abilities={[
          {
            name: 'Disparo',
            vigorCost: '2 Vigor',
            text: 'Soma Poder.',
            form: { id: 'projectile', label: 'Projétil' },
            recharge: 1,
            timing: 'Em combate',
            timingIcon: 'combat',
          },
        ]}
        effectText="Recarga reduzida."
      />,
    )
    expect(screen.getByText('Disparo').nextElementSibling).toHaveTextContent(
      '2 Vigor',
    )
    expect(screen.getByRole('img', { name: 'Em combate' })).toBeVisible()
    expect(screen.getByRole('img', { name: /^Forma:/ })).toBeVisible()
    expect(screen.getByRole('img', { name: 'Recarga: 1' })).toBeVisible()
    expect(screen.queryByText('Soma Poder.')).toBeNull()
    expect(screen.getByText('Recarga')).toHaveClass('term')
  })

  it('REQ-220: o carrossel também vale para a linha de modificadores', () => {
    mockWidths(300, 100)
    render(<CardFrame {...base} modifiersLine="+2 Ataque · +1 Defesa" />)
    const viewport = screen
      .getByRole('article')
      .querySelector('.ma-modifiers-viewport') as HTMLElement
    expect(viewport).not.toBeNull()
    fireEvent.pointerEnter(viewport)
    expect(viewport).toHaveClass('is-sliding')
    fireEvent.pointerLeave(viewport)
    expect(viewport).not.toHaveClass('is-sliding')
  })

  it('REQ-220: o carrossel desliza da direita para a esquerda, sem trocar de fonte', () => {
    const keyframes = /@keyframes ma-marquee[\w-]*\s*\{([\s\S]*?)\}\s*\}/.exec(
      css,
    )
    expect(keyframes).not.toBeNull()
    const body = (keyframes as RegExpExecArray)[1] as string
    expect(body).toMatch(/0%\s*\{\s*transform:\s*translateX\(0%\)/)
    expect(body).toMatch(/100%\s*\{\s*transform:\s*translateX\(-50%\)/)
    expect(css).not.toMatch(/\.is-sliding[^{]*\{[^}]*font-(family|size)/)
  })

  it('REQ-243 / REQ-263: cada habilidade mantém nome e poder, com a descrição abaixo', () => {
    render(
      <CardFrame
        {...base}
        abilities={[
          {
            name: 'Golpe Rúnico',
            power: 'Poder 5',
            text: 'Causa dano ao alvo.',
            form: { id: 'targeted', label: 'Direcionada' },
            recharge: 2,
          },
          { name: 'Sem forma', text: 'Só texto.' },
        ]}
      />,
    )
    const card = screen.getByRole('article')
    const blocks = card.querySelectorAll('.ma-ability-block')
    expect(blocks).toHaveLength(2)
    const first = blocks[0] as HTMLElement
    expect(first.querySelector('.ma-ability-name')).toHaveTextContent(
      'Golpe Rúnico',
    )
    expect(first.querySelector('.ma-ability-power')).toHaveTextContent(
      'Poder 5',
    )
    // REQ-263: a descrição volta num parágrafo próprio, depois da linha do título.
    const text = first.querySelector('p.ma-ability-text')
    expect(text).toHaveTextContent('Causa dano ao alvo.')
    expect(
      first
        .querySelector('.ma-ability-head')
        ?.compareDocumentPosition(text as Node),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(
      within(first).getByRole('img', { name: 'Forma: Direcionada' }),
    ).toBeVisible()
    const recharge = within(first).getByRole('img', { name: 'Recarga: 2' })
    expect(recharge.textContent).toBe('2')
    const second = blocks[1] as HTMLElement
    expect(second.querySelector('.ma-ability-power')).toBeNull()
    expect(within(second).queryByRole('img')).toBeNull()
  })

  it('REQ-272: as habilidades ficam numa caixa com o título [Habilidades], cada uma num subcard mais escuro', () => {
    render(
      <CardFrame
        {...base}
        abilities={[
          { name: 'Corte', text: 'Ataca.' },
          { name: 'Guarda', text: 'Defende.' },
        ]}
      />,
    )
    const box = within(screen.getByRole('article')).getByRole('region', {
      name: 'Habilidades',
    })
    // Título é termo do glossário, com tooltip (como [Encantamento]).
    const title = within(box).getByText('Habilidades')
    expect(title).toHaveClass('term')
    expect(title).toHaveAttribute('tabindex', '0')
    expect(box.querySelectorAll('.ma-ability-block')).toHaveLength(2)
    expect(css).toMatch(
      /\.ma-abilities-section \.ma-ability-block\s*\{[^}]*background:/,
    )
  })

  it('REQ-272: sem habilidades, a caixa [Habilidades] não aparece', () => {
    render(<CardFrame {...base} />)
    expect(
      within(screen.getByRole('article')).queryByRole('region', {
        name: 'Habilidades',
      }),
    ).toBeNull()
  })

  it('REQ-220: o ícone da forma usa src/assets/abilities/{forma}.png e tem tooltip', async () => {
    render(
      <CardFrame
        {...base}
        abilities={[
          {
            name: 'Disparo',
            text: 'Atira.',
            form: { id: 'projectile', label: 'Projétil' },
          },
        ]}
      />,
    )
    const icon = screen.getByRole('img', { name: 'Forma: Projétil' })
    expect(icon.querySelector('img')?.getAttribute('src')).toContain(
      'projectile',
    )
    fireEvent.focus(icon)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Forma: Projétil',
    )
  })

  it('REQ-220: habilidades sozinhas já abrem a caixa de texto', () => {
    render(<CardFrame {...base} abilities={[{ name: 'A', text: 'B' }]} />)
    expect(
      screen.getByRole('article').querySelector('.ma-lower-third'),
    ).not.toBeNull()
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
    expect(
      card.querySelector('.ma-modifiers-text:not([aria-hidden])'),
    ).toHaveTextContent('+2 Ataque')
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

describe('CardFrame — carta de atributo (REQ-221)', () => {
  it('REQ-221: sem caixa de texto; ícones empilhados abaixo do cabeçalho, com nome acessível e tooltip', async () => {
    render(
      <CardFrame
        {...base}
        title="Força"
        subtitle="Atributo básico"
        attributeIcons={[
          { id: 'strength', label: 'Força' },
          { id: 'wisdom', label: 'Sabedoria' },
        ]}
      />,
    )
    const card = screen.getByRole('article', { name: /Força/ })
    expect(card.querySelector('.ma-lower-third')).toBeNull()
    const stack = card.querySelector('.ma-attribute-icons')
    expect(stack).not.toBeNull()
    expect(card.querySelector('.ma-header-box')?.nextElementSibling).toBe(stack)
    const icons = within(stack as HTMLElement).getAllByRole('img')
    expect(icons.map((i) => i.getAttribute('aria-label'))).toEqual([
      'Força',
      'Sabedoria',
    ])
    fireEvent.focus(icons[1]!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Sabedoria')
  })

  it('REQ-221: o empilhamento é vertical e fica na lateral esquerda', () => {
    expect(css).toMatch(
      /\.ma-attribute-icons\s*\{[^}]*flex-direction:\s*column[^}]*align-self:\s*flex-start/,
    )
  })
  it('REQ-228: as duas cópias do letreiro usam a mesma marcação (mesma fonte)', () => {
    const { container } = render(<CardFrame {...base} />)
    expect(container.querySelectorAll('h3.ma-card-title')).toHaveLength(2)
    expect(
      container.querySelector('h3.ma-marquee-clone[aria-hidden="true"]'),
    ).not.toBeNull()
    expect(
      screen.getAllByRole('heading', { name: 'Cajado Rúnico' }),
    ).toHaveLength(1)
  })

  it('REQ-228: o texto da carta começa no topo da caixa e rola na vertical', () => {
    expect(css).toMatch(
      /\.ma-scroll-area\s*\{[^}]*overflow-y:\s*auto[^}]*justify-content:\s*flex-start/,
    )
  })

  it('REQ-228: sem arte, os ícones dos atributos ficam centralizados sobre o fundo padrão', () => {
    const { container } = render(
      <CardFrame {...base} standardArt={['strength', 'dexterity']} />,
    )
    const art = container.querySelector('.ma-standard-art') as HTMLElement
    expect(art).not.toBeNull()
    expect(art.querySelector('.ma-standard-art__background')).not.toBeNull()
    expect(art.querySelectorAll('.ma-standard-art__icon')).toHaveLength(2)
    expect(container.querySelector('.ma-art-image--pending')).toBeNull()
  })

  it('REQ-228: o frame compacto tem bordas, cantoneiras e arte; sem título, sub-linha, caixa de texto, medalhão nem ícones', () => {
    const { container } = render(
      <CardFrame
        {...base}
        compact
        peak={30}
        effectText="Efeito."
        flavorText="Frase."
        attributeIcons={[{ id: 'strength', label: 'Força' }]}
      />,
    )
    expect(screen.queryByRole('heading')).toBeNull()
    expect(container.querySelector('.ma-header-box')).toBeNull()
    expect(
      screen.getByRole('article', { name: /Cajado Rúnico/ }),
    ).toBeInTheDocument()
    expect(container.querySelector('.ma-psx-ornate-border')).not.toBeNull()
    expect(container.querySelectorAll('.ma-corner')).toHaveLength(4)
    expect(container.querySelector('.ma-art-image')).not.toBeNull()
    expect(screen.queryByText('Arma · cajado')).toBeNull()
    expect(container.querySelector('.ma-lower-third')).toBeNull()
    expect(container.querySelector('.ma-peak-medal')).toBeNull()
    expect(container.querySelector('.ma-rarity-pips')).toBeNull()
    expect(container.querySelector('.ma-attribute-icons')).toBeNull()
    expect(container.querySelector('[tabindex]')).toBeNull()
  })

  describe('REQ-263: efeitos com valor colorido', () => {
    it('REQ-263: só o número com sinal ganha a cor do buff ou do debuff', () => {
      render(
        <CardFrame
          {...base}
          cardType="equipment"
          effects={[
            { text: '+8 de Reflexão', tone: 'buff' },
            { text: 'Perde -3 de Defesa e +20% de custo', tone: 'debuff' },
            { text: 'Sem número', tone: 'buff' },
          ]}
        />,
      )
      const card = screen.getByRole('article')
      expect(card).not.toHaveTextContent('[Buff]')
      expect(card).not.toHaveTextContent('Positivo')
      const buff = [...card.querySelectorAll('.ma-effect-value--buff')]
      const debuff = [...card.querySelectorAll('.ma-effect-value--debuff')]
      expect(buff.map((e) => e.textContent)).toEqual(['+8'])
      expect(debuff.map((e) => e.textContent)).toEqual(['-3', '+20%'])
      expect(card).toHaveTextContent('Sem número')
    })

    it('REQ-263: as cores do buff e do debuff estão no CSS', () => {
      expect(css).toMatch(/\.ma-effect-value--buff\s*\{[^}]*color:/)
      expect(css).toMatch(/\.ma-effect-value--debuff\s*\{[^}]*color:/)
    })
  })

  describe('REQ-268: correções de leitura do equipamento', () => {
    it('REQ-268: ordem das caixas — classes, habilidades, encantamento, efeitos, refino', () => {
      render(
        <CardFrame
          {...base}
          cardType="equipment"
          classText="Apenas a classe Bardo pode usar este equipamento."
          abilities={[{ name: 'Golpe', text: 'Ataca.' }]}
          effects={[{ text: '+1 de Defesa', tone: 'buff' }]}
          refinement={{ maxLevel: 5, materials: [] }}
          enchantmentText="Slot 1: Efeito"
          flavorText="Sabor."
        />,
      )
      const card = screen.getByRole('article')
      const order = [
        card.querySelector('.ma-class-text'),
        card.querySelector('.ma-ability-block'),
        within(card).getByRole('region', { name: 'Encantamento' }),
        within(card).getByRole('region', { name: 'Efeitos' }),
        within(card).getByRole('region', { name: 'Refino' }),
        card.querySelector('.ma-flavor-text'),
      ]
      for (const name of ['Encantamento', 'Efeitos', 'Refino']) {
        expect(
          within(card).getByRole('region', { name }).querySelector('strong'),
        ).toHaveTextContent('[' + name + ']')
      }
      order.slice(1).forEach((node, i) => {
        expect((order[i] as Node).compareDocumentPosition(node as Node)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        )
      })
    })
    it('REQ-272: termos e valores na habilidade e em Amplificar, sem alvo no título', () => {
      render(
        <CardFrame
          {...base}
          abilities={[
            {
              name: 'Aura',
              text: 'Você gasta 15% menos Vigor.',
              tone: 'buff',
              amplifyText: '-3 de Defesa',
              amplifyTone: 'debuff',
            },
          ]}
        />,
      )
      expect(
        screen.getByRole('article').querySelector('.ma-ability-head'),
      ).toHaveTextContent(/^Aura$/)
      expect(screen.getByText('Vigor')).toHaveClass('term')
      expect(screen.getByText('15% menos')).toHaveClass('ma-effect-value--buff')
      expect(screen.getByText('-3')).toHaveClass('ma-effect-value--debuff')
    })

    it('REQ-268: "N% a mais" e "N% menos" ganham a cor da marcação', () => {
      render(
        <CardFrame
          {...base}
          cardType="equipment"
          effects={[
            {
              text: 'Habilidades de Água custam 20% menos Vigor',
              tone: 'buff',
            },
            {
              text: 'Habilidades de Gélido custam 10% a mais de Vigor',
              tone: 'debuff',
            },
            { text: 'Recebe 5% mais dano', tone: 'debuff' },
            { text: 'Custam 30% menos' },
          ]}
        />,
      )
      const card = screen.getByRole('article')
      const buff = [...card.querySelectorAll('.ma-effect-value--buff')]
      const debuff = [...card.querySelectorAll('.ma-effect-value--debuff')]
      expect(buff.map((e) => e.textContent)).toEqual(['20% menos'])
      expect(debuff.map((e) => e.textContent)).toEqual([
        '10% a mais',
        '5% mais',
      ])
    })

    it('REQ-268: valor do modificador na frente do glifo, maior; Esquiva sem crescer', () => {
      expect(css).toMatch(
        /\.ma-modifier-icons \.modifier-icon__value\s*\{[^}]*z-index:\s*1/,
      )
      expect(css).toMatch(
        /\.ma-modifier-icons \.modifier-icon__value\s*\{[^}]*-webkit-text-stroke/,
      )
      expect(css).toMatch(
        /\.ma-modifier-icons \.modifier-icon__glyph--evasion\s*\{[^}]*block-size:\s*(?!75%)/,
      )
    })
  })
})

describe('CardFrame (REQ-269)', () => {
  it('REQ-269: mostra amplifyText no mesmo parágrafo, logo depois do texto, com "Amplificar" em destaque', () => {
    render(
      <CardFrame
        {...base}
        cardType="equipment"
        abilities={[
          {
            name: 'Golpe Rúnico',
            text: 'Golpeia o oponente.',
            amplifyText: 'Amplificar (até 3×): descarte 1 carta de Força.',
          },
        ]}
      />,
    )
    const paragraph = screen.getByText('Amplificar').closest('p')
    expect(paragraph).toHaveClass('ma-ability-text')
    expect(paragraph?.textContent).toBe(
      'Golpeia o oponente. Amplificar (até 3×): descarte 1 carta de Força.',
    )
    expect(document.querySelectorAll('p.ma-ability-text')).toHaveLength(1)
    expect(paragraph?.querySelector('.ma-ability-amplify')).toHaveTextContent(
      'Amplificar (até 3×): descarte 1 carta de Força.',
    )
    expect(screen.getByText('Amplificar')).toHaveClass('term')
  })

  it('REQ-269: "amplificar" em minúscula, no meio da frase, também é termo', () => {
    render(
      <CardFrame
        {...base}
        cardType="equipment"
        abilities={[
          {
            name: 'Olhar Sepultural',
            text: 'Perde 6 de Defesa.',
            amplifyText:
              'Ao amplificar, descartando 1 carta, ganha +7 de Poder.',
          },
        ]}
      />,
    )
    expect(screen.getByText('amplificar')).toHaveClass('term')
    expect(screen.getByText('amplificar').closest('p')).toHaveTextContent(
      'Perde 6 de Defesa. Ao amplificar, descartando 1 carta, ganha +7 de Poder.',
    )
  })

  it('REQ-269: sem amplifyText, nenhum parágrafo de Amplificar', () => {
    const { container } = render(
      <CardFrame
        {...base}
        cardType="equipment"
        abilities={[{ name: 'Golpe', text: 'Golpeia.' }]}
      />,
    )
    expect(container.querySelector('.ma-ability-amplify')).toBeNull()
  })
})
