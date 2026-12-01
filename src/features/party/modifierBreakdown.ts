import type { ModifierComponent } from '../../api/parties'

const addFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const multiplyFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Valor de uma parcela (REQ-151): só formata o sinal; o número vem pronto. */
export function formatComponent({
  operation,
  amount,
}: ModifierComponent): string {
  switch (operation) {
    case 'add':
      return amount < 0
        ? `−${addFormat.format(-amount)}`
        : `+${addFormat.format(amount)}`
    case 'multiply':
      return `×${multiplyFormat.format(amount)}`
    default: {
      const _exhaustive: never = operation
      return _exhaustive
    }
  }
}
