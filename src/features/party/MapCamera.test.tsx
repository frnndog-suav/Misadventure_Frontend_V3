import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MapCamera } from './MapCamera'

function setup(centerOnTrigger?: boolean) {
  const onZone = vi.fn()
  render(
    <MapCamera centerOnTrigger={centerOnTrigger}>
      <button type="button" onClick={onZone}>
        Zona A
      </button>
      <button type="button" aria-current="location">
        Zona B
      </button>
    </MapCamera>,
  )
  const camera = screen.getByRole('group', { name: 'Câmera do mapa' })
  const content = camera.querySelector<HTMLElement>('[data-camera-content]')
  if (content === null) throw new Error('sem conteúdo')
  return { camera, content, onZone }
}

describe('MapCamera', () => {
  it('REQ-140: começa em 100% e os botões mudam o zoom em passos de 10%', () => {
    setup()
    expect(screen.getByText('100%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Aproximar' }))
    expect(screen.getByText('110%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Afastar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Afastar' }))
    expect(screen.getByText('90%')).toBeInTheDocument()
  })

  it('REQ-140: o zoom não passa de 50% nem de 200%', () => {
    setup()
    const zoomIn = screen.getByRole('button', { name: 'Aproximar' })
    const zoomOut = screen.getByRole('button', { name: 'Afastar' })
    for (let i = 0; i < 15; i++) fireEvent.click(zoomIn)
    expect(screen.getByText('200%')).toBeInTheDocument()
    expect(zoomIn).toBeDisabled()
    for (let i = 0; i < 20; i++) fireEvent.click(zoomOut)
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(zoomOut).toBeDisabled()
  })

  it('REQ-140: a roda muda o zoom em torno do ponteiro e não rola a página', () => {
    const { camera, content } = setup()
    const wheel = new WheelEvent('wheel', {
      deltaY: -100,
      clientX: 100,
      clientY: 50,
      bubbles: true,
      cancelable: true,
    })
    act(() => {
      camera.dispatchEvent(wheel)
    })
    expect(wheel.defaultPrevented).toBe(true)
    expect(screen.getByText('110%')).toBeInTheDocument()
    // O ponto sob o ponteiro (100, 50) fica parado: pan = p − p × 1,1.
    expect(content.style.transform).toBe('translate(-10px, -5px) scale(1.1)')
  })

  it('REQ-140: arrastar mais de 5 px move a câmera e não conta como clique', () => {
    const { camera, content, onZone } = setup()
    const zone = screen.getByRole('button', { name: 'Zona A' })
    fireEvent.pointerDown(zone, { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerMove(camera, { clientX: 40, clientY: 30 })
    fireEvent.pointerUp(camera, { clientX: 40, clientY: 30 })
    fireEvent.click(zone)
    expect(onZone).not.toHaveBeenCalled()
    expect(content.style.transform).toBe('translate(30px, 20px) scale(1)')
  })

  it('REQ-140: um arrasto de até 5 px ainda é clique', () => {
    const { camera, onZone } = setup()
    const zone = screen.getByRole('button', { name: 'Zona A' })
    fireEvent.pointerDown(zone, { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerMove(camera, { clientX: 13, clientY: 14 })
    fireEvent.pointerUp(camera, { clientX: 13, clientY: 14 })
    fireEvent.click(zone)
    expect(onZone).toHaveBeenCalledTimes(1)
  })

  it('REQ-298: o arrasto nativo de texto ou imagem não começa no mapa', () => {
    setup()
    const zone = screen.getByRole('button', { name: 'Zona A' })
    // `false` = a ação padrão do navegador foi cancelada.
    expect(fireEvent.dragStart(zone)).toBe(false)
  })

  it('REQ-140: com o foco no mapa, "+", "−" e as setas mudam a câmera', () => {
    const { camera, content } = setup()
    fireEvent.keyDown(camera, { key: '+' })
    expect(screen.getByText('110%')).toBeInTheDocument()
    fireEvent.keyDown(camera, { key: '-' })
    fireEvent.keyDown(camera, { key: '−' })
    expect(screen.getByText('90%')).toBeInTheDocument()
    fireEvent.keyDown(camera, { key: 'ArrowRight' })
    fireEvent.keyDown(camera, { key: 'ArrowDown' })
    expect(content.style.transform).toBe('translate(-40px, -40px) scale(0.9)')
  })

  it('REQ-140 e REQ-295: "Centralizar em mim" leva a zona do host ao centro da área livre', () => {
    const { camera, content } = setup()
    // Só a área livre conta: o mapa vai além dela, por baixo da mão.
    const free =
      camera.parentElement!.querySelector<HTMLElement>('[data-camera-free]')!
    vi.spyOn(camera, 'clientWidth', 'get').mockReturnValue(900)
    vi.spyOn(free, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(free, 'clientHeight', 'get').mockReturnValue(200)
    const here = screen.getByRole('button', { name: 'Zona B' })
    vi.spyOn(here, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(300, 100, 100, 40),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Centralizar em mim' }))
    expect(content.style.transform).toBe('translate(-150px, -20px) scale(1)')
  })

  it('REQ-295: ao abrir com o gatilho ligado, a câmera já centra na zona do host', () => {
    vi.restoreAllMocks()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return this.getAttribute('aria-current') === 'location'
          ? new DOMRect(300, 100, 100, 40)
          : new DOMRect(0, 0, 0, 0)
      },
    )
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200)
    const { content } = setup(true)
    expect(content.style.transform).toBe('translate(-150px, -20px) scale(1)')
    vi.restoreAllMocks()
  })

  it('REQ-295: com o gatilho desligado a câmera não se move sozinha; ao ligar, centra', () => {
    vi.restoreAllMocks()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return this.getAttribute('aria-current') === 'location'
          ? new DOMRect(300, 100, 100, 40)
          : new DOMRect(0, 0, 0, 0)
      },
    )
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200)
    const onZone = vi.fn()
    const view = (on: boolean) => (
      <MapCamera centerOnTrigger={on}>
        <button type="button" onClick={onZone}>
          Zona A
        </button>
        <button type="button" aria-current="location">
          Zona B
        </button>
      </MapCamera>
    )
    const { rerender, container } = render(view(false))
    const content = container.querySelector<HTMLElement>(
      '[data-camera-content]',
    )
    expect(content?.style.transform).toBe('translate(0px, 0px) scale(1)')
    rerender(view(true))
    expect(content?.style.transform).toBe('translate(-150px, -20px) scale(1)')
    vi.restoreAllMocks()
  })
})
