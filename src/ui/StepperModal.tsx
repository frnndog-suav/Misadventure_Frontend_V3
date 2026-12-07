import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Modal } from './overlays/Modal'
import { InStepper } from './stepperContext'
import './kit.css'

const firstField = 'textarea, select'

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
  nextDisabled = false,
  children,
}: {
  open: boolean
  title: string
  steps: readonly StepperStep[]
  stepIndex: number
  onStepChange: (index: number) => void
  onFinish: () => void
  onClose: () => void
  /** Liga a validação de quem chama: desliga Avançar (ou Concluir) na etapa atual. */
  nextDisabled?: boolean
  children: ReactNode
}) {
  const isLast = stepIndex >= steps.length - 1
  const content = useRef<HTMLDivElement>(null)
  // O primeiro campo de texto ou seleção recebe o foco a cada etapa (a abertura fica com o Modal).
  useEffect(() => {
    if (stepIndex > 0)
      content.current?.querySelector<HTMLElement>(firstField)?.focus()
  }, [stepIndex])
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      backdropClassName="stepper-backdrop"
      initialFocus={`.stepper__content ${firstField.replaceAll(', ', ', .stepper__content ')}`}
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
        <div className="stepper__content" ref={content}>
          <InStepper value={true}>{children}</InStepper>
        </div>
        <div className="stepper__footer">
          <button
            type="button"
            disabled={stepIndex <= 0}
            onClick={() => onStepChange(stepIndex - 1)}
          >
            Voltar
          </button>
          {isLast ? (
            <button type="button" disabled={nextDisabled} onClick={onFinish}>
              Concluir
            </button>
          ) : (
            <button
              type="button"
              disabled={nextDisabled}
              onClick={() => onStepChange(stepIndex + 1)}
            >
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
