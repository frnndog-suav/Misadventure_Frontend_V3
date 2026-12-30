import { fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Modal } from './Modal'
import { Popover } from './Popover'
import { Tooltip } from './Tooltip'

function ModalHarness() {
  const [open, setOpen] = useState(false)
  return (
    <div data-testid="host">
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <Modal open={open} title="Exemplo" onClose={() => setOpen(false)}>
        <button type="button">Dentro</button>
      </Modal>
    </div>
  )
}

function PopoverHarness() {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  return (
    <div>
      <button ref={anchor} type="button" onClick={() => setOpen(true)}>
        Âncora
      </button>
      <p>Fora</p>
      <Popover
        open={open}
        anchor={anchor}
        title="Zona"
        onClose={() => setOpen(false)}
      >
        <button type="button">Ação</button>
        <Tooltip text="Dica">
          {(trigger) => (
            <button type="button" {...trigger}>
              Com dica
            </button>
          )}
        </Tooltip>
      </Popover>
    </div>
  )
}

function rect(r: Partial<DOMRect>): DOMRect {
  const base = {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
  }
  const full = { ...base, ...r }
  return { ...full, toJSON: () => full }
}

describe('REQ-137: modal', () => {
  it('REQ-137: renderiza no body, com aria-modal, título como nome e foco dentro', () => {
    render(<ModalHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const dialog = screen.getByRole('dialog', { name: 'Exemplo' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByTestId('host')).not.toContainElement(dialog)
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
  })

  it('REQ-233: aberto de dentro de um <dialog> aberto, entra nele para ficar acima da camada do topo', () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <dialog open aria-label="Nativo">
          <button type="button" onClick={() => setOpen(true)}>
            Abrir
          </button>
          <Modal open={open} title="Interno" onClose={() => setOpen(false)}>
            <p>Conteúdo</p>
          </Modal>
        </dialog>
      )
    }
    render(<Host />)
    const opener = screen.getByRole('button', { name: 'Abrir' })
    opener.focus()
    fireEvent.click(opener)
    expect(screen.getByRole('dialog', { name: 'Nativo' })).toContainElement(
      screen.getByRole('dialog', { name: 'Interno' }),
    )
  })

  it('REQ-137: Tab fica preso dentro do modal', () => {
    render(<ModalHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const dialog = screen.getByRole('dialog', { name: 'Exemplo' })
    const inside = screen.getByRole('button', { name: 'Dentro' })
    const close = screen.getByRole('button', { name: 'Fechar' })
    // "Fechar" é o primeiro focável (cabeçalho) e "Dentro" o último.
    inside.focus()
    fireEvent.keyDown(dialog, { key: 'Tab' })
    expect(close).toHaveFocus()
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true })
    expect(inside).toHaveFocus()
  })

  it.each([
    [
      'Esc',
      () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' }),
    ],
    [
      'Fechar',
      () => fireEvent.click(screen.getByRole('button', { name: 'Fechar' })),
    ],
  ])('REQ-137: %s fecha e devolve o foco a quem abriu', (_, act) => {
    render(<ModalHarness />)
    const opener = screen.getByRole('button', { name: 'Abrir' })
    opener.focus()
    fireEvent.click(opener)
    act()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })
})

describe('REQ-137: modal aberto quando o <dialog> com o foco sai da tela', () => {
  function Swap() {
    const [next, setNext] = useState(false)
    return next ? (
      <Modal open title="Seguinte" onClose={() => {}}>
        <button type="button">Dentro</button>
      </Modal>
    ) : (
      <dialog open>
        <button type="button" onClick={() => setNext(true)}>
          Trocar
        </button>
      </dialog>
    )
  }

  it('REQ-137: o modal aparece na página, não dentro do <dialog> removido', () => {
    render(<Swap />)
    const button = screen.getByRole('button', { name: 'Trocar' })
    button.focus()
    fireEvent.click(button)
    expect(screen.getByRole('dialog', { name: 'Seguinte' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
  })
})

describe('REQ-137: popover', () => {
  it('REQ-137: renderiza no body, sem aria-modal, com o título como nome', () => {
    render(<PopoverHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Âncora' }))
    const dialog = screen.getByRole('dialog', { name: 'Zona' })
    expect(dialog).not.toHaveAttribute('aria-modal')
    expect(dialog.parentElement).toBe(document.body)
  })

  it.each([
    [
      'Esc',
      () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' }),
    ],
    [
      'Fechar',
      () => fireEvent.click(screen.getByRole('button', { name: 'Fechar' })),
    ],
    ['clique fora', () => fireEvent.pointerDown(screen.getByText('Fora'))],
  ])('REQ-137: %s fecha e devolve o foco à âncora', (_, act) => {
    render(<PopoverHarness />)
    const anchor = screen.getByRole('button', { name: 'Âncora' })
    anchor.focus()
    fireEvent.click(anchor)
    act()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(anchor).toHaveFocus()
  })

  it('REQ-137: clique dentro não fecha', () => {
    render(<PopoverHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Âncora' }))
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Ação' }))
    expect(screen.getByRole('dialog', { name: 'Zona' })).toBeInTheDocument()
  })

  it('REQ-137: fica abaixo da âncora sem cobri-la e dentro da janela', () => {
    render(<PopoverHarness />)
    const anchor = screen.getByRole('button', { name: 'Âncora' })
    anchor.getBoundingClientRect = () =>
      rect({
        top: 100,
        bottom: 140,
        left: 1000,
        right: 1100,
        width: 100,
        height: 40,
      })
    const proto = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = function () {
      return this.getAttribute('role') === 'dialog'
        ? rect({ width: 300, height: 200 })
        : proto.call(this)
    }
    try {
      fireEvent.click(anchor)
      const dialog = screen.getByRole('dialog', { name: 'Zona' })
      expect(parseFloat(dialog.style.top)).toBeGreaterThanOrEqual(140)
      expect(parseFloat(dialog.style.left) + 300).toBeLessThanOrEqual(
        window.innerWidth,
      )
    } finally {
      HTMLElement.prototype.getBoundingClientRect = proto
    }
  })

  it('REQ-137: sem espaço abaixo, abre acima da âncora', () => {
    render(<PopoverHarness />)
    const anchor = screen.getByRole('button', { name: 'Âncora' })
    const bottom = window.innerHeight - 10
    anchor.getBoundingClientRect = () =>
      rect({
        top: bottom - 40,
        bottom,
        left: 10,
        right: 110,
        width: 100,
        height: 40,
      })
    const proto = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = function () {
      return this.getAttribute('role') === 'dialog'
        ? rect({ width: 300, height: 200 })
        : proto.call(this)
    }
    try {
      fireEvent.click(anchor)
      const dialog = screen.getByRole('dialog', { name: 'Zona' })
      expect(parseFloat(dialog.style.top) + 200).toBeLessThanOrEqual(
        bottom - 40,
      )
    } finally {
      HTMLElement.prototype.getBoundingClientRect = proto
    }
  })
})

describe('REQ-137: tooltip', () => {
  function Harness() {
    return (
      <div data-testid="host">
        <Tooltip text="Ouro">
          {(props) => (
            <button type="button" {...props}>
              10
            </button>
          )}
        </Tooltip>
      </div>
    )
  }

  it('REQ-137: abre ao passar o mouse, ligado por aria-describedby, no body', () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: '10' })
    fireEvent.mouseEnter(trigger)
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('Ouro')
    expect(trigger).toHaveAccessibleDescription('Ouro')
    expect(screen.getByTestId('host')).not.toContainElement(tip)
    fireEvent.mouseLeave(trigger)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-137: abre ao focar e some ao sair do foco ou com Esc', () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: '10' })
    fireEvent.focus(trigger)
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.focus(trigger)
    fireEvent.blur(trigger)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-137: dentro de um popover, Esc com o tooltip aberto fecha só o tooltip; o próximo Esc fecha o popover', () => {
    render(<PopoverHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Âncora' }))
    const trigger = screen.getByRole('button', { name: 'Com dica' })
    fireEvent.focus(trigger)
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('REQ-309: largura do modal', () => {
  it('REQ-309: sem tamanho, o modal é médio; com tamanho, usa o pedido', () => {
    const { rerender } = render(
      <Modal open title="Exemplo" onClose={() => {}}>
        x
      </Modal>,
    )
    expect(screen.getByRole('dialog')).toHaveClass('overlay-modal--medium')
    rerender(
      <Modal open title="Exemplo" size="wide" onClose={() => {}}>
        x
      </Modal>,
    )
    expect(screen.getByRole('dialog')).toHaveClass('overlay-modal--wide')
  })
})

describe('REQ-330: fechar é só um "X"', () => {
  it.each([
    ['modal', <ModalHarness key="m" />, 'Abrir'],
    ['popover', <PopoverHarness key="p" />, 'Âncora'],
  ])('REQ-330: no %s, sem a palavra escrita', (_, harness, opener) => {
    render(harness)
    fireEvent.click(screen.getByRole('button', { name: opener }))
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveTextContent(
      /^✕$/,
    )
    expect(screen.queryByText('Fechar')).toBeNull()
  })
})
