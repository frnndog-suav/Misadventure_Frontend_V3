import {
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import type { Card, EquipmentSlot } from '../../api/catalog'
import type { PartyAction, PartyMember, PlayerState } from '../../api/parties'
import { Popover } from '../../ui/overlays/Popover'
import { AbilityControl } from './CombatPanel'
import { EffectActivation, type ActivateEffect } from './EffectsPanel'
import type { HandCommand } from './eventPayment'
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
  /** Nome de quem pode receber um efeito (REQ-372). */
  allyName?: (id: string) => string
  onUseAbility: (action: PartyAction) => void
  /** "Guardar {nome}" da carta em uso (REQ-309). */
  onUnequip?: (slot: EquipmentSlot, cardId: string) => void
}

/**
 * Mini menu de uma carta (REQ-296): as interações vêm prontas do backend
 * (`activatableEffects`, `usableAbilities`); os filtros só escolhem as da carta.
 * `anchor` é o elemento da carta, que recebe o foco de volta ao fechar.
 * `command` entra no menu sem dar destaque à carta (REQ-309); `payments`, os
 * pagamentos com a carta da mão, dão destaque e valem sem `prepare` (REQ-336).
 */
export function useInteractionMenu(
  anchor: RefObject<HTMLElement | null>,
  controls: InteractionControls | null,
  title: string,
  isEffect: (activation: Activation) => boolean,
  isAbility: (ability: Ability) => boolean,
  command?: { label: string; run: () => void },
  payments: readonly HandCommand[] = [],
): {
  /** Há efeito ou habilidade: a carta ganha o destaque (REQ-296). */
  active: boolean
  /** Há o que mostrar no mini menu. */
  hasMenu: boolean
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
  const active =
    payments.length > 0 ||
    (controls !== null && effects.length + abilities.length > 0)
  const hasMenu = active || (controls !== null && command !== undefined)
  const close = () => setOpen(false)
  const menu = hasMenu && (
    <Popover
      open={open}
      anchor={anchor}
      title={title}
      className="game-menu"
      onClose={close}
      restoreFocusOnOutsidePress
    >
      {payments.map(({ label, disabled, run }) => (
        <button
          key={label}
          type="button"
          disabled={disabled}
          onClick={() => {
            run()
            close()
          }}
        >
          {label}
        </button>
      ))}
      {controls && effects.length > 0 && (
        <ul className="campaign-controls">
          {effects.map((activation) => (
            <EffectActivation
              key={JSON.stringify([activation.cardId, activation.effectIndex])}
              activation={activation}
              hand={controls.host.player.hand}
              cards={controls.cards}
              pending={controls.pending}
              allyName={controls.allyName}
              button={`Ativar efeito ${activation.effectIndex + 1}`}
              onActivate={(action, onSuccess) => {
                controls.onActivate(action, onSuccess)
                close()
              }}
            />
          ))}
        </ul>
      )}
      {controls &&
        abilities.map((option) => (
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
      {controls && command && (
        <button
          type="button"
          disabled={controls.pending}
          onClick={() => {
            command.run()
            close()
          }}
        >
          {command.label}
        </button>
      )}
    </Popover>
  )
  return {
    active,
    hasMenu,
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
