import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import type { Card } from '../../api/catalog'
import type {
  ObjectiveStep,
  PartyMember,
  PartyObjectives,
} from '../../api/parties'
import { nameOf } from './cardNames'

type Names = {
  cards: ReadonlyMap<string, Card>
  members: PartyMember[]
}

const statusLabel = { completed: 'Concluído', current: 'Atual' } as const

function Status({ status }: { status: keyof typeof statusLabel }) {
  return (
    <span className={`objectives__status objectives__status--${status}`}>
      {statusLabel[status]}
    </span>
  )
}

function Step({ step, cards, members }: { step: ObjectiveStep } & Names) {
  switch (step.type) {
    case 'gatherItems':
      return (
        <li>
          Reunir os itens <Status status={step.status} />
          {step.status === 'current' && (
            <>
              {step.items.map(({ cardId, required }) => (
                <p key={cardId}>
                  {required}× {nameOf(cards, cardId)}
                </p>
              ))}
              {step.members.flatMap(({ memberId, items }) =>
                items.map(({ cardId, quantity, missing }) => (
                  <p key={`${memberId}:${cardId}`}>
                    {members.find(({ id }) => id === memberId)?.characterName ??
                      '…'}
                    : {nameOf(cards, cardId)} — tem {quantity}, falta {missing}
                  </p>
                )),
              )}
            </>
          )}
        </li>
      )
    case 'completeDimension':
      return (
        <li>
          Concluir a dimensão em {step.zoneTitle}{' '}
          <Status status={step.status} />
          {step.finalBoss && (
            <p>
              Chefe final: {step.finalBoss.title}
              {step.finalBoss.noEscape && ' · Sem fuga'}
            </p>
          )}
        </li>
      )
    default: {
      const _exhaustive: never = step
      return _exhaustive
    }
  }
}

/** Progressão da coleção como recebida (REQ-301): nada é numerado ou deduzido. */
export function Objectives({
  objectives,
  cards,
  members,
}: { objectives: PartyObjectives | undefined } & Names) {
  const still = useReducedMotion() ?? false
  const style = useSpring({
    from: { opacity: still ? 1 : 0, y: still ? 0 : -6 },
    to: { opacity: 1, y: 0 },
    config: { duration: 160 },
    immediate: still,
  })
  if (objectives === undefined)
    return <p>Objetivos indisponíveis neste save.</p>

  const { completedDimensions, current } = objectives
  return (
    <animated.div className="objectives" style={style}>
      {(completedDimensions.length > 0 || current) && (
        <ol aria-label="Progressão">
          {completedDimensions.map(({ dimensionCardId, name }) => (
            <li key={dimensionCardId}>
              <strong>{name}</strong> <Status status="completed" />
            </li>
          ))}
          {current && (
            <li key={current.dimensionCardId} aria-current="step">
              <strong>{current.name}</strong> <Status status="current" />
              {current.steps.length === 0 ? (
                <p>Esta dimensão não tem conclusão cadastrada.</p>
              ) : (
                <ol>
                  {current.steps.map((step) => (
                    <Step
                      key={step.type}
                      step={step}
                      cards={cards}
                      members={members}
                    />
                  ))}
                </ol>
              )}
            </li>
          )}
        </ol>
      )}
      {current === null && <p>Nenhuma dimensão em andamento.</p>}
    </animated.div>
  )
}
