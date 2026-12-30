import { useEffect, useRef, useState } from 'react'
import type { Card } from '../../api/catalog'
import { HelpIcon } from '../HelpIcon'
import { CardInfoPopover } from './CardInfoPopover'
import type { CombatResolution } from './CombatEventFace'
import { FramedCard } from './FramedCard'
import type { EventResolution } from './RandomEventFace'

/** Desfecho decidido pelo backend, para a carta de evento (REQ-245, REQ-253). */
export type DecidedOutcome = {
  resolution?: EventResolution
  combatResolution?: CombatResolution
}

/** Tamanho em que a moldura é desenhada antes de ampliar; igual ao CSS do frame. */
const baseWidth = 352
const baseHeight = (baseWidth * 1264) / 848
/** Margens da janela: em cima e embaixo; e nos lados, com lugar para os botões. */
const blockMargin = 48
const inlineMargin = 160

/** Maior escala em que a carta inteira cabe na janela (REQ-306). */
function fittingScale(): number {
  return Math.max(
    0.1,
    Math.min(
      (window.innerHeight - blockMargin) / baseHeight,
      (window.innerWidth - inlineMargin) / baseWidth,
    ),
  )
}

function useFittingScale(): number {
  const [scale, setScale] = useState(fittingScale)
  useEffect(() => {
    const update = () => setScale(fittingScale())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return scale
}

/** Conteúdo do detalhe (REQ-306): a carta, "Fechar" e, se houver, as explicações. */
export function CardStage({
  card,
  outcome,
  onClose,
}: {
  card: Card
  outcome: DecidedOutcome | undefined
  onClose: () => void
}) {
  const [infoOpen, setInfoOpen] = useState(false)
  const infoAnchor = useRef<HTMLButtonElement>(null)
  const enlargedCard = useRef<HTMLElement>(null)
  const pressedOutside = useRef(false)
  const scale = useFittingScale()
  // REQ-182: o atributo só tem explicação quando tem efeitos.
  const hasInfo = card.type !== 'attribute' || card.effects.length > 0

  return (
    // Os eventos param aqui: no React, eles subiriam até a carta que abriu o detalhe.
    <div
      className="card-detail"
      onPointerDown={(event) => {
        // Com as explicações abertas, o clique fora fecha só elas.
        pressedOutside.current =
          event.target === event.currentTarget && !infoOpen
      }}
      onClick={(event) => {
        event.stopPropagation()
        if (event.target === event.currentTarget && pressedOutside.current)
          onClose()
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <div className="card-detail__controls">
        <button type="button" aria-label="Fechar" onClick={onClose}>
          <span aria-hidden="true">✕</span>
        </button>
        {hasInfo && (
          <button
            ref={infoAnchor}
            type="button"
            aria-label="Ver informações da carta"
            onClick={() => setInfoOpen(true)}
          >
            <HelpIcon />
          </button>
        )}
      </div>
      <div
        className={
          card.type === 'item' && card.itemCategory === 'material'
            ? 'card-detail__card card-detail__card--material'
            : 'card-detail__card'
        }
        style={{ inlineSize: `${baseWidth}px`, zoom: scale }}
      >
        <FramedCard
          card={card}
          ref={enlargedCard}
          eventView="inGame"
          {...outcome}
        />
      </div>
      <CardInfoPopover
        card={infoOpen ? card : null}
        anchor={enlargedCard}
        returnFocusRef={infoAnchor}
        hideOutcomes
        onClose={() => setInfoOpen(false)}
      />
    </div>
  )
}
