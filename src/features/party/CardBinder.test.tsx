import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Card } from '../../api/catalog'
import {
  enduranceBasicFixture,
  strengthBasicFixture,
} from '../../mocks/catalogFixtures'
import { CardBinder, type BinderSection } from './CardBinder'

const strength = strengthBasicFixture.id
const endurance = enduranceBasicFixture.id
const cards = new Map<string, Card>([
  [strength, strengthBasicFixture],
  [endurance, enduranceBasicFixture],
])

const build: BinderSection = {
  id: 'build',
  label: 'Build (60 cartas)',
  copies: [
    { cardId: endurance, copies: 30 },
    { cardId: strength, copies: 30 },
  ],
  capacity: null,
}
const folder: BinderSection = {
  id: 'folder',
  label: 'Pasta (3 de 30)',
  copies: [
    { cardId: strength, copies: 2 },
    { cardId: endurance, copies: 1 },
  ],
  capacity: 30,
}

function renderBinder(sections: BinderSection[] = [build, folder]) {
  const client = new QueryClient()
  return render(
    <QueryClientProvider client={client}>
      <CardBinder sections={sections} cards={cards} />
    </QueryClientProvider>,
  )
}

const button = (name: string) => screen.getByRole('button', { name })
const page = (n: number) => screen.getByRole('list', { name: `Página ${n}` })
const pockets = (n: number) => [...page(n).children]
const emptyPockets = (n: number) =>
  pockets(n).filter((li) => li.classList.contains('card-binder__empty'))
const namesOn = (n: number) =>
  pockets(n)
    .filter((li) => !li.classList.contains('card-binder__empty'))
    .map((li) => li.firstElementChild?.getAttribute('aria-label'))
const corners = (container: HTMLElement) =>
  container.querySelectorAll('.card-binder__corner')

describe('REQ-310: pasta de cartas', () => {
  it('REQ-310: as divisórias vêm na ordem recebida, com a primeira escolhida', () => {
    renderBinder()
    const dividers = screen.getByRole('group', { name: 'Divisórias' })
    expect(
      within(dividers)
        .getAllByRole('button')
        .map((b) => [b.textContent, b.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Build (60 cartas)', 'true'],
      ['Pasta (3 de 30)', 'false'],
    ])
  })

  it('REQ-310: cada cópia ocupa um bolso, na ordem recebida, em duas páginas de 9', () => {
    renderBinder()
    fireEvent.click(button('Pasta (3 de 30)'))
    expect(pockets(1)).toHaveLength(9)
    expect(pockets(2)).toHaveLength(9)
    expect(namesOn(1)).toEqual(['Força', 'Força', 'Resistência'])
    expect(emptyPockets(1)).toHaveLength(6)
    expect(emptyPockets(2)).toHaveLength(9)
    expect(screen.getByText('Páginas 1–2 de 4')).toBeInTheDocument()
  })

  it('REQ-310: os bolsos param na capacidade', () => {
    renderBinder()
    fireEvent.click(button('Pasta (3 de 30)'))
    fireEvent.click(button('Próxima página'))
    expect(screen.getByText('Páginas 3–4 de 4')).toBeInTheDocument()
    expect(pockets(3)).toHaveLength(9)
    expect(pockets(4)).toHaveLength(3)
  })

  it('REQ-310: sem capacidade, os bolsos completam o par de páginas', () => {
    renderBinder()
    expect(screen.getByText('Páginas 1–2 de 8')).toBeInTheDocument()
    for (let i = 0; i < 3; i++) fireEvent.click(button('Próxima página'))
    expect(screen.getByText('Páginas 7–8 de 8')).toBeInTheDocument()
    expect(namesOn(7)).toHaveLength(6)
    expect(emptyPockets(7)).toHaveLength(3)
    expect(emptyPockets(8)).toHaveLength(9)
  })

  it('REQ-310: nos extremos, o botão fica indisponível, sem perder o foco, e o canto some', () => {
    const { container } = renderBinder()
    fireEvent.click(button('Pasta (3 de 30)'))
    expect(button('Página anterior')).toHaveAttribute('aria-disabled', 'true')
    expect(corners(container)).toHaveLength(1)
    button('Próxima página').focus()
    fireEvent.click(button('Próxima página'))
    expect(button('Próxima página')).toHaveAttribute('aria-disabled', 'true')
    expect(button('Próxima página')).toHaveFocus()
    expect(corners(container)).toHaveLength(1)
    fireEvent.click(button('Próxima página'))
    expect(screen.getByText('Páginas 3–4 de 4')).toBeInTheDocument()
  })

  it('REQ-310: o canto externo vira a página', () => {
    const { container } = renderBinder()
    fireEvent.click(corners(container)[0]!)
    expect(screen.getByText('Páginas 3–4 de 8')).toBeInTheDocument()
    expect(corners(container)).toHaveLength(2)
    fireEvent.click(corners(container)[0]!)
    expect(screen.getByText('Páginas 1–2 de 8')).toBeInTheDocument()
  })

  it('REQ-310: as setas do teclado viram a página, com o foco num bolso ou numa divisória', () => {
    renderBinder()
    fireEvent.keyDown(button('Build (60 cartas)'), { key: 'ArrowRight' })
    expect(screen.getByText('Páginas 3–4 de 8')).toBeInTheDocument()
    const pocket = within(page(3)).getAllByRole('group')[0]!
    pocket.focus()
    fireEvent.keyDown(pocket, { key: 'ArrowLeft' })
    expect(screen.getByText('Páginas 1–2 de 8')).toBeInTheDocument()
    // O bolso sai da tela: o foco fica na pasta, e Esc continua no modal.
    expect(document.body).not.toHaveFocus()
  })

  it('REQ-310: trocar de divisória volta às primeiras páginas', () => {
    renderBinder()
    fireEvent.click(button('Próxima página'))
    fireEvent.click(button('Pasta (3 de 30)'))
    expect(screen.getByText('Páginas 1–2 de 4')).toBeInTheDocument()
  })

  it('REQ-310: o detalhe abre pela carta, e as setas nele não viram a pasta', () => {
    renderBinder()
    fireEvent.contextMenu(within(page(1)).getAllByRole('group')[0]!)
    const detail = screen.getByRole('dialog', { name: 'Detalhe: Resistência' })
    fireEvent.keyDown(within(detail).getByRole('button', { name: 'Fechar' }), {
      key: 'ArrowRight',
    })
    expect(screen.getByText('Páginas 1–2 de 8')).toBeInTheDocument()
  })

  it('REQ-310: com controle, o clique escolhe a carta e o controle fica no bolso dela', () => {
    renderBinder([
      {
        ...folder,
        control: (cardId, total) => (
          <button type="button">
            {cardId} × {total}
          </button>
        ),
      },
    ])
    const chosen = () => screen.queryByRole('button', { name: / × / })
    expect(chosen()).not.toBeInTheDocument()
    const second = within(page(1)).getAllByRole('button', { name: 'Força' })[1]!
    expect(second).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(second)
    expect(second).toHaveAttribute('aria-pressed', 'true')
    expect(second.closest('li')).toContainElement(chosen())
    expect(chosen()).toHaveTextContent(`${strength} × 2`)
    fireEvent.keyDown(second, { key: 'Enter' })
    expect(chosen()).not.toBeInTheDocument()
  })

  it('REQ-310: a carta ainda não recebida ocupa o bolso com "…"', () => {
    renderBinder([
      { ...folder, copies: [{ cardId: 'fixture.unknown', copies: 1 }] },
    ])
    expect(pockets(1)[0]).toHaveTextContent('…')
    expect(emptyPockets(1)).toHaveLength(8)
  })
})
