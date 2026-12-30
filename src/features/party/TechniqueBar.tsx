import { useState } from 'react'
import type { Card, ClassDefinition } from '../../api/catalog'
import type {
  ClassTechnique,
  PartyMember,
  PrepareAction,
} from '../../api/parties'
import { Modal } from '../../ui/overlays/Modal'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { TermText } from '../../ui/TermText'
import { CopyChoices } from './CopyChoices'
import { cardCount } from './techniqueText'
import './TechniqueBar.css'

export type UseTechnique = Extract<
  PrepareAction,
  { operation: 'useClassTechnique' }
>

/** Escolha das cartas a descartar e uso de uma Técnica (REQ-362). */
function TechniqueForm({
  technique,
  member,
  cards,
  pending,
  onUse,
  onCancel,
}: {
  technique: ClassTechnique
  member: PartyMember
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onUse: (action: UseTechnique) => void
  onCancel: () => void
}) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set())
  const { name, text, discardCount, vigorCost, playerClass } = technique
  const { handCopies } = member.player
  const discardCopyIds = handCopies
    .map(({ copyId }) => copyId)
    .filter((copyId) => picked.has(copyId))
  const ready = discardCopyIds.length === discardCount
  return (
    <div className="technique-form">
      <p>
        <TermText text={text} />
      </p>
      <p>
        <TermText
          text={`Custo: ${cardCount(discardCount)} da mão e ${vigorCost} de Vigor`}
        />
      </p>
      <fieldset disabled={pending}>
        <legend>
          Cartas para descartar: {discardCopyIds.length} de {discardCount}{' '}
          escolhidas
        </legend>
        <CopyChoices
          copies={handCopies}
          cards={cards}
          picked={picked}
          full={ready}
          onChange={setPicked}
        />
      </fieldset>
      <div className="technique-form__actions">
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="button"
          disabled={pending || !ready || !technique.available}
          onClick={() =>
            onUse({
              type: 'prepare',
              operation: 'useClassTechnique',
              playerClass,
              discardCopyIds,
            })
          }
        >
          Usar {name}
        </button>
      </div>
    </div>
  )
}

/** Técnicas do jogador logo acima da mão, no mapa e no evento (T-408). */
export function TechniqueBar({
  member,
  classes,
  cards,
  pending,
  onUse,
}: {
  member: PartyMember
  classes: readonly ClassDefinition[]
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onUse: (action: UseTechnique, onSuccess: () => void) => void
}) {
  const [openClass, setOpenClass] = useState<string>()
  const techniques = member.player.classTechniques
  if (techniques.length === 0) return null
  const open = techniques.find(({ playerClass }) => playerClass === openClass)
  const close = () => setOpenClass(undefined)
  return (
    <section className="technique-bar" aria-label="Técnicas de classe">
      {techniques.map((technique) => {
        const { playerClass, name, discardCount, vigorCost, available } =
          technique
        const repeated =
          techniques.filter((other) => other.name === name).length > 1
        const label = repeated
          ? `${name} (${classes.find((c) => c.playerClass === playerClass)?.name ?? '…'})`
          : name
        const off = !available || pending
        return (
          <Tooltip
            key={playerClass}
            text={
              available ? (
                <TermText text={technique.text} />
              ) : (
                technique.unavailableReason
              )
            }
          >
            {(trigger) => (
              // `aria-disabled`: o motivo continua ao alcance do foco.
              <button
                {...trigger}
                type="button"
                aria-label={label}
                aria-disabled={off || undefined}
                aria-haspopup="dialog"
                onClick={() => {
                  if (!off) setOpenClass(playerClass)
                }}
              >
                {/* Arte pendente do autor: moldura neutra com o rótulo visível. */}
                <span className="technique-bar__icon" aria-hidden="true" />
                <span className="technique-bar__name">{label}</span>
                <small>
                  {cardCount(discardCount)} · {vigorCost} de Vigor
                </small>
              </button>
            )}
          </Tooltip>
        )
      })}
      <Modal
        open={open !== undefined}
        title={open?.name ?? ''}
        size="narrow"
        onClose={close}
      >
        {open && (
          <TechniqueForm
            key={open.playerClass}
            technique={open}
            member={member}
            cards={cards}
            pending={pending}
            onUse={(action) => onUse(action, close)}
            onCancel={close}
          />
        )}
      </Modal>
    </section>
  )
}
