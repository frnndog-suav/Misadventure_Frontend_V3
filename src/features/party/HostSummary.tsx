import { Fragment, useId, type ReactNode } from 'react'
import type { ClassDefinition } from '../../api/catalog'
import type { ClassTechnique, PartyMember } from '../../api/parties'
import { effectMarkLabels } from '../../ui/labels'
import { Modal } from '../../ui/overlays/Modal'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { TermText } from '../../ui/TermText'
import { specializationOf } from './cardNames'
import { MemberAvatar } from './MemberAvatar'
import { classGlyph } from './memberLabels'
import { ModifierList } from './ModifierList'
import { cardCount } from './techniqueText'
import './HostSummary.css'

/** Técnica só para consulta: o uso fica na barra acima da mão (T-408). */
function Technique({ technique }: { technique: ClassTechnique }) {
  const { name, text, discardCount, vigorCost } = technique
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
      <p className="host-summary__reason">
        {technique.available
          ? 'Disponível na barra acima da mão.'
          : technique.unavailableReason}
      </p>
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
  onClose,
}: {
  member: PartyMember
  classes: ClassDefinition[]
  onClose: () => void
}) {
  const { player } = member
  const definition = (id: string) =>
    classes.find(({ playerClass }) => playerClass === id)
  const roles = [
    ...player.playerClasses.map(({ playerClass, deckLockMet }) => ({
      id: playerClass as string,
      name: definition(playerClass)?.name ?? '…',
      description: null,
      deckLockMet,
    })),
    ...player.specializations.map(
      ({ classId, specializationId, deckLockMet }) => {
        const specialization = specializationOf(
          classes,
          classId,
          specializationId,
        )
        return {
          id: `${classId}:${specializationId}`,
          name: specialization?.name ?? specializationId,
          description: specialization?.description ?? null,
          deckLockMet,
        }
      },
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
    // REQ-372: no solo, é aqui que o jogador vê os próprios status.
    ...(player.statuses.length > 0
      ? [
          {
            title: 'Status',
            content: (
              <ul>
                {player.statuses.map(({ statusId, mark, text, remaining }) => (
                  <li key={statusId}>
                    {effectMarkLabels[mark]}: {text}
                    {remaining !== null && ` (restantes: ${remaining})`}
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    ...(player.classTechniques.length > 0
      ? [
          {
            title: 'Técnica de classe',
            content: player.classTechniques.map((technique) => (
              <Technique key={technique.playerClass} technique={technique} />
            )),
          },
        ]
      : []),
    {
      title: 'Travas',
      content: (
        <ul>
          {roles.map(({ id, name, description, deckLockMet }) => (
            <li key={id}>
              {name}: {deckLockMet ? 'trava cumprida' : 'trava não cumprida'}
              {description && <p>{description}</p>}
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
