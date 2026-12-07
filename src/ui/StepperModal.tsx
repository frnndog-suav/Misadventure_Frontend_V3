import { useId, type ReactNode } from 'react'
import { Modal } from './overlays/Modal'
import './kit.css'

export type StepperStep = { id: string; label: string }

/**
 * Modal padrão dos fluxos em etapas (REQ-201, D-87): largo, indicador de
 * etapas no topo, conteúdo em seções e rodapé fixo com Voltar e Avançar (na
 * última etapa, Concluir). A etapa atual e a validação são de quem chama.
 */
export function StepperModal({
  open,
  title,
  steps,
  stepIndex,
  onStepChange,
  onFinish,
  onClose,
  children,
}: {
  open: boolean
  title: string
  steps: readonly StepperStep[]
  stepIndex: number
  onStepChange: (index: number) => void
  onFinish: () => void
  onClose: () => void
  children: ReactNode
}) {
  const isLast = stepIndex >= steps.length - 1
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      backdropClassName="stepper-backdrop"
    >
      <div className="stepper">
        <ol className="stepper__steps" aria-label="Etapas">
          {steps.map((step, index) => (
            <li
              key={step.id}
              className="stepper__step"
              aria-current={index === stepIndex ? 'step' : undefined}
            >
              <span className="stepper__number">{index + 1}</span>
              {step.label}
            </li>
          ))}
        </ol>
        <div className="stepper__content">{children}</div>
        <div className="stepper__footer">
          <button
            type="button"
            disabled={stepIndex <= 0}
            onClick={() => onStepChange(stepIndex - 1)}
          >
            Voltar
          </button>
          {isLast ? (
            <button type="button" onClick={onFinish}>
              Concluir
            </button>
          ) : (
            <button type="button" onClick={() => onStepChange(stepIndex + 1)}>
              Avançar
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}

/** Seção com título dentro de uma etapa. */
export function StepSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <section className="step-section" aria-labelledby={titleId}>
      <h3 id={titleId}>{title}</h3>
      {children}
    </section>
  )
}
