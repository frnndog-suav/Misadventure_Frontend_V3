import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { splitTerms } from './splitTerms'
import { TermText } from './TermText'
import { CardFrame, type CardFrameProps } from './CardFrame'

const base: CardFrameProps = {
  title: 'Cajado Rúnico',
  subtitle: 'Arma · cajado',
  rarity: 'rare',
  peak: 0,
  imageUrl: null,
}

describe('splitTerms (REQ-223)', () => {
  it('REQ-223: separa o texto em trechos comuns e termos do catálogo', () => {
    expect(splitTerms('Gasta 10 de Vigor e soma +5 de Ataque.')).toEqual([
      { text: 'Gasta 10 de ' },
      { text: 'Vigor', id: 'vigor' },
      { text: ' e soma +5 de ' },
      { text: 'Ataque', id: 'attack' },
      { text: '.' },
    ])
  })

  it('REQ-223: não reconhece parte de outra palavra nem a forma em minúscula', () => {
    expect(splitTerms('Atacante poder sorte')).toEqual([
      { text: 'Atacante poder sorte' },
    ])
  })

  it('REQ-223: reconhece o termo de várias palavras', () => {
    expect(splitTerms('Custa 1 Pontos de ação')).toEqual([
      { text: 'Custa 1 ' },
      { text: 'Pontos de ação', id: 'actionPoints' },
    ])
  })
})

describe('TermText (REQ-223)', () => {
  it('REQ-223: o termo ganha destaque e tooltip com a explicação', async () => {
    render(<TermText text="Soma Poder ao dano." />)
    const term = screen.getByText('Poder')
    expect(term).toHaveClass('term')
    fireEvent.mouseEnter(term)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      /Ataque|habilidade/,
    )
  })

  it('REQ-223: o texto sem termos sai igual', () => {
    const { container } = render(<TermText text="Sem nada." />)
    expect(container).toHaveTextContent('Sem nada.')
    expect(container.querySelector('.term')).toBeNull()
  })
})

describe('CardFrame — termos (REQ-223)', () => {
  it('REQ-223, REQ-243: termos do efeito ganham destaque; o texto da habilidade fica no detalhe', () => {
    render(
      <CardFrame
        {...base}
        effectText="Restaura Vigor."
        abilities={[
          {
            name: 'Golpe',
            power: 'Poder 40',
            text: 'Aumenta a Defesa.',
          },
        ]}
      />,
    )
    const card = screen.getByRole('article')
    const terms = Array.from(card.querySelectorAll('.term')).map(
      (n) => n.textContent,
    )
    expect(terms).toEqual(['Vigor'])
    expect(card).not.toHaveTextContent('Aumenta a Defesa.')
  })
})
