import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Card } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'
import {
  tradeActionSchema,
  type PendingTrade,
  type TradeAction,
  type TradeItemView,
  type TradeOptions,
  type TradeSideView,
} from '../../api/trade'
import { useCardDetail } from '../../ui/cards/cardDetail'
import { Modal } from '../../ui/overlays/Modal'
import { nameOf } from './cardNames'
import { equipmentStateSuffix } from './equipmentState'

export type NegotiateAction = Extract<TradeAction, { type: 'negotiate' }>

const spaces: Record<TradeItemView['space'], string> = {
  inventory: 'Inventário',
  mountInventory: 'Inventário da montaria',
  tcgFolder: 'Pasta de TCG',
  mountTcgFolder: 'Pasta de TCG da montaria',
  completionItems: 'Itens de conclusão',
}

function origin(item: TradeItemView) {
  return JSON.stringify([
    item.space,
    'slotIndex' in item ? item.slotIndex : item.cardId,
  ])
}

function itemLabel(item: TradeItemView, cards: ReadonlyMap<string, Card>) {
  const slot = 'slotIndex' in item ? ` · posição ${item.slotIndex + 1}` : ''
  const state = 'equipmentState' in item ? item.equipmentState : undefined
  const detail = equipmentStateSuffix(state)
  const equipment =
    state &&
    (detail
      ? ` · ${detail.replace(/^, /, '').replace(/^ \+/, 'refino +')}`
      : ' · estado padrão')
  return `${nameOf(cards, item.cardId, item.cardId)} · ${spaces[item.space]}${slot}${equipment ?? ''}`
}

type Amounts = Record<string, string>

/** Bem identificável por carta, com o detalhe do REQ-129 (D-75). */
function TradeItem({
  cardId,
  cards,
  children,
}: {
  cardId: string | undefined
  cards: ReadonlyMap<string, Card>
  children: ReactNode
}) {
  const card = cardId === undefined ? undefined : cards.get(cardId)
  const { ref, handlers, modal } = useCardDetail<HTMLSpanElement>(card)
  if (!card) return <span>{children}</span>
  return (
    <>
      <span ref={ref} {...handlers} tabIndex={0} className="trade-item">
        {children}
      </span>
      {modal && createPortal(modal, document.body)}
    </>
  )
}

export function TradeDecision({
  trade,
  members,
  cards,
  pending,
  onRespond,
}: {
  trade: PendingTrade
  members: PartyMember[]
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onRespond: (accept: boolean) => void
}) {
  const name = (id: string) =>
    members.find((member) => member.id === id)?.characterName ?? id
  const sender = name(trade.initiatorMemberId)
  const recipient = name(trade.inviteeMemberId)

  return (
    // REQ-356: sem saída por Esc ou clique fora; só respondendo.
    <Modal open size="wide" title="Oferta de negociação" dismissible={false}>
      <section
        className="campaign trade-modal"
        aria-label="Oferta de negociação"
      >
        <div className="trade-sides">
          {[
            { label: `${sender} oferece a ${recipient}`, side: trade.offered },
            { label: `Em troca, ${recipient} oferece`, side: trade.requested },
          ].map(({ label, side }) => (
            <fieldset key={label}>
              <legend>{label}</legend>
              {side.gold === 0 && side.items.length === 0 ? (
                <p>Nenhuma transferência.</p>
              ) : (
                <ul>
                  {side.gold > 0 && <li>{side.gold} × Ouro</li>}
                  {side.items.map((item) => (
                    <li key={origin(item)}>
                      {item.copies} ×{' '}
                      <TradeItem cardId={item.cardId} cards={cards}>
                        {itemLabel(item, cards)}
                      </TradeItem>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          ))}
        </div>
        <div className="campaign-controls">
          <button
            type="button"
            disabled={pending}
            onClick={() => onRespond(true)}
          >
            Aceitar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onRespond(false)}
          >
            Recusar
          </button>
        </div>
      </section>
    </Modal>
  )
}

function toSide(side: TradeSideView, amounts: Amounts) {
  const gold = Number(amounts.gold ?? 0)
  if (gold > side.gold) return
  const items = []
  for (const item of side.items) {
    const copies = Number(amounts[origin(item)] ?? 0)
    if (copies === 0) continue
    if (copies > item.copies) return
    const { space, cardId } = item
    items.push(
      'slotIndex' in item
        ? { space, cardId, slotIndex: item.slotIndex, copies }
        : { space, cardId, copies },
    )
  }
  return { gold, items }
}

function TradeSideFields({
  label,
  side,
  amounts,
  onChange,
  cards,
  reviewing,
}: {
  label: string
  side: TradeSideView
  amounts: Amounts
  onChange: (amounts: Amounts) => void
  cards: ReadonlyMap<string, Card>
  reviewing: boolean
}) {
  const fields = [
    { key: 'gold', label: 'Ouro', max: side.gold, cardId: undefined },
    ...side.items.map((item) => ({
      key: origin(item),
      cardId: item.cardId,
      label: itemLabel(item, cards),
      max: item.copies,
    })),
  ]
  const selected = fields.filter(({ key }) => Number(amounts[key]) > 0)
  return (
    <fieldset>
      <legend>{label}</legend>
      {reviewing ? (
        selected.length > 0 ? (
          <ul>
            {selected.map(({ key, label, cardId }) => (
              <li key={key}>
                {amounts[key]} ×{' '}
                <TradeItem cardId={cardId} cards={cards}>
                  {label}
                </TradeItem>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma transferência.</p>
        )
      ) : (
        fields.map(({ key, label, max, cardId }) => (
          <p key={key}>
            <label>
              <TradeItem cardId={cardId} cards={cards}>
                {label}
              </TradeItem>{' '}
              <span>(máximo {max})</span>{' '}
              <input
                type="number"
                min={0}
                max={max}
                step={1}
                value={amounts[key] ?? '0'}
                onChange={(event) =>
                  onChange({
                    ...amounts,
                    [key]: event.target.validity.badInput
                      ? 'NaN'
                      : event.target.value,
                  })
                }
              />
            </label>
          </p>
        ))
      )}
    </fieldset>
  )
}

function TradeDraft({
  revision,
  initiator,
  target,
  cards,
  pending,
  onConfirm,
}: {
  revision: number
  initiator: TradeSideView
  target: TradeOptions['targets'][number]
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onConfirm: (action: NegotiateAction) => void
}) {
  const [offered, setOffered] = useState<Amounts>({})
  const [requested, setRequested] = useState<Amounts>({})
  const [reviewing, setReviewing] = useState(false)
  const draft = tradeActionSchema.safeParse({
    type: 'negotiate',
    inviteeMemberId: target.memberId,
    expectedRevision: revision,
    offered: toSide(initiator, offered),
    requested: toSide(target, requested),
  })
  const intent = draft.data?.type === 'negotiate' ? draft.data : undefined
  return (
    <fieldset disabled={pending}>
      {reviewing && <h3>Revisão da oferta</h3>}
      <div className="trade-sides">
        <TradeSideFields
          label="Você oferece"
          side={initiator}
          amounts={offered}
          onChange={setOffered}
          cards={cards}
          reviewing={reviewing}
        />
        <TradeSideFields
          label="Você pede"
          side={target}
          amounts={requested}
          onChange={setRequested}
          cards={cards}
          reviewing={reviewing}
        />
      </div>
      <div className="campaign-controls">
        {reviewing ? (
          <>
            <button type="button" onClick={() => setReviewing(false)}>
              Editar oferta
            </button>
            <button
              type="button"
              disabled={!intent}
              onClick={() => intent && onConfirm(intent)}
            >
              Confirmar oferta
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!intent}
            onClick={() => setReviewing(true)}
          >
            Revisar oferta
          </button>
        )}
      </div>
    </fieldset>
  )
}

export function TradeOffer({
  revision,
  options,
  draftVersion,
  initialRecipient,
  members,
  cards,
  pending,
  onConfirm,
  onClose,
}: {
  /** Membro escolhido no mapa (REQ-352); dá para trocar. */
  initialRecipient: string
  revision: number
  draftVersion: number
  options: TradeOptions
  members: PartyMember[]
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onConfirm: (action: NegotiateAction) => void
  onClose: () => void
}) {
  const [recipient, setRecipient] = useState(initialRecipient)
  const target = options.targets.find(({ memberId }) => memberId === recipient)
  return (
    <Modal
      open
      size="wide"
      title="Negociação"
      onClose={() => {
        if (!pending) onClose()
      }}
    >
      <section className="campaign trade-modal" aria-label="Negociação">
        <label>
          Destinatário{' '}
          <select
            disabled={pending}
            value={target?.memberId ?? ''}
            onChange={(event) => setRecipient(event.target.value)}
          >
            <option value="">Selecione</option>
            {options.targets.map(({ memberId }) => (
              <option key={memberId} value={memberId}>
                {members.find(({ id }) => id === memberId)?.characterName ??
                  memberId}
              </option>
            ))}
          </select>
        </label>
        {target && (
          <TradeDraft
            key={JSON.stringify([revision, draftVersion, recipient])}
            revision={revision}
            initiator={options.initiator}
            target={target}
            cards={cards}
            pending={pending}
            onConfirm={onConfirm}
          />
        )}
        <button type="button" disabled={pending} onClick={onClose}>
          Fechar negociação
        </button>
      </section>
    </Modal>
  )
}
