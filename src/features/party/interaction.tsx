import {
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import type { Card } from '../../api/catalog'
import type { PartyAction, PartyMember, PlayerState } from '../../api/parties'
import { Popover } from '../../ui/overlays/Popover'
import { AbilityControl } from './CombatPanel'
import { EffectActivation, type ActivateEffect } from './EffectsPanel'
import './interaction.css'

type Activation = PlayerState['activatableEffects'][number]
type Ability = NonNullable<PlayerState['usableAbilities']>[number]

/** Sufixo do nome acessível de uma carta com interação (REQ-296). */
export const interactionSuffix = ', tem ação'

/** Intenções do host com `prepare` disponível (REQ-296); `null` sem elas. */
export type InteractionControls = {
  host: PartyMember
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onActivate: ActivateEffect
  onUseAbility: (action: PartyAction) => void
}

/**
 * Mini menu de uma carta (REQ-296): as interações vêm prontas do backend
 * (`activatableEffects`, `usableAbilities`); os filtros só escolhem as da carta.
 * `anchor` é o elemento da carta, que recebe o foco de volta ao fechar.
 */
export function useInteractionMenu(
  anchor: RefObject<HTMLElement | null>,
  controls: InteractionControls | null,
  title: string,
  isEffect: (activation: Activation) => boolean,
  isAbility: (ability: Ability) => boolean,
): {
  active: boolean
  open: () => void
  /** Enter ou Espaço na própria carta abrem o mini menu. */
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  menu: ReactNode
} {
  const [open, setOpen] = useState(false)
  const player = controls?.host.player
  const ready = player?.availableActions.includes('prepare') ?? false
  const effects = ready
    ? (player?.activatableEffects.filter(isEffect) ?? [])
    : []
  const abilities = ready
    ? (player?.usableAbilities?.filter(isAbility) ?? [])
    : []
  const active = controls !== null && effects.length + abilities.length > 0
  const close = () => setOpen(false)
  const menu = active && open && (
    <Popover
      open
      anchor={anchor}
      title={title}
      onClose={close}
      restoreFocusOnOutsidePress
    >
      <ul className="campaign-controls">
        {effects.map((activation) => (
          <EffectActivation
            key={JSON.stringify([activation.cardId, activation.effectIndex])}
            activation={activation}
            hand={controls.host.player.hand}
            cards={controls.cards}
            pending={controls.pending}
            button={`Ativar efeito ${activation.effectIndex + 1}`}
            onActivate={(action, onSuccess) => {
              controls.onActivate(action, onSuccess)
              close()
            }}
          />
        ))}
      </ul>
      {abilities.map((option) => (
        <AbilityControl
          key={JSON.stringify(option)}
          option={option}
          host={controls.host}
          cards={controls.cards}
          pending={controls.pending}
          onAction={(action) => {
            controls.onUseAbility(action)
            close()
          }}
        />
      ))}
    </Popover>
  )
  return {
    active,
    open: () => setOpen(true),
    onKeyDown: (event) => {
      if (
        active &&
        event.target === event.currentTarget &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        event.preventDefault()
        setOpen(true)
      }
    },
    menu,
  }
}
