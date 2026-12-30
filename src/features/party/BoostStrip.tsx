import { useEffect, useRef } from 'react'
import { useAttackBoostPreview, type Party } from '../../api/parties'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { attackRefusalText } from './attackRefusal'
import type { BoostChoice } from './boostChoice'

type Combat = NonNullable<Party['combat']>

/** Camadas que tratam o próprio Esc: com uma aberta, a escolha continua. */
const overlays =
  '.overlay-backdrop, dialog[open], .overlay-popover:not([data-closing])'

/**
 * Faixa do Reforço no rodapé da arena (REQ-361): o Ataque antes e depois, da
 * prévia do backend, com "Atacar" e "Cancelar". As cartas são as da mão.
 */
export function BoostStrip({
  partyId,
  combat,
  choice,
  pending,
  onAttack,
}: {
  partyId: string
  combat: Combat
  choice: BoostChoice
  pending: boolean
  onAttack: (boostCopyIds: string[]) => void
}) {
  const boostCopyIds = [...choice.picked]
  const preview = useAttackBoostPreview(partyId, {
    combatId: combat.id,
    turnId: combat.turn.id,
    boostCopyIds,
    // Um backend anterior à FEAT-59 recusa a chave que não conhece.
    ...(combat.boostTargetIds && { targetId: choice.targetId }),
  })
  const { data } = preview
  const cancel = useRef(choice.cancel)
  useEffect(() => {
    cancel.current = choice.cancel
  })
  useEffect(() => {
    // Na captura: a dica da carta em foco também fecha com Esc.
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || document.querySelector(overlays)) return
      event.preventDefault()
      event.stopPropagation()
      cancel.current()
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [])
  return (
    <div className="boost-strip" role="group" aria-label="Reforçar ataque">
      <div className="boost-strip__text">
        <Tooltip
          text={
            <>
              <strong>Reforço{data && ` +${data.bonusPercent}%`}</strong>
              {data?.capped && ' (limite)'}
              {data && data.parts.length > 0 && (
                <ul className="boost-strip__parts">
                  {data.parts.map(({ percent, text }, index) => (
                    <li key={index}>{`+${percent}% ${text}`}</li>
                  ))}
                </ul>
              )}
              <p>
                Descarte cartas da mão para aumentar o Ataque deste ataque. As
                principais dão mais bônus, e cartas do mesmo atributo juntas
                somam mais. As cartas são gastas mesmo se o ataque errar.
              </p>
            </>
          }
        >
          {(trigger) => (
            <span {...trigger} className="term" tabIndex={0}>
              Reforço
            </span>
          )}
        </Tooltip>{' '}
        {preview.isError ? (
          <span role="alert">
            {attackRefusalText(preview.error) ??
              'Não foi possível ver o bônus. Desmarque e marque a carta para tentar de novo.'}
          </span>
        ) : (
          <span role="status">
            {data ? (
              <>
                Ataque {data.attack} → <strong>{data.boostedAttack}</strong>
              </>
            ) : boostCopyIds.length > 0 ? (
              'Calculando…'
            ) : (
              'Escolha cartas da mão'
            )}
          </span>
        )}
      </div>
      <button
        type="button"
        className="campaign-primary"
        disabled={pending || !data}
        onClick={() => onAttack(boostCopyIds)}
      >
        Atacar
      </button>
      <button type="button" onClick={choice.cancel}>
        Cancelar
      </button>
    </div>
  )
}
