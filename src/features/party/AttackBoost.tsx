import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Card } from '../../api/catalog'
import { ApiError } from '../../api/http'
import {
  useAttackBoostPreview,
  type Party,
  type PartyMember,
} from '../../api/parties'
import { attributeIcons } from '../../ui/attributeIcons'
import { HintTerm, type Hint } from '../../ui/HintTerm'
import { nameOf } from './cardNames'

type Combat = NonNullable<Party['combat']>
type BoostRole = Combat['boostableCards'][number]['role']

const roleLabel: Record<BoostRole, string> = {
  main: 'principal',
  secondary: 'secundária',
}

const boostHint: Hint = {
  name: 'Reforço',
  whatIs:
    'Cartas da mão descartadas para aumentar o Ataque de um único ataque básico.',
  howItWorks:
    'Só valem as cartas ligadas à sua classe. As principais dão mais bônus que as secundárias, e cartas do mesmo atributo juntas somam mais. As cartas são gastas mesmo se o ataque errar.',
  example:
    'Com duas cartas de Força, um Guerreiro ganha o bônus de cada carta e mais o da dupla.',
}

/** Cartas do Reforço e a prévia recebida do backend (REQ-361). */
function BoostPicker({
  partyId,
  combat,
  host,
  cards,
  pending,
  onAttack,
  onBack,
}: {
  partyId: string
  combat: Combat
  host: PartyMember
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onAttack: (boostCopyIds?: string[]) => void
  onBack: () => void
}) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set())
  const first = useRef<HTMLButtonElement>(null)
  // "Atacar" saiu do menu: o foco segue para a primeira opção.
  useEffect(() => first.current?.focus({ preventScroll: true }), [])
  const boostCopyIds = combat.boostableCards
    .map(({ copyId }) => copyId)
    .filter((copyId) => picked.has(copyId))
  const preview = useAttackBoostPreview(partyId, {
    combatId: combat.id,
    turnId: combat.turn.id,
    boostCopyIds,
  })
  const { data } = preview
  return (
    <div className="attack-boost">
      <div>
        <button
          ref={first}
          type="button"
          className="combat-menu__attack"
          disabled={pending}
          onClick={() => onAttack()}
        >
          Atacar sem reforço
        </button>
        <fieldset disabled={pending}>
          <legend>
            <HintTerm hint={boostHint} />: cartas para descartar
          </legend>
          <ul className="attack-boost__cards">
            {combat.boostableCards.map(({ copyId, role }) => {
              const cardId = host.player.handCopies.find(
                (copy) => copy.copyId === copyId,
              )?.cardId
              const card = cardId === undefined ? undefined : cards.get(cardId)
              return (
                <li key={copyId}>
                  <label className="attack-boost__card">
                    <input
                      type="checkbox"
                      checked={picked.has(copyId)}
                      onChange={(event) => {
                        const next = new Set(picked)
                        if (event.target.checked) next.add(copyId)
                        else next.delete(copyId)
                        setPicked(next)
                      }}
                    />
                    <span className="attack-boost__icons">
                      {card?.type === 'attribute' &&
                        card.attributes.map((attribute) => (
                          <img
                            key={attribute}
                            src={attributeIcons[attribute]}
                            alt=""
                          />
                        ))}
                    </span>
                    <span>
                      {nameOf(cards, cardId ?? '', cardId)}{' '}
                      <small>{roleLabel[role]}</small>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      </div>
      <div>
        <div className="attack-boost__preview">
          <div role="status">
            {data ? (
              <>
                <dl>
                  <div>
                    <dt>Ataque sem reforço</dt> <dd>{data.attack}</dd>
                  </div>
                  <div>
                    <dt>Ataque com reforço</dt> <dd>{data.boostedAttack}</dd>
                  </div>
                  <div>
                    <dt>Bônus</dt>{' '}
                    <dd>
                      {`+${data.bonusPercent}%${data.capped ? ' (limite)' : ''}`}
                    </dd>
                  </div>
                </dl>
                {data.parts.length > 0 && (
                  <ul aria-label="Combinações">
                    {data.parts.map(({ percent, text }, index) => (
                      <li key={index}>{`+${percent}% ${text}`}</li>
                    ))}
                  </ul>
                )}
              </>
            ) : boostCopyIds.length > 0 && !preview.isError ? (
              <p>Calculando o bônus…</p>
            ) : (
              !preview.isError && <p>Escolha as cartas para ver o bônus.</p>
            )}
          </div>
          {preview.isError && (
            <p role="alert">
              {preview.error instanceof ApiError
                ? preview.error.message
                : 'Não foi possível ver o bônus. Desmarque e marque a carta para tentar de novo.'}
            </p>
          )}
        </div>
        <div className="attack-boost__actions">
          <button
            type="button"
            disabled={pending || !data}
            onClick={() => onAttack(boostCopyIds)}
          >
            Atacar com reforço
          </button>
          <button type="button" onClick={onBack}>
            Voltar
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Menu do inimigo (REQ-340). Com cartas para o Reforço, "Atacar" troca as
 * opções pela escolha das cartas (REQ-361); sem elas, envia direto.
 */
export function AttackMenu({
  disabled,
  children,
  ...picker
}: Omit<Parameters<typeof BoostPicker>[0], 'onBack'> & {
  /** O backend não oferece o ataque contra este inimigo agora. */
  disabled: boolean
  /** Habilidades e efeitos, depois de "Atacar". */
  children: ReactNode
}) {
  const [boosting, setBoosting] = useState(false)
  const attack = useRef<HTMLButtonElement>(null)
  const returned = useRef(false)
  useEffect(() => {
    if (!boosting && returned.current)
      attack.current?.focus({ preventScroll: true })
  }, [boosting])
  const { combat, pending, onAttack } = picker
  return (
    <div className="combat-menu__options">
      {boosting ? (
        <BoostPicker
          {...picker}
          onBack={() => {
            returned.current = true
            setBoosting(false)
          }}
        />
      ) : (
        <>
          <button
            ref={attack}
            type="button"
            className="combat-menu__attack"
            disabled={pending || disabled}
            onClick={() => {
              if (combat.boostableCards.length > 0) setBoosting(true)
              else onAttack()
            }}
          >
            Atacar
          </button>
          {children}
        </>
      )}
    </div>
  )
}
