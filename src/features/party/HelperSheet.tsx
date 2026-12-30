import { Fragment, useId, type ReactNode } from 'react'
import type { Card, ClassDefinition } from '../../api/catalog'
import type { CardCopies, PartyMember } from '../../api/parties'
import { DetailCard } from '../../ui/cards/DetailCard'
import { Modal } from '../../ui/overlays/Modal'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { nameOf, specializationOf } from './cardNames'
import { EffectsPanel } from './EffectsPanel'
import { EquipmentViewer } from './EquipmentViewer'
import { InventorySlots } from './InventorySlots'
import { MemberAvatar } from './MemberAvatar'
import { classGlyph } from './memberLabels'
import { ModifierList } from './ModifierList'
import './HelperSheet.css'

type Cards = ReadonlyMap<string, Card>

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {children}
    </section>
  )
}

/** Cartas com a arte, uma por identificador, com a quantidade no canto. */
function CardList({
  label,
  copies,
  cards,
  empty,
}: {
  label: string
  copies: readonly CardCopies[]
  cards: Cards
  empty: string
}) {
  if (copies.length === 0) return <p>{empty}</p>
  return (
    <ul className="helper-sheet__cards" aria-label={label}>
      {copies.map(({ cardId, copies: count }) => {
        const card = cards.get(cardId)
        return (
          <li key={cardId}>
            {card ? (
              <div className="helper-sheet__face">
                <DetailCard card={card} framed />
              </div>
            ) : (
              nameOf(cards, cardId)
            )}
            <span className="helper-sheet__count">
              <span className="visually-hidden">
                {`${nameOf(cards, cardId)}: `}
              </span>
              ×{count}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Cartas iguais da mão juntas, na ordem em que aparecem. */
function grouped(ids: readonly string[]): CardCopies[] {
  return [...new Set(ids)].map((cardId) => ({
    cardId,
    copies: ids.filter((id) => id === cardId).length,
  }))
}

/**
 * Ficha de um ajudante de IA (T-399): resumo e equipamentos sempre à vista, o
 * resto rola ao lado. Só consulta, sem ação sobre o ajudante.
 */
export function HelperSheet({
  member,
  classes,
  cards,
  rewardPending,
  onClose,
}: {
  member: PartyMember
  classes: ClassDefinition[]
  cards: Cards
  rewardPending: boolean
  onClose: () => void
}) {
  const { player } = member
  const { mount } = player
  const knockout = player.lastKnockout
  const definition = (id: string) =>
    classes.find(({ playerClass }) => playerClass === id)
  const lock = (met: boolean) =>
    met ? '(trava cumprida)' : '(trava não cumprida)'
  return (
    <Modal open title={member.characterName} onClose={onClose} size="wide">
      <section className="helper-sheet" aria-label={member.characterName}>
        <div className="helper-sheet__summary">
          <span className="helper-sheet__avatar">
            <MemberAvatar
              member={member}
              className="hud-sheet__avatar"
              fallback={
                <span aria-hidden="true">{classGlyph(member, classes)}</span>
              }
            />
          </span>
          <div>
            {player.playerClasses.map(({ playerClass, deckLockMet }) => (
              <p key={playerClass}>
                Classe: {definition(playerClass)?.name ?? '…'}{' '}
                {lock(deckLockMet)}
              </p>
            ))}
            {player.specializations.map(
              ({ classId, specializationId, deckLockMet }) => {
                const specialization = specializationOf(
                  classes,
                  classId,
                  specializationId,
                )
                return (
                  <Fragment key={classId}>
                    <p>
                      Especialização: {specialization?.name ?? specializationId}{' '}
                      · {definition(classId)?.name ?? classId}{' '}
                      {lock(deckLockMet)}
                    </p>
                    {specialization?.description && (
                      <p>{specialization.description}</p>
                    )}
                  </Fragment>
                )
              },
            )}
            {player.down && (
              <p role="status">
                {rewardPending
                  ? 'Caído · aguardando a escolha de recompensa'
                  : 'Caído'}
              </p>
            )}
            {player.skipNextTurn && <p>Perde a próxima vez.</p>}
          </div>
          <ul className="hud-status" aria-label="Recursos">
            <li>
              <ResourceIcon
                resource="health"
                label={`${player.health}/${player.maxHealth}`}
              />
            </li>
            <li>
              <ResourceIcon resource="vigor" label={`${player.vigor}`} />
            </li>
            <li>
              <ResourceIcon resource="peak" label={`${player.peak}`} />
            </li>
            <li>
              <ResourceIcon
                resource="gold"
                label={`${player.gold}/${player.purseCapacity}`}
              />
            </li>
          </ul>
        </div>
        <div className="helper-sheet__gear">
          <Section title="Equipamentos">
            <EquipmentViewer
              player={player}
              cards={cards}
              label={`Equipamentos de ${member.characterName}`}
            />
          </Section>
          <Section title="Modificadores">
            <div className="hud-modifiers">
              <ModifierList player={player} />
            </div>
          </Section>
        </div>
        <div
          className="helper-sheet__more"
          tabIndex={0}
          role="group"
          aria-label="Cartas e estado"
        >
          <Section
            title={`Inventário (${player.inventory.length} de ${player.inventoryCapacity} slots)`}
          >
            <InventorySlots
              label="Inventário"
              entries={player.inventory}
              capacity={player.inventoryCapacity}
              cards={cards}
              interactions={null}
            />
          </Section>
          <Section title="Montaria">
            {mount === null ? (
              <p>Sem montaria.</p>
            ) : (
              <>
                <CardList
                  label="Montaria"
                  copies={[{ cardId: mount.cardId, copies: 1 }]}
                  cards={cards}
                  empty=""
                />
                <h4>
                  Inventário extra ({mount.inventory.length} de{' '}
                  {mount.inventoryCapacity} slots)
                </h4>
                <InventorySlots
                  label="Inventário extra"
                  entries={mount.inventory}
                  capacity={mount.inventoryCapacity}
                  cards={cards}
                  interactions={null}
                />
                <h4>Pasta extra (capacidade {mount.tcgFolderCapacity})</h4>
                <CardList
                  label="Pasta extra"
                  copies={mount.tcgFolder}
                  cards={cards}
                  empty="Pasta extra vazia."
                />
              </>
            )}
          </Section>
          <Section title={`Mão (${player.hand.length})`}>
            <CardList
              label="Mão"
              copies={grouped(player.hand)}
              cards={cards}
              empty="Mão vazia."
            />
            <p>
              Deck: {player.attributeDeckCount} · Descarte:{' '}
              {player.attributeDiscardPileCount}
            </p>
          </Section>
          <Section title={`Build (${player.buildSize} cartas)`}>
            <CardList
              label="Build"
              copies={player.build}
              cards={cards}
              empty="Build vazia."
            />
          </Section>
          <Section
            title={`Pasta de TCG (capacidade ${player.tcgFolderCapacity})`}
          >
            <CardList
              label="Pasta de TCG"
              copies={player.tcgFolder}
              cards={cards}
              empty="Pasta vazia."
            />
          </Section>
          <EffectsPanel
            player={player}
            cards={cards}
            classes={classes}
            pending={false}
          />
          <Section title="Localização">
            <p>Zona atual: {nameOf(cards, player.zoneId)}</p>
            <p>Ponto de respawn: {nameOf(cards, player.respawnZoneId)}</p>
          </Section>
          <Section title="Itens de conclusão">
            {player.completionItems.length === 0 ? (
              <p>Nenhum item de conclusão.</p>
            ) : (
              <CardList
                label="Itens de conclusão"
                copies={player.completionItems.map(({ cardId, quantity }) => ({
                  cardId,
                  copies: quantity,
                }))}
                cards={cards}
                empty=""
              />
            )}
          </Section>
          {knockout && (
            <Section title="Último nocaute" key={knockout.id}>
              <p>
                Retornou a {nameOf(cards, knockout.respawnZoneId)} com{' '}
                {knockout.healthRestored} PV na rodada{' '}
                {knockout.roundAfterRespawn}.
              </p>
              <p>
                Perdas do nocaute na rodada {knockout.roundAtKnockout}: Pico{' '}
                {knockout.peakLost} · Vigor {knockout.vigorLost} · Ouro da bolsa{' '}
                {knockout.purseGoldLost}.
              </p>
            </Section>
          )}
          {Object.values(player.expansions).some((count) => count > 0) && (
            <Section title="Expansões">
              <p>{`Cofre ${player.expansions.vaultSlots}, slots de deck ${player.expansions.deckSlots}, pasta de TCG ${player.expansions.tcgFolder}, bolsa ${player.expansions.purse}, ouro do cofre ${player.expansions.vaultGold}`}</p>
            </Section>
          )}
        </div>
      </section>
    </Modal>
  )
}
