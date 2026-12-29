import { Fragment, useId, useState, type ReactNode } from 'react'
import type { Card, ClassDefinition } from '../../api/catalog'
import type {
  ClassTechnique,
  PartyMember,
  PrepareAction,
} from '../../api/parties'
import { Modal } from '../../ui/overlays/Modal'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { TermText } from '../../ui/TermText'
import { CopyChoices } from './CopyChoices'
import { MemberAvatar } from './MemberAvatar'
import { classGlyph } from './memberLabels'
import { ModifierList } from './ModifierList'
import { cardCount } from './techniqueText'
import './HostSummary.css'

export type UseTechnique = Extract<
  PrepareAction,
  { operation: 'useClassTechnique' }
>

/** Uma Técnica: custo, cartas a descartar e uso, ou o motivo recebido. */
function Technique({
  technique,
  member,
  cards,
  pending,
  onUse,
}: {
  technique: ClassTechnique
  member: PartyMember
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onUse: (action: UseTechnique) => void
}) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set())
  const { name, text, discardCount, vigorCost, playerClass } = technique
  const { handCopies } = member.player
  const discardCopyIds = handCopies
    .map(({ copyId }) => copyId)
    .filter((copyId) => picked.has(copyId))
  const ready = discardCopyIds.length === discardCount
  return (
    <div className="host-summary__technique">
      <h4>{name}</h4>
      <p>
        <TermText text={text} />
      </p>
      <p>
        <TermText
          text={`Custo: ${cardCount(discardCount)} da mão e ${vigorCost} de Vigor`}
        />
      </p>
      {technique.available ? (
        <>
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
          <button
            type="button"
            disabled={pending || !ready}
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
        </>
      ) : (
        <p className="host-summary__reason">{technique.unavailableReason}</p>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {children}
    </section>
  )
}

/** Resumo do host, aberto pelo avatar dele no cabeçalho (REQ-362). */
export function HostSummary({
  member,
  classes,
  cards,
  pending,
  onUse,
  onClose,
}: {
  member: PartyMember
  classes: ClassDefinition[]
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onUse: (action: UseTechnique) => void
  onClose: () => void
}) {
  const { player } = member
  const definition = (id: string) =>
    classes.find(({ playerClass }) => playerClass === id)
  const roles = [
    ...player.playerClasses.map(({ playerClass, deckLockMet }) => ({
      id: playerClass as string,
      name: definition(playerClass)?.name ?? '…',
      deckLockMet,
    })),
    ...player.specializations.map(
      ({ classId, specializationId, deckLockMet }) => ({
        id: `${classId}:${specializationId}`,
        name:
          definition(classId)?.specializations.find(
            ({ id }) => id === specializationId,
          )?.name ?? specializationId,
        deckLockMet,
      }),
    ),
  ]
  const sections: { title: string; content: ReactNode }[] = [
    {
      title: 'Classe',
      content: (
        <div className="host-summary__identity">
          <span className="host-summary__avatar">
            <MemberAvatar
              member={member}
              fallback={
                <span aria-hidden="true">{classGlyph(member, classes)}</span>
              }
            />
          </span>
          <ul>
            {roles.map(({ id, name }) => (
              <li key={id}>{name}</li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      title: 'Energia',
      content: (
        <ul className="hud-status">
          <li>
            <ResourceIcon
              resource="health"
              label={`${player.health}/${player.maxHealth}`}
            />
          </li>
          <li>
            <ResourceIcon resource="peak" label={`${player.peak}`} />
          </li>
          <li>
            <ResourceIcon resource="vigor" label={`${player.vigor}`} />
          </li>
        </ul>
      ),
    },
    {
      title: 'Modificadores',
      content: (
        <div className="hud-modifiers">
          <ModifierList player={player} />
        </div>
      ),
    },
    ...(player.classTechniques.length > 0
      ? [
          {
            title: 'Técnica de classe',
            content: player.classTechniques.map((technique) => (
              <Technique
                key={technique.playerClass}
                technique={technique}
                member={member}
                cards={cards}
                pending={pending}
                onUse={onUse}
              />
            )),
          },
        ]
      : []),
    {
      title: 'Travas',
      content: (
        <ul>
          {roles.map(({ id, name, deckLockMet }) => (
            <li key={id}>
              {name}: {deckLockMet ? 'trava cumprida' : 'trava não cumprida'}
            </li>
          ))}
        </ul>
      ),
    },
  ]
  return (
    <Modal open title={`Resumo de ${member.characterName}`} onClose={onClose}>
      <div className="host-summary">
        {sections.map(({ title, content }, index) => (
          <Fragment key={title}>
            {index > 0 && <hr />}
            <Section title={title}>{content}</Section>
          </Fragment>
        ))}
      </div>
    </Modal>
  )
}
