import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import type { Card } from '../../api/catalog'
import type { Direction, Party } from '../../api/parties'
import { DetailCard } from '../../ui/cards/DetailCard'
import { useCardDetail } from '../../ui/cards/cardDetail'
import { Popover } from '../../ui/overlays/Popover'
import { RemoteImage } from '../../ui/RemoteImage'
import { MapCamera } from './MapCamera'
import { MapStage } from './MapStage'
import { MemberAvatar } from './MemberAvatar'
import { interactionSuffix } from './interaction'

const arrowSymbol: Record<Direction, string> = {
  north: '↑',
  east: '→',
  south: '↓',
  west: '←',
}

const arrowName: Record<Direction, string> = {
  north: 'norte',
  east: 'leste',
  south: 'sul',
  west: 'oeste',
}

/** Zona do mapa: botão com detalhe da carta por clique direito ou teclado (REQ-129). */
function ZoneButton({
  card,
  ...props
}: { card: Card | undefined } & ComponentProps<'button'>) {
  const { ref, handlers, modal } = useCardDetail<HTMLButtonElement>(card)
  return (
    <>
      <button {...props} ref={ref} {...handlers} />
      {modal}
    </>
  )
}

/** Mapa da partida (REQ-34): grade pelas posições recebidas, sem regra de travessia; a zona clicada abre um popover com as ações (REQ-139). */
export function PartyMap({
  party,
  cards,
  titleOf,
  onMove,
  moving,
  movement,
  hereActions,
  hereHasActions = false,
  children,
}: {
  party: Party
  cards: ReadonlyMap<string, Card>
  titleOf: (cardId: string) => string
  onMove?: (zoneId: string, viaZoneId?: string) => void
  moving: boolean
  movement?: { memberId: string; path: string[] }
  /** Ações do host na zona onde ele está (REQ-139); `close` fecha o popover. */
  hereActions?: (close: () => void) => ReactNode
  /** O popover da zona do host tem ações (REQ-139): a zona ganha o destaque (REQ-296). */
  hereHasActions?: boolean
  children?: ReactNode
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
  const anchor = useRef<HTMLElement | null>(null)
  const { zones, crossings } = party.dimension.map
  const minX = Math.min(...zones.map((z) => z.x))
  const minY = Math.min(...zones.map((z) => z.y))
  const columnGaps = Math.max(...zones.map((z) => z.x)) - minX
  const col = (x: number): number => 2 * (x - minX) + 1
  const row = (y: number): number => 2 * (y - minY) + 1

  const byId = new Map(zones.map((z) => [z.zoneId, z]))
  const links = crossings.flatMap(({ zoneIds: [a, b] }) => {
    const za = byId.get(a)
    const zb = byId.get(b)
    if (za === undefined || zb === undefined) return []
    if (za.y === zb.y && Math.abs(za.x - zb.x) === 1) {
      return [
        {
          key: `${a}|${b}`,
          c: col(Math.min(za.x, zb.x)) + 1,
          r: row(za.y),
          t: '—',
        },
      ]
    }
    if (za.x === zb.x && Math.abs(za.y - zb.y) === 1) {
      return [
        {
          key: `${a}|${b}`,
          c: col(za.x),
          r: row(Math.min(za.y, zb.y)) + 1,
          t: '|',
        },
      ]
    }
    return []
  })

  const chosen = chosenId === null ? undefined : cards.get(chosenId)
  // REQ-86: rotas prontas do backend; sem entrada, só o botão simples.
  const route = host?.player.moveRoutes.find((r) => r.zoneId === chosenId)
  const crossingTitles =
    chosenId === null
      ? []
      : crossings.flatMap(({ zoneIds: [a, b] }) =>
          a === chosenId ? [titleOf(b)] : b === chosenId ? [titleOf(a)] : [],
        )

  return (
    <div className={onMove ? 'campaign-map-layout' : undefined}>
      <section className="campaign-panel" aria-label="Mapa">
        <h2>Mapa</h2>
        <MapStage>
          <MapCamera
            centerOnTrigger={
              host !== undefined && party.turn.memberId === host.id
            }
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
                  ({ id, player }) =>
                    (movement?.memberId === id
                      ? movement.path.at(-1)
                      : player.zoneId) === zone.zoneId,
                )
                const isCurrent = here.some((member) => member.isHost)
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
                      role="img"
                      aria-label={`Setas: ${zone.arrows.map((d) => arrowName[d]).join(', ')}`}
                    >
                      {zone.arrows.map((d) => arrowSymbol[d]).join('')}
                    </span>
                    {isCurrent && (
                      <span className="zone-piece__here" data-here="">
                        Você está aqui
                      </span>
                    )}
                    {movement?.path.includes(zone.zoneId) && (
                      <span className="zone-piece__note"> · Percurso</span>
                    )}
                    {here.length > 0 && (
                      <span className="zone-piece__tokens">
                        {here.map((m) => (
                          <span
                            key={m.id}
                            className="zone-token"
                            data-token=""
                            data-host={m.isHost || undefined}
                          >
                            <MemberAvatar
                              member={m}
                              className="zone-token__avatar"
                              fallback={
                                <span aria-hidden="true">
                                  {m.characterName.charAt(0).toUpperCase()}
                                </span>
                              }
                            />
                            <span className="zone-token__name">
                              {' '}
                              {m.characterName} está aqui
                            </span>
                          </span>
                        ))}
                      </span>
                    )}
                    {isDestination && (
                      <span className="zone-piece__note">
                        Destino disponível
                      </span>
                    )}
                    {interactive && (
                      <span className="card-interaction__label">
                        {interactionSuffix}
                      </span>
                    )}
                  </ZoneButton>
                )
              })}
              {links.map((link) => (
                <span
                  key={link.key}
                  data-link=""
                  aria-hidden="true"
                  data-col={link.c}
                  data-row={link.r}
                  style={{ gridColumn: link.c, gridRow: link.r }}
                >
                  {link.t}
                </span>
              ))}
            </div>
          </MapCamera>
        </MapStage>
      </section>
      {onMove && chosenId !== null && (
        <Popover
          open={popoverOpen}
          anchor={anchor}
          title={titleOf(chosenId)}
          onClose={() => setPopoverOpen(false)}
        >
          <div>
            {chosen !== undefined && <DetailCard card={chosen} />}
            {chosenId === host?.player.zoneId &&
              hereActions?.(() => setPopoverOpen(false))}
            {host?.player.moveTargets.includes(chosenId) &&
              (host.player.availableActions.includes('move') ? (
                <div className="campaign-controls">
                  {(route === undefined || route.direct) && (
                    <button
                      type="button"
                      onClick={() => onMove(chosenId)}
                      disabled={moving}
                    >
                      Movimentar para {titleOf(chosenId)}
                    </button>
                  )}
                  {route?.via.map((viaZoneId) => (
                    <button
                      key={viaZoneId}
                      type="button"
                      onClick={() => onMove(chosenId, viaZoneId)}
                      disabled={moving}
                    >
                      Movimentar para {titleOf(chosenId)} passando por{' '}
                      {titleOf(viaZoneId)}
                    </button>
                  ))}
                </div>
              ) : (
                party.turn.actionPoints === 0 && (
                  <p>Sem pontos de ação para Movimentar.</p>
                )
              ))}
            <p>
              Travessias com:{' '}
              {crossingTitles.length === 0
                ? 'nenhuma'
                : crossingTitles.join(', ')}
            </p>
          </div>
        </Popover>
      )}
      {onMove && <div className="campaign-panel campaign-zone">{children}</div>}
    </div>
  )
}
