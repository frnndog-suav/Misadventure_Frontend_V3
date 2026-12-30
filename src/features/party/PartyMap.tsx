import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import type { Card } from '../../api/catalog'
import type { Direction, Party, PartyMember } from '../../api/parties'
import { cardTitle, useCardDetail } from '../../ui/cards/cardDetail'
import { directionArrows } from '../../ui/directionArrows'
import { HintTerm } from '../../ui/HintTerm'
import { Popover } from '../../ui/overlays/Popover'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { RemoteImage } from '../../ui/RemoteImage'
import { resourceCatalog } from '../../ui/resourceIcons'
import { ZoneAction } from '../../ui/ZoneAction'
import { MapCamera } from './MapCamera'
import { MapStage } from './MapStage'
import { MemberAvatar } from './MemberAvatar'
import { ZoneMembers, type MemberActions } from './ZoneMembers'
import { interactionSuffix } from './interaction'
import { zoneLocationHint, zoneTypeHint } from './zoneHints'

const arrowName: Record<Direction, string> = {
  north: 'norte',
  east: 'leste',
  south: 'sul',
  west: 'oeste',
}

/** Zona do mapa: botão com detalhe da carta por clique direito ou teclado (REQ-129). */
function ZoneButton({
  card,
  above,
  ...props
}: {
  card: Card | undefined
  /** O que fica sobre a peça, na mesma célula (T-400, T-401). */
  above?: ReactNode
} & ComponentProps<'button'>) {
  const { ref, handlers, modal } = useCardDetail<HTMLButtonElement>(card)
  return (
    <>
      <button {...props} ref={ref} {...handlers} />
      {above && (
        // O clique direito na moeda também mostra a carta da zona.
        <div
          className="zone-above"
          style={props.style}
          onContextMenu={(event) => {
            event.preventDefault()
            ref.current?.dispatchEvent(
              new MouseEvent('contextmenu', {
                bubbles: true,
                cancelable: true,
              }),
            )
          }}
        >
          {above}
        </div>
      )}
      {modal}
    </>
  )
}

/** Lado em que `to` fica em relação a `from`; `null` se não forem vizinhas. */
function sideOf(
  from: { x: number; y: number },
  to: { x: number; y: number },
): Direction | null {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null
  if (dx !== 0) return dx > 0 ? 'east' : 'west'
  return dy > 0 ? 'south' : 'north'
}

/** Arte da zona no popover, que abre o detalhe da carta (REQ-129, REQ-307). */
function ZoneArt({ card }: { card: Card }) {
  const { ref, handlers, modal } = useCardDetail<HTMLDivElement>(card)
  return (
    <>
      <div
        ref={ref}
        {...handlers}
        className="zone-popover__art"
        role="group"
        aria-label={cardTitle(card)}
        tabIndex={0}
      >
        <RemoteImage
          src={card.imageUrl}
          fallback={<span className="zone-popover__wood" />}
        />
      </div>
      {modal}
    </>
  )
}

/** Ficha do membro no mapa: o avatar ou a inicial. */
function TokenFace({ member }: { member: PartyMember }) {
  return (
    <MemberAvatar
      member={member}
      className="zone-token__avatar"
      fallback={
        <span aria-hidden="true">
          {member.characterName.charAt(0).toUpperCase()}
        </span>
      }
    />
  )
}

/** Moeda de quem joga, sobre as peças: desliza de uma zona à outra (T-404). */
function WatchedToken({
  member,
  tokens,
  gridColumn,
  gridRow,
}: {
  member: PartyMember
  tokens: readonly PartyMember[]
  gridColumn: number
  gridRow: number
}) {
  const still = useReducedMotion() ?? false
  const token = useRef<HTMLSpanElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  useLayoutEffect(() => {
    const coin = token.current
    const grid = coin?.closest<HTMLElement>('.campaign-map-grid')
    if (!coin || !grid) return
    const box = coin.getBoundingClientRect()
    const map = grid.getBoundingClientRect()
    // Medidas do mapa, sem o zoom da câmera.
    const scale = map.width / grid.offsetWidth || 1
    const to = {
      x: (box.left - map.left) / scale,
      y: (box.top - map.top) / scale,
    }
    const from = last.current
    last.current = to
    if (!from || still) return
    coin.animate?.(
      [
        { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` },
        { transform: 'none' },
      ],
      { duration: 480, easing: 'ease-in-out' },
    )
  }, [gridColumn, gridRow, still])
  return (
    <div
      className="zone-watched"
      style={{ gridColumn, gridRow }}
      aria-hidden="true"
    >
      <span className="zone-piece__tokens">
        {tokens.map((other) =>
          other.id === member.id ? (
            <span
              key="watched"
              ref={token}
              className="zone-token"
              data-watched-token=""
            >
              <TokenFace member={member} />
            </span>
          ) : (
            <span
              key={other.id}
              className="zone-token zone-token--gap"
              data-host={other.isHost || undefined}
            />
          ),
        )}
      </span>
    </div>
  )
}

/** Lado direito do popover: entrada curta, imediata com movimento reduzido (REQ-227). */
function ZonePopoverBody({ children }: { children: ReactNode }) {
  const still = useReducedMotion() ?? false
  const style = useSpring({
    from: { opacity: still ? 1 : 0, y: still ? 0 : -6 },
    to: { opacity: 1, y: 0 },
    config: { duration: 160 },
    immediate: still,
  })
  return (
    <animated.div className="zone-popover__body" style={style}>
      {children}
    </animated.div>
  )
}

/** Mapa da partida (REQ-34): grade pelas posições recebidas, sem regra de travessia; a zona clicada abre um popover com as ações (REQ-139). */
export function PartyMap({
  party,
  cards,
  titleOf,
  onMove,
  moving,
  watchedId,
  hereActions,
  hereHasActions = false,
  memberActions,
  onOpenSummary,
}: {
  party: Party
  cards: ReadonlyMap<string, Card>
  titleOf: (cardId: string) => string
  onMove?: (zoneId: string, viaZoneId?: string) => void
  moving: boolean
  /** Quem joga, quando quem vê só assiste (T-404). */
  watchedId?: string
  /** Ações do host na zona onde ele está (REQ-139); `close` fecha o popover. */
  hereActions?: (close: () => void) => ReactNode
  /** O popover da zona do host tem ações (REQ-139): a zona ganha o destaque (REQ-296). */
  hereHasActions?: boolean
  /** Ver ficha e negociar com quem está na zona (REQ-352). */
  memberActions?: MemberActions
  /** Clique na moeda do host (T-400); sem ele, a moeda é só um desenho. */
  onOpenSummary?: () => void
}) {
  const host = party.members.find((m) => m.isHost)
  // REQ-139: a zona escolhida vale só no mapa da dimensão em que foi clicada.
  const { dimensionCardId } = party.dimension
  const [choice, setChoice] = useState<{
    dimensionCardId: string
    zoneId: string
  } | null>(null)
  const chosenId =
    choice?.dimensionCardId === dimensionCardId ? choice.zoneId : null
  const [popoverOpen, setPopoverOpen] = useState(false)
  const crossingsId = useId()
  const anchor = useRef<HTMLElement | null>(null)
  const { zones, crossings } = party.dimension.map
  const minX = Math.min(...zones.map((z) => z.x))
  const minY = Math.min(...zones.map((z) => z.y))
  const columnGaps = Math.max(...zones.map((z) => z.x)) - minX
  const col = (x: number): number => 2 * (x - minX) + 1
  const row = (y: number): number => 2 * (y - minY) + 1

  const byId = new Map(zones.map((z) => [z.zoneId, z]))
  /** Vizinhas ligadas por travessia, na ordem de `crossings`, com o lado. */
  const linksOf = (zoneId: string) =>
    crossings.flatMap(({ zoneIds: [a, b] }) => {
      if (a !== zoneId && b !== zoneId) return []
      const otherId = a === zoneId ? b : a
      const from = byId.get(zoneId)
      const to = byId.get(otherId)
      const side = from && to ? sideOf(from, to) : null
      return [{ zoneId: otherId, side }]
    })

  const watched = party.members.find(({ id }) => id === watchedId)
  const watchedZone = watched && byId.get(watched.player.zoneId)

  const chosen = chosenId === null ? undefined : cards.get(chosenId)
  // REQ-86: rotas prontas do backend; sem entrada, só o botão simples.
  const route = host?.player.moveRoutes.find((r) => r.zoneId === chosenId)
  const chosenLinks = chosenId === null ? [] : linksOf(chosenId)

  return (
    <div className={onMove ? 'campaign-map-layout' : undefined}>
      <section className="campaign-panel" aria-label="Mapa">
        <MapStage>
          <MapCamera
            centerOnTrigger={
              host !== undefined && party.turn.memberId === host.id
            }
            followZoneId={watched?.player.zoneId}
          >
            <div
              className="campaign-map-grid"
              style={{
                gridTemplateColumns:
                  columnGaps > 0
                    ? `repeat(${columnGaps}, var(--zone-size) var(--zone-link)) var(--zone-size)`
                    : 'var(--zone-size)',
              }}
            >
              {zones.map((zone) => {
                const here = party.members.filter(
                  ({ player }) => player.zoneId === zone.zoneId,
                )
                const self = here.find((member) => member.isHost)
                const isCurrent = self !== undefined
                // A moeda do host vem primeiro e fica na frente das outras.
                const tokens = here.toSorted(
                  (a, b) => Number(b.isHost) - Number(a.isHost),
                )
                const isDestination =
                  onMove !== undefined &&
                  host?.player.availableActions.includes('move') &&
                  host.player.moveTargets.includes(zone.zoneId)
                // REQ-296: Movimentar ou as ações da zona do host, prontas do backend.
                const interactive =
                  isDestination ||
                  (onMove !== undefined && isCurrent && hereHasActions)
                return (
                  <ZoneButton
                    key={zone.zoneId}
                    card={cards.get(zone.zoneId)}
                    above={
                      self && (
                        <>
                          <span className="zone-banner" aria-hidden="true">
                            Você está aqui
                          </span>
                          {onOpenSummary && (
                            <span className="zone-piece__tokens">
                              {tokens.map((member) =>
                                member.isHost ? (
                                  <Tooltip
                                    key={member.id}
                                    text="Ver meu resumo"
                                  >
                                    {(trigger) => (
                                      <button
                                        {...trigger}
                                        type="button"
                                        className="zone-token zone-token--self"
                                        data-host
                                        aria-label="Ver meu resumo"
                                        onClick={onOpenSummary}
                                      >
                                        <TokenFace member={member} />
                                      </button>
                                    )}
                                  </Tooltip>
                                ) : (
                                  // Guarda o lugar da moeda que está na peça.
                                  <span
                                    key={member.id}
                                    className="zone-token zone-token--gap"
                                    aria-hidden="true"
                                  />
                                ),
                              )}
                            </span>
                          )}
                        </>
                      )
                    }
                    type="button"
                    aria-pressed={chosenId === zone.zoneId}
                    aria-current={isCurrent ? 'location' : undefined}
                    data-destination={isDestination || undefined}
                    data-interaction={interactive ? '' : undefined}
                    onClick={(event) => {
                      anchor.current = event.currentTarget
                      setChoice({ dimensionCardId, zoneId: zone.zoneId })
                      setPopoverOpen(true)
                    }}
                    disabled={!onMove}
                    data-piece=""
                    data-zone-id={zone.zoneId}
                    data-col={col(zone.x)}
                    data-row={row(zone.y)}
                    style={{ gridColumn: col(zone.x), gridRow: row(zone.y) }}
                  >
                    {/* D-88: a arte fica de pé (o contrato não traz rotação da zona, D-102). */}
                    <span
                      className="zone-piece__art"
                      data-zone-art=""
                      aria-hidden="true"
                    >
                      <RemoteImage
                        src={cards.get(zone.zoneId)?.imageUrl ?? null}
                        fallback={null}
                      />
                    </span>
                    <span data-zone-title="">{titleOf(zone.zoneId)}</span>{' '}
                    <span
                      className="zone-piece__arrows"
                      role="img"
                      aria-label={`Setas: ${zone.arrows.map((d) => arrowName[d]).join(', ')}`}
                    >
                      {zone.arrows.map((d) => (
                        <img
                          key={d}
                          className="zone-arrow"
                          data-direction={d}
                          src={
                            directionArrows[d][
                              linksOf(zone.zoneId).some((l) => l.side === d)
                                ? 'enabled'
                                : 'disabled'
                            ]
                          }
                          alt=""
                          draggable={false}
                        />
                      ))}
                    </span>
                    <span className="zone-piece__field">
                      {isCurrent && (
                        <span className="visually-hidden" data-here="">
                          Você está aqui
                        </span>
                      )}
                      {tokens.length > 0 && (
                        <span className="zone-piece__tokens">
                          {tokens.map((m) => (
                            <span
                              key={m.id}
                              className="zone-token"
                              data-token=""
                              data-host={m.isHost || undefined}
                              data-watched={m.id === watchedId || undefined}
                            >
                              <TokenFace member={m} />
                              <span className="zone-token__name">
                                {' '}
                                {m.characterName} está aqui
                              </span>
                            </span>
                          ))}
                        </span>
                      )}
                      {isDestination && (
                        <span className="zone-piece__go">
                          {/* Ícone provisório: o definitivo é do autor (T-401). */}
                          <img
                            src={resourceCatalog.actionPoints.icon}
                            alt=""
                            draggable={false}
                          />
                          Pode ir
                        </span>
                      )}
                    </span>
                    {interactive && (
                      <span className="card-interaction__label">
                        {interactionSuffix}
                      </span>
                    )}
                  </ZoneButton>
                )
              })}
              {watched && watchedZone && (
                <WatchedToken
                  key={`${dimensionCardId}:${watched.id}`}
                  member={watched}
                  // A mesma ordem da peça: o host vem primeiro.
                  tokens={party.members
                    .filter(
                      ({ player }) => player.zoneId === watchedZone.zoneId,
                    )
                    .toSorted((a, b) => Number(b.isHost) - Number(a.isHost))}
                  gridColumn={col(watchedZone.x)}
                  gridRow={row(watchedZone.y)}
                />
              )}
            </div>
          </MapCamera>
        </MapStage>
      </section>
      {onMove && chosenId !== null && (
        <Popover
          className="zone-popover"
          towardCenter
          open={popoverOpen}
          anchor={anchor}
          title={titleOf(chosenId)}
          onClose={() => setPopoverOpen(false)}
        >
          {chosen !== undefined && (
            <ZoneArt key={`art-${chosen.id}`} card={chosen} />
          )}
          <ZonePopoverBody key={`body-${chosenId}`}>
            {chosen?.type === 'zone' && (
              <dl className="zone-popover__place">
                <div>
                  <dt>Tipo</dt>
                  <dd>
                    <HintTerm hint={zoneTypeHint(chosen.zoneType)} />
                  </dd>
                </div>
                <div>
                  <dt>Local</dt>
                  <dd>
                    <HintTerm hint={zoneLocationHint(chosen.location)} />
                  </dd>
                </div>
              </dl>
            )}
            {chosenId === host?.player.zoneId &&
              hereActions?.(() => setPopoverOpen(false))}
            {host?.player.moveTargets.includes(chosenId) &&
              (host.player.availableActions.includes('move') ? (
                <div className="campaign-controls">
                  {(route === undefined || route.direct) && (
                    <ZoneAction
                      action="move"
                      label={`Movimentar para ${titleOf(chosenId)}`}
                      onClick={() => onMove(chosenId)}
                      disabled={moving}
                    />
                  )}
                  {route?.via.map((viaZoneId) => (
                    <ZoneAction
                      key={viaZoneId}
                      action="move"
                      label={`Movimentar para ${titleOf(chosenId)} passando por ${titleOf(viaZoneId)}`}
                      onClick={() => onMove(chosenId, viaZoneId)}
                      disabled={moving}
                    />
                  ))}
                </div>
              ) : (
                party.turn.actionPoints === 0 && (
                  <p>Sem pontos de ação para Movimentar.</p>
                )
              ))}
            {memberActions && (
              <ZoneMembers
                members={party.members.filter(
                  (m) => !m.isHost && m.player.zoneId === chosenId,
                )}
                actions={memberActions}
                onClose={() => setPopoverOpen(false)}
              />
            )}
            <section className="zone-popover__crossings">
              <h3 id={crossingsId}>Travessias</h3>
              {chosenLinks.length === 0 ? (
                <p>Nenhuma travessia.</p>
              ) : (
                <ul aria-labelledby={crossingsId}>
                  {chosenLinks.map(({ zoneId, side }) => (
                    <li key={zoneId} className="zone-popover__crossing">
                      {side !== null && (
                        <img
                          src={directionArrows[side].enabled}
                          alt={arrowName[side]}
                        />
                      )}
                      {titleOf(zoneId)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </ZonePopoverBody>
        </Popover>
      )}
    </div>
  )
}
