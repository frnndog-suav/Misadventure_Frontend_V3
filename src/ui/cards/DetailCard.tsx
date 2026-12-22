import type { KeyboardEvent, RefCallback } from 'react'
import type { Card } from '../../api/catalog'
import { cardTitle, useCardDetail } from './cardDetail'
import { FullCard } from './FullCard'

/** Carta com destaque e mini menu (REQ-296, REQ-297): clique e Enter abrem o menu. */
export type CardInteraction = {
  /** Recebe o elemento da carta, âncora do mini menu. */
  anchorRef: RefCallback<HTMLElement>
  /** Nome acessível com o sufixo ", tem ação". */
  label: string
  open: () => void
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
}

/** Carta completa que abre o modal de detalhe (REQ-129). */
export function DetailCard({
  card,
  framed = false,
  inHand = false,
  interaction,
}: {
  card: Card
  framed?: boolean
  /** Carta do leque (REQ-300). */
  inHand?: boolean
  interaction?: CardInteraction
}) {
  const { ref, handlers, modal, hasInfo, openInfo, info } =
    useCardDetail<HTMLDivElement>(card, framed)
  return (
    <>
      <div
        ref={(node) => {
          ref.current = node
          interaction?.anchorRef(node)
        }}
        {...handlers}
        onClick={interaction?.open ?? (hasInfo ? openInfo : undefined)}
        {...(interaction && { 'data-interaction': '' })}
        onKeyDown={(event) => {
          if (interaction) {
            interaction.onKeyDown(event)
            if (event.defaultPrevented) return
          }
          if (
            hasInfo &&
            event.target === event.currentTarget &&
            (event.key === 'Enter' || event.key === ' ')
          ) {
            event.preventDefault()
            openInfo()
          } else handlers.onKeyDown(event)
        }}
        className="detail-card"
        role="group"
        aria-label={interaction?.label ?? cardTitle(card)}
        tabIndex={0}
      >
        <FullCard card={card} framed={framed} inHand={inHand} />
      </div>
      {modal}
      {hasInfo && info}
    </>
  )
}
