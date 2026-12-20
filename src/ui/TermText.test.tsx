import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { splitTerms } from './splitTerms'
import { TermText } from './TermText'
import { elementLabels } from './labels'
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

describe('splitTerms — formas alternativas (REQ-250)', () => {
  it('REQ-250: Rodada, Rodadas, rodada e rodadas viram o termo round', () => {
    const terms = splitTerms('Rodada, Rodadas, rodada e rodadas.')
      .filter((part) => part.id)
      .map((part) => [part.text, part.id])
    expect(terms).toEqual([
      ['Rodada', 'round'],
      ['Rodadas', 'round'],
      ['rodada', 'round'],
      ['rodadas', 'round'],
    ])
  })

  it('REQ-250: rodada só como palavra inteira; os outros termos seguem só com maiúscula', () => {
    expect(splitTerms('rodadinha poder')).toEqual([{ text: 'rodadinha poder' }])
  })

  it('REQ-250: Limiar de fuga vira o termo escapeThreshold', () => {
    expect(splitTerms('Limiar de fuga: 12')).toEqual([
      { text: 'Limiar de fuga', id: 'escapeThreshold' },
      { text: ': 12' },
    ])
  })
})

describe('splitTerms — REQ-262', () => {
  it('REQ-262: recompensa(s) da zona usa o termo rewardDeck', () => {
    const terms = splitTerms(
      'Compre 2 recompensas da zona. Compre 1 recompensa da zona.',
    )
      .filter((part) => part.id)
      .map((part) => [part.text, part.id])
    expect(terms).toEqual([
      ['recompensas da zona', 'rewardDeck'],
      ['recompensa da zona', 'rewardDeck'],
    ])
  })

  it('REQ-262: deck de atributos vira o termo attributeDeck', () => {
    expect(splitTerms('Compre 1 carta do deck de atributos.')).toEqual([
      { text: 'Compre 1 carta do ' },
      { text: 'deck de atributos', id: 'attributeDeck' },
      { text: '.' },
    ])
  })
})

describe('splitTerms — REQ-267', () => {
  it('REQ-267: a expressão inteira com "a", "ao" e "à" vira um só termo', () => {
    expect(
      splitTerms('Ganha resistência a Gélido e Imunidade ao Fogo.'),
    ).toEqual([
      { text: 'Ganha ' },
      { text: 'resistência a Gélido', id: 'elementResistance' },
      { text: ' e ' },
      { text: 'Imunidade ao Fogo', id: 'elementImmunity' },
      { text: '.' },
    ])
    expect(splitTerms('Resistência à Água')).toEqual([
      { text: 'Resistência à Água', id: 'elementResistance' },
    ])
  })

  it('REQ-267: todos os rótulos de elemento formam o termo', () => {
    for (const label of Object.values(elementLabels)) {
      expect(splitTerms(`imunidade a ${label}`)).toEqual([
        { text: `imunidade a ${label}`, id: 'elementImmunity' },
      ])
    }
  })

  it('REQ-267: "Resistência" sozinha segue sendo o atributo', () => {
    expect(splitTerms('Soma Resistência ao dano.')).toEqual([
      { text: 'Soma ' },
      { text: 'Resistência', id: 'endurance' },
      { text: ' ao dano.' },
    ])
  })

  it('REQ-267: nome que não é elemento: só "Resistência" maiúscula é destacada', () => {
    expect(splitTerms('Resistência a dor')).toEqual([
      { text: 'Resistência', id: 'endurance' },
      { text: ' a dor' },
    ])
    expect(splitTerms('resistência a dor')).toEqual([
      { text: 'resistência a dor' },
    ])
  })
})

describe('splitTerms — REQ-268', () => {
  it('REQ-268: turno e ciclo de combate em todas as formas', () => {
    for (const form of [
      'turno',
      'turnos',
      'Turno',
      'turno de combate',
      'turnos de combate',
    ])
      expect(splitTerms(form)).toEqual([{ text: form, id: 'combatTurn' }])
    for (const form of [
      'ciclo',
      'ciclos',
      'Ciclos',
      'ciclo de combate',
      'ciclos de combate',
    ])
      expect(splitTerms(form)).toEqual([{ text: form, id: 'combatCycle' }])
    expect(splitTerms('Usos por turno')).toEqual([
      { text: 'Usos por turno', id: 'usesPerTurn' },
    ])
  })

  it('REQ-268: cada elemento pelo rótulo com inicial maiúscula', () => {
    for (const [id, label] of Object.entries(elementLabels))
      expect(splitTerms(label)).toEqual([{ text: label, id }])
    expect(splitTerms('arcano')).toEqual([{ text: 'arcano' }])
    expect(splitTerms('resistência a Fogo')).toEqual([
      { text: 'resistência a Fogo', id: 'elementResistance' },
    ])
  })

  it('REQ-268: vulnerabilidade a elemento e "metade do dano"', () => {
    expect(splitTerms('Vulnerabilidade a Fogo')).toEqual([
      { text: 'Vulnerabilidade a Fogo', id: 'elementVulnerability' },
    ])
    expect(splitTerms('vulnerabilidade à Água')).toEqual([
      { text: 'vulnerabilidade à Água', id: 'elementVulnerability' },
    ])
    expect(splitTerms('cada um recebe metade do dano')).toEqual([
      { text: 'cada um recebe ' },
      { text: 'metade do dano', id: 'areaHalfDamage' },
    ])
  })

  it('REQ-268: "desvantagem elemental" é um termo (D-151)', () => {
    expect(splitTerms('Você ignora a desvantagem elemental.')).toEqual([
      { text: 'Você ignora a ' },
      { text: 'desvantagem elemental', id: 'elementalDisadvantage' },
      { text: '.' },
    ])
    expect(splitTerms('Desvantagem elemental some.')).toEqual([
      { text: 'Desvantagem elemental', id: 'elementalDisadvantage' },
      { text: ' some.' },
    ])
    // Sem "elemental", "desvantagem" segue texto comum.
    expect(splitTerms('Tem uma desvantagem.')).toEqual([
      { text: 'Tem uma desvantagem.' },
    ])
  })
})

describe('splitTerms (REQ-269)', () => {
  it('REQ-269: "Amplificar" e "amplificar" têm destaque (D-150)', () => {
    expect(splitTerms('Amplificar (até 3×): descarte 1 carta.')).toEqual([
      { text: 'Amplificar', id: 'amplify' },
      { text: ' (até 3×): descarte 1 carta.' },
    ])
    expect(splitTerms('Ao amplificar, descarte.')).toEqual([
      { text: 'Ao ' },
      { text: 'amplificar', id: 'amplify' },
      { text: ', descarte.' },
    ])
  })
})

describe('TermText (REQ-223)', () => {
  it('REQ-268: Arcano tem a descrição do elemento no tooltip', async () => {
    render(<TermText text="Habilidades de Arcano custam menos." />)
    fireEvent.mouseEnter(screen.getByText('Arcano'))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Energia mágica, feitiços, runas, encantamentos e forças sobrenaturais.',
    )
  })

  it('REQ-267: resistência e imunidade a elemento têm tooltip próprio', async () => {
    render(<TermText text="Resistência a Gélido e imunidade ao Fogo." />)
    const terms = document.querySelectorAll('.term')
    expect(terms).toHaveLength(2)
    fireEvent.mouseEnter(terms[0]!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'O dano desse elemento recebido é reduzido pela metade.',
    )
    fireEvent.mouseLeave(terms[0]!)
    fireEvent.mouseEnter(terms[1]!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Nenhum dano desse elemento é recebido.',
    )
  })

  it('REQ-250: rodada tem o tooltip do README 2.1', async () => {
    render(<TermText text="Dura 2 rodadas." />)
    fireEvent.mouseEnter(screen.getByText('rodadas'))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Termina quando todos os jogadores jogaram sua vez uma vez.',
    )
  })

  it('REQ-258: "vezes suas" ganha destaque e o tooltip da vez; "aumenta em 2" não', async () => {
    render(
      <TermText text="A dificuldade de fuga aumenta em 2 por 2 vezes suas." />,
    )
    const term = screen.getByText('vezes suas')
    expect(term).toHaveClass('term')
    fireEvent.mouseEnter(term)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Conta as vezes de jogar de quem recebeu o efeito: ele dura esse número de vezes dessa pessoa.',
    )
    expect(document.querySelectorAll('.term')).toHaveLength(1)
  })

  it('REQ-258: "vez sua" ganha destaque; "duas vezes" e "na vez dele" não', () => {
    const { container } = render(
      <>
        <TermText text="Dura até a vez sua acabar." />
        <TermText text="Ataca duas vezes na vez dele." />
      </>,
    )
    const terms = container.querySelectorAll('.term')
    expect(terms).toHaveLength(1)
    expect(terms[0]).toHaveTextContent('vez sua')
  })

  it('REQ-223: o termo ganha destaque e tooltip com a explicação', async () => {
    render(<TermText text="Soma Poder ao dano." />)
    const term = screen.getByText('Poder')
    expect(term).toHaveClass('term')
    fireEvent.mouseEnter(term)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      /Ataque|habilidade/,
    )
  })

  it('REQ-48 e REQ-223: destaca Coletada com e explica a ferramenta', async () => {
    const { container } = render(<TermText text="Coletada com: detector" />)
    expect(container).toHaveTextContent('Coletada com: detector')
    const term = screen.getByText('Coletada com')
    expect(term).toHaveClass('term')
    fireEvent.mouseEnter(term)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Tenha a ferramenta indicada no inventário para poder encontrar esta carta ao vasculhar.',
    )
  })

  it('REQ-223: o texto sem termos sai igual', () => {
    const { container } = render(<TermText text="Sem nada." />)
    expect(container).toHaveTextContent('Sem nada.')
    expect(container.querySelector('.term')).toBeNull()
  })
})

describe('CardFrame — termos (REQ-223)', () => {
  it('REQ-223, REQ-263: termos do efeito e do texto da habilidade ganham destaque', () => {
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
    expect(terms).toEqual(['Habilidades', 'Defesa', 'Vigor'])
    expect(card).toHaveTextContent('Aumenta a Defesa.')
  })
})
