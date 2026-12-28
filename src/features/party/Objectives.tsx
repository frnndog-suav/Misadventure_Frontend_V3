import type { Card } from '../../api/catalog'
import type {
  ObjectiveStep,
  PartyMember,
  PartyObjectives,
} from '../../api/parties'
import { Tooltip } from '../../ui/overlays/Tooltip'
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

/** Requisito com dica flutuante: o popover não muda de altura (REQ-343). */
function Term({ children, hint }: { children: string; hint: string }) {
  return (
    <Tooltip text={hint}>
      {(trigger) => (
        <span {...trigger} className="objectives__term" tabIndex={0}>
          {children}
        </span>
      )}
    </Tooltip>
  )
}

function Step({ step, cards }: { step: ObjectiveStep; cards: Names['cards'] }) {
  switch (step.type) {
    case 'gatherItems':
      return (
        <li>
          Reunir os itens <Status status={step.status} />
          {step.status === 'current' &&
            step.items.map(({ cardId, required, hint }) => (
              <p key={cardId}>
                <Term
                  hint={
                    hint ??
                    'O mesmo membro precisa reunir todos os itens. É possível negociar entre membros.'
                  }
                >
                  {required + '× ' + nameOf(cards, cardId)}
                </Term>
              </p>
            ))}
        </li>
      )
    case 'completeDimension':
      return (
        <li>
          Concluir a dimensão em{' '}
          <Term hint="Vá a esta zona para concluir a dimensão.">
            {step.zoneTitle}
          </Term>{' '}
          <Status status={step.status} />
          {step.finalBoss && (
            <p>
              <Term
                hint={
                  step.finalBoss.noEscape
                    ? 'Derrote o chefe para concluir. Não é possível fugir deste combate.'
                    : 'Derrote o chefe para concluir a dimensão.'
                }
              >
                {'Chefe final: ' +
                  step.finalBoss.title +
                  (step.finalBoss.noEscape ? ' · Sem fuga' : '')}
              </Term>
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
  if (objectives === undefined)
    return <p>Objetivos indisponíveis neste save.</p>

  const { completedDimensions, current } = objectives
  return (
    <div className="objectives">
      {current?.steps.map(
        (step) =>
          step.type === 'gatherItems' &&
          step.status === 'current' &&
          step.members.map(({ memberId, items }) => {
            const name =
              members.find(({ id }) => id === memberId)?.characterName ?? '…'
            return (
              <section key={memberId} aria-label={name}>
                <strong>{name}</strong>
                {items.map(({ cardId, quantity, missing }) => (
                  <p key={cardId}>
                    {nameOf(cards, cardId)}{' '}
                    <span>
                      — tem {quantity}, falta {missing}
                    </span>
                  </p>
                ))}
              </section>
            )
          }),
      )}
      <h3>Progresso do grupo</h3>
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
                    <Step key={step.type} step={step} cards={cards} />
                  ))}
                </ol>
              )}
            </li>
          )}
        </ol>
      )}
      {current === null && <p>Nenhuma dimensão em andamento.</p>}
    </div>
  )
}
