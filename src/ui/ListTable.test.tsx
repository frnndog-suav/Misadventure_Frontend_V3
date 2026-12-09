import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ListTable } from './ListTable'

type Row = { name: string; power: number }

const initial: Row[] = [
  { name: 'Golpe', power: 3 },
  { name: 'Escudo', power: 0 },
  { name: 'Raio', power: 5 },
]

function Harness({
  onChange = () => undefined,
  onView = () => undefined,
  onEdit = () => undefined,
}: {
  onChange?: (items: Row[]) => void
  onView?: (index: number) => void
  onEdit?: (index: number) => void
}) {
  const [items, setItems] = useState(initial)
  return (
    <ListTable
      label="Habilidades"
      noun="habilidade"
      columns={[
        { id: 'name', header: 'Nome', cell: (row) => row.name },
        { id: 'power', header: 'Poder', cell: (row) => String(row.power) },
      ]}
      items={items}
      getName={(row) => row.name}
      onChange={(next) => {
        setItems(next)
        onChange(next)
      }}
      onView={onView}
      onEdit={onEdit}
    />
  )
}

afterEach(() => vi.restoreAllMocks())

describe('REQ-225: tabela de listas', () => {
  it('REQ-225: mostra uma coluna por informação e a coluna "Ações", numa região que rola', () => {
    render(<Harness />)
    const table = screen.getByRole('table', { name: 'Habilidades' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(expect.arrayContaining(['Nome', 'Poder', 'Ações']))
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(4)
    expect(within(rows[1]).getByText('Golpe')).toBeInTheDocument()
    expect(within(rows[3]).getByText('5')).toBeInTheDocument()
    const region = screen.getByRole('region', { name: 'Habilidades' })
    expect(region).toContainElement(table)
    expect(region).toHaveAttribute('tabindex', '0')
  })

  it('REQ-225: a linha tem "Ver", "Editar" e "Remover", e não tem "Subir" nem "Descer"', () => {
    const onView = vi.fn()
    const onEdit = vi.fn()
    render(<Harness onView={onView} onEdit={onEdit} />)
    const row = screen.getAllByRole('row')[2]
    fireEvent.click(within(row).getByRole('button', { name: 'Ver' }))
    fireEvent.click(within(row).getByRole('button', { name: 'Editar' }))
    expect(onView).toHaveBeenCalledWith(1)
    expect(onEdit).toHaveBeenCalledWith(1)
    expect(
      within(row).getByRole('button', { name: 'Remover' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Subir' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Descer' })).toBeNull()
  })

  it('REQ-225: "Remover" abre um popover que avisa que não dá para desfazer e só remove ao confirmar', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const row = screen.getAllByRole('row')[1]
    fireEvent.click(within(row).getByRole('button', { name: 'Remover' }))
    const popover = screen.getByRole('dialog', { name: 'Remover habilidade?' })
    expect(popover).toHaveTextContent('não pode ser desfeita')
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(within(popover).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getAllByRole('row')).toHaveLength(4)

    fireEvent.click(within(row).getByRole('button', { name: 'Remover' }))
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Confirmar remoção',
      }),
    )
    expect(onChange).toHaveBeenCalledWith([initial[1], initial[2]])
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })

  it('REQ-225: Esc fecha o popover de remoção sem remover', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    fireEvent.click(
      within(screen.getAllByRole('row')[1]).getByRole('button', {
        name: 'Remover',
      }),
    )
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('REQ-225: a alça reordena pelo teclado (Espaço, seta, Espaço) e muda a ordem salva', async () => {
    // jsdom não faz layout: cada linha ocupa uma faixa de 40px pelo índice.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const row = this.closest('[data-row-index]')
        const index = Number(row?.getAttribute('data-row-index') ?? 0)
        return {
          x: 0,
          y: index * 40,
          top: index * 40,
          bottom: index * 40 + 40,
          left: 0,
          right: 200,
          width: 200,
          height: 40,
          toJSON: () => ({}),
        }
      },
    )
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const handle = screen.getByRole('button', {
      name: 'Reordenar habilidade Golpe',
    })
    expect(handle).toHaveAttribute('aria-roledescription', 'sortable')
    handle.focus()
    const pause = () =>
      act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'Space', key: ' ' })
    })
    await pause()
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'ArrowDown', key: 'ArrowDown' })
    })
    await pause()
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'Space', key: ' ' })
    })
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        initial[1],
        initial[0],
        initial[2],
      ]),
    )
  })
})
