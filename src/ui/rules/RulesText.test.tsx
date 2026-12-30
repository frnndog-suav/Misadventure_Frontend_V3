import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RulesText } from './RulesText'

const scrollIntoView = vi.fn()
beforeEach(() => {
  scrollIntoView.mockClear()
  Element.prototype.scrollIntoView = function (this: Element) {
    scrollIntoView(this.id)
  }
})

describe('RulesText', () => {
  it('REQ-226: mostra a Parte I formatada, com sumário', async () => {
    render(<RulesText />)
    expect(
      await screen.findByRole(
        'heading',
        { name: '24. Mercado', level: 2 },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    const toc = screen.getByRole('navigation', { name: 'Sumário' })
    expect(toc.querySelector('a[href="#243-boosters"]')).not.toBeNull()
  })

  it('REQ-226: em tela estreita o sumário começa recolhido (T-423)', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    render(<RulesText />)
    const toc = await screen.findByRole(
      'navigation',
      { name: 'Sumário' },
      { timeout: 5000 },
    )
    expect(toc.querySelector('details')).not.toHaveAttribute('open')
    vi.unstubAllGlobals()
  })

  it('REQ-226: com `section`, rola até a seção citada', async () => {
    render(<RulesText section="24.3" />)
    await screen.findByRole(
      'heading',
      { name: /^24\.3 Boosters/ },
      { timeout: 5000 },
    )
    expect(scrollIntoView).toHaveBeenCalledWith('243-boosters')
  })

  it('REQ-226: clicar numa âncora do sumário rola até a seção, sem trocar a rota', async () => {
    render(<RulesText />)
    const toc = await screen.findByRole(
      'navigation',
      { name: 'Sumário' },
      { timeout: 5000 },
    )
    const link = toc.querySelector('a[href="#243-boosters"]') as HTMLElement
    scrollIntoView.mockClear()
    const prevented = !fireEvent.click(link)
    expect(prevented).toBe(true)
    expect(scrollIntoView).toHaveBeenCalledWith('243-boosters')
  })
})
