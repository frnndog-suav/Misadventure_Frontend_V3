import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Card } from '../../api/catalog'
import type { Party } from '../../api/parties'
import * as catalog from '../../mocks/catalogFixtures'
import {
  elementalChoiceFixture,
  oracleChoiceFixture,
  specializationActionsFixture,
  spyChoiceFixture,
  transmuterChoiceFixture,
  tricksterChoiceFixture,
} from '../../mocks/effectChoiceFixtures'
import { publishedClassesFixture } from '../../mocks/publishedClassesFixture'
import { EffectChoiceDialog } from './EffectChoice'
import { SpecializationActions } from './SpecializationActions'

const cards = new Map<string, Card>(
  Object.values(catalog).flatMap((entry) =>
    entry && typeof entry === 'object' && 'type' in entry && 'id' in entry
      ? [[entry.id, entry as Card]]
      : [],
  ),
)

function open(party: Party) {
  const onResolve = vi.fn()
  render(
    <EffectChoiceDialog
      choice={party.effectChoice!}
      cards={cards}
      classes={publishedClassesFixture}
      pending={false}
      onResolve={onResolve}
    />,
  )
  const intent = {
    type: 'resolveEffectChoice',
    choiceId: party.effectChoice!.choiceId,
  }
  return { onResolve, intent, dialog: screen.getByRole('dialog') }
}

describe('REQ-371: janela de escolha', () => {
  it('REQ-371: elemento — nome, texto e um clique envia; recusar também', () => {
    const { onResolve, intent, dialog } = open(elementalChoiceFixture)
    expect(dialog).toHaveAccessibleName('Elemental')
    expect(
      within(dialog).getByText(elementalChoiceFixture.effectChoice!.text),
    ).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Gélido' }))
    expect(onResolve).toHaveBeenLastCalledWith({
      ...intent,
      decision: 'choose',
      optionIds: ['frost'],
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Recusar' }))
    expect(onResolve).toHaveBeenLastCalledWith({
      ...intent,
      decision: 'decline',
    })
  })

  it('REQ-371: dados iguais são duas opções, e não há como recusar nem fechar', () => {
    const { onResolve, intent, dialog } = open(tricksterChoiceFixture)
    expect(within(dialog).getAllByRole('button')).toHaveLength(2)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Dado 2: 12' }))
    expect(onResolve).toHaveBeenCalledWith({
      ...intent,
      decision: 'choose',
      optionIds: ['second'],
    })
  })

  it('REQ-371: as cartas do deck vão na ordem da tela', () => {
    const { onResolve, intent, dialog } = open(oracleChoiceFixture)
    const names = () =>
      within(dialog)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('strong')?.textContent)
    expect(names()).toEqual(['Força', 'Resistência', 'Destreza'])
    expect(
      within(dialog).getByRole('button', { name: 'Subir Força' }),
    ).toBeDisabled()
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Subir Destreza' }),
    )
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Descer Força' }),
    )
    expect(names()).toEqual(['Destreza', 'Força', 'Resistência'])
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar ordem' }),
    )
    expect(onResolve).toHaveBeenCalledWith({
      ...intent,
      decision: 'choose',
      optionIds: ['2', '0', '1'],
    })
  })

  it('REQ-371: a carta de evento aparece, com manter e mandar para o fundo', () => {
    const { onResolve, intent, dialog } = open(spyChoiceFixture)
    expect(
      within(dialog).getAllByText('Viajante Ferido').length,
    ).toBeGreaterThan(0)
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Mandar para o fundo' }),
    )
    expect(onResolve).toHaveBeenLastCalledWith({
      ...intent,
      decision: 'choose',
      optionIds: ['bottom'],
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Manter' }))
    expect(onResolve).toHaveBeenLastCalledWith({
      ...intent,
      decision: 'decline',
    })
  })

  it('REQ-371: material — uma opção por carta', () => {
    const { onResolve, intent, dialog } = open(transmuterChoiceFixture)
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Minério de Ferro' }),
    )
    expect(onResolve).toHaveBeenCalledWith({
      ...intent,
      decision: 'choose',
      optionIds: ['fixture.iron-ore'],
    })
  })
})

describe('REQ-372: ações das especializações', () => {
  const setup = (party: Party = specializationActionsFixture) => {
    const onAction = vi.fn()
    render(
      <SpecializationActions
        player={party.members[0]!.player}
        cards={cards}
        pending={false}
        onAction={onAction}
      />,
    )
    return onAction
  }

  it('REQ-372: ver o topo do deck e rolar dois dados enviam direto', () => {
    const onAction = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Ver topo do deck' }))
    expect(onAction).toHaveBeenLastCalledWith({ type: 'inspectDeck' })
    fireEvent.click(screen.getByRole('button', { name: 'Rolar dois dados' }))
    expect(onAction).toHaveBeenLastCalledWith({ type: 'rollTwice' })
  })

  it('REQ-372: trocar materiais pede duas unidades, só entre materiais', () => {
    const onAction = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Trocar materiais' }))
    const dialog = screen.getByRole('dialog', { name: 'Trocar materiais' })
    const selects = within(dialog).getAllByRole('combobox')
    expect(selects).toHaveLength(1)
    const confirm = within(dialog).getByRole('button', { name: 'Trocar' })
    fireEvent.change(selects[0]!, { target: { value: '1' } })
    expect(confirm).toBeDisabled()
    fireEvent.change(selects[0]!, { target: { value: '2' } })
    fireEvent.click(confirm)
    expect(onAction).toHaveBeenCalledWith({
      type: 'transmute',
      cardIds: ['fixture.iron-ore', 'fixture.iron-ore'],
    })
  })

  it('REQ-372: sem nenhuma das ações, nada aparece', () => {
    const [member] = specializationActionsFixture.members
    setup({
      ...specializationActionsFixture,
      members: [
        {
          ...member!,
          player: { ...member!.player, availableActions: ['move'] },
        },
      ],
    })
    expect(screen.queryByRole('button')).toBeNull()
  })
})
