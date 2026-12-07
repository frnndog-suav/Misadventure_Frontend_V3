import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EditableList } from './EditableList'
import { moveItem } from './moveItem'

type Editor = {
  item: string | null
  onSubmit: (item: string) => void
  onCancel: () => void
}

function NameEditor({ item, onSubmit, onCancel }: Editor) {
  const [value, setValue] = useState(item ?? '')
  return (
    <div>
      <input
        aria-label="Nome"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="button" onClick={() => onSubmit(value)}>
        Confirmar
      </button>
      <button type="button" onClick={onCancel}>
        Descartar
      </button>
    </div>
  )
}

function Harness({
  initial = [],
  onChange = () => {},
}: {
  initial?: string[]
  onChange?: (items: string[]) => void
}) {
  const [items, setItems] = useState(initial)
  return (
    <EditableList
      title="Etiquetas"
      help="Ajuda das etiquetas."
      noun="etiqueta"
      items={items}
      getKey={(item) => item}
      getName={(item) => item}
      renderItem={(item) => <span>{item}</span>}
      onChange={(next) => {
        setItems(next)
        onChange(next)
      }}
      renderEditor={(props) => <NameEditor {...props} />}
    />
  )
}

afterEach(() => vi.restoreAllMocks())

describe('moveItem', () => {
  it('REQ-199: move um item para outra posição sem mudar a lista original', () => {
    const original = ['a', 'b', 'c']
    expect(moveItem(original, 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveItem(original, 2, 0)).toEqual(['c', 'a', 'b'])
    expect(original).toEqual(['a', 'b', 'c'])
  })

  it('REQ-199: índices iguais ou fora da lista devolvem a mesma ordem', () => {
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], -1, 0)).toEqual(['a', 'b'])
  })
})

describe('EditableList', () => {
  it('REQ-199: sem itens mostra só o título, a ajuda "?" e o botão "Adicionar etiqueta"', () => {
    render(<Harness />)
    expect(screen.getByRole('heading', { name: 'Etiquetas' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Ajuda: Etiquetas' }),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Adicionar etiqueta' }),
    ).toHaveTextContent('+')
    expect(screen.queryByRole('listitem')).toBeNull()
    expect(screen.queryByLabelText('Nome')).toBeNull()
  })

  it('REQ-199: "+" abre o editor; confirmar adiciona ao fim; descartar fecha sem adicionar', async () => {
    const onChange = vi.fn()
    render(<Harness initial={['Fogo']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar etiqueta' }))
    fireEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.queryByLabelText('Nome')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar etiqueta' }))
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'Gelo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(onChange).toHaveBeenCalledWith(['Fogo', 'Gelo'])
    expect(await screen.findByText('Gelo')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nome')).toBeNull()
  })

  it('REQ-199: cada item tem "Editar etiqueta {nome}" e "Apagar etiqueta {nome}"', () => {
    render(<Harness initial={['Fogo', 'Gelo']} />)
    for (const name of ['Fogo', 'Gelo']) {
      expect(
        screen.getByRole('button', { name: `Editar etiqueta ${name}` }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: `Apagar etiqueta ${name}` }),
      ).toBeInTheDocument()
    }
  })

  it('REQ-199: editar reabre o editor com o valor atual e troca o item na mesma posição', async () => {
    const onChange = vi.fn()
    render(<Harness initial={['Fogo', 'Gelo']} onChange={onChange} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Editar etiqueta Fogo' }),
    )
    expect(screen.getByLabelText('Nome')).toHaveValue('Fogo')
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'Brasa' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(onChange).toHaveBeenCalledWith(['Brasa', 'Gelo'])
    expect(
      await screen.findByRole('button', { name: 'Editar etiqueta Brasa' }),
    ).toBeInTheDocument()
  })

  it('REQ-199: apagar tira o item da lista', async () => {
    const onChange = vi.fn()
    render(<Harness initial={['Fogo', 'Gelo']} onChange={onChange} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Apagar etiqueta Fogo' }),
    )
    expect(onChange).toHaveBeenCalledWith(['Gelo'])
    await waitFor(() => expect(screen.queryByText('Fogo')).toBeNull())
    expect(screen.getByText('Gelo')).toBeInTheDocument()
  })

  it('REQ-199: cada item tem uma alça "Reordenar etiqueta {nome}" para arrasto e teclado', () => {
    render(<Harness initial={['Fogo', 'Gelo']} />)
    const handle = screen.getByRole('button', {
      name: 'Reordenar etiqueta Fogo',
    })
    expect(handle).toHaveAttribute('aria-roledescription', 'sortable')
    expect(handle).toHaveAttribute('tabindex', '0')
  })

  it('REQ-199: a alça reordena pelo teclado (Espaço, seta, Espaço) e a ordem salva é a da lista', async () => {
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
    render(<Harness initial={['Fogo', 'Gelo', 'Raio']} onChange={onChange} />)
    const handle = screen.getByRole('button', {
      name: 'Reordenar etiqueta Fogo',
    })
    handle.focus()
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'Space', key: ' ' })
    })
    // O dnd-kit mede as linhas depois de pegar o item.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'ArrowDown', key: 'ArrowDown' })
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'Space', key: ' ' })
    })
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(['Gelo', 'Fogo', 'Raio']),
    )
  })
})
