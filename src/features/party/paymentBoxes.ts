import type { Box } from './FlyingCard'

/** Onde estavam as cartas da área de pagamento; `null`: fora da vista. */
export type PaymentBoxes = {
  cards: ReadonlyMap<string, Box | null>
  /** Lugar de uma carta no centro da área. */
  center: Box | null
}

/** Mede as cartas do pagamento antes de a tela do encontro sair (T-391). */
export function measurePayment(root: ParentNode): PaymentBoxes {
  const area = root.querySelector('.event-drop')?.getBoundingClientRect()
  const cards = new Map<string, Box | null>()
  root.querySelectorAll<HTMLElement>('[data-payment-card]').forEach((node) => {
    const { x, y, width, height } = node.getBoundingClientRect()
    const clip = node.closest('.event-drop')?.getBoundingClientRect()
    const seen = width > 0 && clip && x + width > clip.left && x < clip.right
    cards.set(node.dataset.paymentCard!, seen ? { x, y, width, height } : null)
  })
  const height = (area?.height ?? 0) * 0.8
  const width = (height * 848) / 1264
  return {
    cards,
    center:
      area && height > 0
        ? {
            x: area.x + (area.width - width) / 2,
            y: area.y + (area.height - height) / 2,
            width,
            height,
          }
        : null,
  }
}
