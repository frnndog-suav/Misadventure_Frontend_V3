import { useId } from 'react'
import { Modal } from '../../ui/overlays/Modal'
import './ZoneChoice.css'

export type ZoneChoiceOption = {
  id: string
  label: string
  description?: string
  icon?: string
}

export function ChoiceCard({
  option: { label, description, icon },
  disabled,
  onChoose,
}: {
  option: ZoneChoiceOption
  disabled: boolean
  onChoose: () => void
}) {
  const descriptionId = useId()
  return (
    <button
      type="button"
      className="zone-choice__card"
      aria-label={label}
      aria-describedby={description ? descriptionId : undefined}
      disabled={disabled}
      onClick={onChoose}
    >
      {icon && <img src={icon} alt="" />}
      <strong>{label}</strong>
      {description && <span id={descriptionId}>{description}</span>}
    </button>
  )
}

/** Escolha de uma ação da zona, um cartão por opção (REQ-353). */
export function ZoneChoice({
  title,
  options,
  pending,
  onChoose,
  onClose,
}: {
  title: string
  options: readonly ZoneChoiceOption[]
  pending: boolean
  onChoose: (id: string) => void
  onClose: () => void
}) {
  return (
    <Modal open title={title} onClose={onClose}>
      <div className="zone-choice" role="group" aria-label={title}>
        {options.map((option) => (
          <ChoiceCard
            key={option.id}
            option={option}
            disabled={pending}
            onChoose={() => onChoose(option.id)}
          />
        ))}
      </div>
      <div className="zone-choice__actions">
        <button type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}
