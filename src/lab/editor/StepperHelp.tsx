import { HelpBadge } from '../../ui/HelpBadge'
import { useInStepper } from '../../ui/stepperContext'

/** "?" ao lado do rótulo de um campo de stepper (REQ-201); fora do stepper, a ajuda segue como texto. */
export function StepperHelp({ label, help }: { label: string; help?: string }) {
  const inStepper = useInStepper()
  return inStepper && help ? <HelpBadge label={label}>{help}</HelpBadge> : null
}
