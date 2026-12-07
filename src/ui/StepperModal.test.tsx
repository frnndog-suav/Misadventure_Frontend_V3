import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { StepperModal, StepSection } from './StepperModal'

const steps = [
  { id: 'basics', label: 'Básico' },
  { id: 'description', label: 'Descrição' },
  { id: 'review', label: 'Revisão' },
]

function Harness({
  onFinish = () => {},
  onClose = () => {},
}: {
  onFinish?: () => void
  onClose?: () => void
}) {
  const [index, setIndex] = useState(0)
  return (
    <StepperModal
      open
      title="Nova habilidade"
      steps={steps}
      stepIndex={index}
      onStepChange={setIndex}
      onFinish={onFinish}
      onClose={onClose}
    >
      <StepSection title={`Seção de ${steps[index].label}`}>
        <p>Conteúdo {index}</p>
      </StepSection>
    </StepperModal>
  )
}

describe('StepperModal', () => {
  it('REQ-201: mostra o indicador de etapas com a atual marcada e o conteúdo em seção com título', () => {
    render(<Harness />)
    const dialog = screen.getByRole('dialog', { name: 'Nova habilidade' })
    const indicator = within(dialog).getByRole('list', { name: 'Etapas' })
    const items = within(indicator).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      '1Básico',
      '2Descrição',
      '3Revisão',
    ])
    expect(items[0]).toHaveAttribute('aria-current', 'step')
    expect(items[1]).not.toHaveAttribute('aria-current')
    expect(
      within(dialog).getByRole('region', { name: 'Seção de Básico' }),
    ).toHaveTextContent('Conteúdo 0')
  })

  it('REQ-201: o rodapé tem Voltar (desligado na primeira etapa) e Avançar; Avançar vira Concluir na última', () => {
    const onFinish = vi.fn()
    render(<Harness onFinish={onFinish} />)
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Concluir' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Avançar' }))
    expect(screen.getByText('Conteúdo 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Avançar' }))
    expect(screen.queryByRole('button', { name: 'Avançar' })).toBeNull()
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent(
      'Revisão',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByText('Conteúdo 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Avançar' }))

    expect(onFinish).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('REQ-201: Esc e Fechar chamam onClose', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('REQ-201: fechado, não renderiza nada', () => {
    render(
      <StepperModal
        open={false}
        title="X"
        steps={steps}
        stepIndex={0}
        onStepChange={() => {}}
        onFinish={() => {}}
        onClose={() => {}}
      >
        <p>oculto</p>
      </StepperModal>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
