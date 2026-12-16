import type { Effect, ZoneEffect } from '../../api/effects'
import { effectMarkLabels, effectPolarityLabels } from '../labels'
import { useContext, useId, type ReactNode } from 'react'
import {
  useCatalogCard,
  useCollections,
  type Ability,
  type MaterialRequirement,
  type Rarity,
  type RuleText,
} from '../../api/catalog'
import { Tooltip } from '../overlays/Tooltip'
import { abilityBlock } from './cardFace'
import {
  abilityTargetLabels,
  abilityTimingLabels,
  elementLabels,
  playerClassLabels,
  rarityLabels,
} from '../labels'
import { CardInfoContext } from './cardInfoContext'
import { Term } from '../Term'
import { termCatalog } from '../terms'
import { RemoteImage } from '../RemoteImage'
import defaultCardArt from './default-card-art.webp'
import { formatNumber } from './format'
import { isEmptyOutcome } from './outcome'
import './cards.css'

/**
 * Partes comuns das cartas (REQ-09 a REQ-13, D-30). Regras comuns: flavor só
 * quando não é `null`; listas vazias e campos `null` não aparecem; `RuleText`
 * como veio (D-27).
 */

/**
 * Moldura da carta: `article` com o nome (ou título) como título acessível.
 * Zona e eventos não têm raridade; zona não tem flavor (CONTRATO §3 FEAT-04).
 */
export function CardFrame({
  imageUrl,
  art,
  name,
  rarity,
  flavorText = null,
  children,
}: {
  imageUrl: string | null
  art?: ReactNode
  name: string
  rarity?: Rarity
  flavorText?: string | null
  children?: ReactNode
}) {
  const titleId = useId()
  const showInfo = useContext(CardInfoContext)
  return (
    <article className="game-card" aria-labelledby={titleId}>
      <h3 id={titleId} className="game-card-name">
        {name}
      </h3>
      {/* Arte decorativa pela URL do backend; `null` ou falha → arte padrão "?" (REQ-155, D-79). */}
      {!showInfo &&
        (art ?? (
          <RemoteImage
            src={imageUrl}
            className="game-card-art"
            fallback={
              <img
                className="game-card-art game-card-art--pending"
                src={defaultCardArt}
                alt=""
                aria-hidden="true"
              />
            }
          />
        ))}
      {rarity !== undefined && (
        <p className="game-card-rarity">{rarityLabels[rarity]}</p>
      )}
      {children}
      {flavorText !== null && <p className="game-card-flavor">{flavorText}</p>}
    </article>
  )
}

/** Lista rotulada que some quando vazia. */
export function LabeledList<T>({
  label,
  items,
  render,
}: {
  label: string
  items: readonly T[]
  render: (item: T, index: number) => ReactNode
}) {
  if (items.length === 0) return null
  return (
    <ul className="game-card-list" aria-label={label}>
      {items.map((item, i) => (
        <li key={i}>{render(item, i)}</li>
      ))}
    </ul>
  )
}

/** "Coletada com" (REQ-48): o `toolKind` como veio (D-59 item 4); `null`, nada. */
export function ScavengeTool({ tool }: { tool: string | null }) {
  if (tool === null) return null
  return <p>Coletada com: {tool}</p>
}

/** Ajuste de preço (REQ-72, README 24.1): "Preço ×1,2". */
export function PriceAdjust({ multiplier }: { multiplier: number }) {
  return (
    <p>
      <MarketFieldLabel id="priceMultiplier" /> ×{formatNumber(multiplier)}
    </p>
  )
}

export function MarketFieldLabel({
  id,
}: {
  id: 'priceMultiplier' | 'stockPrice' | 'stockQuantity'
}) {
  const showInfo = useContext(CardInfoContext)
  return showInfo ? <Term id={id} /> : termCatalog[id].name
}

/**
 * Nome da carta de `GET /catalog/cards/:cardId` (mesmo cache, D-48); até
 * chegar, "…"; com erro, o id da carta.
 */
export function CardName({ cardId }: { cardId: string }) {
  const { data, isError } = useCatalogCard(cardId)
  if (data !== undefined) return 'name' in data ? data.name : data.title
  return isError ? cardId : '…'
}

/** "Coleção: {nome}" (REQ-72): sem a coleção na lista (ou com erro), o id. */
export function CollectionName({ collectionId }: { collectionId: string }) {
  const { data } = useCollections()
  const name = data?.find((c) => c.id === collectionId)?.name
  return <p>Coleção: {name ?? collectionId}</p>
}

export function Tags({ tags }: { tags: readonly string[] }) {
  return (
    <LabeledList
      label="Etiquetas"
      items={tags}
      render={(tag) => <span className="game-card-tag">{tag}</span>}
    />
  )
}

function AbilityField({
  label,
  help,
  children,
}: {
  label: string
  help: string
  children: ReactNode
}) {
  return (
    <div>
      <dt>
        <Tooltip text={help}>
          {(trigger) => (
            <span tabIndex={0} {...trigger}>
              {label}
            </span>
          )}
        </Tooltip>
      </dt>
      <dd>{children}</dd>
    </div>
  )
}

function AbilityInfo({ ability }: { ability: Ability }) {
  const summary = abilityBlock(ability)
  return (
    <section className="card-info-ability" aria-label={ability.name}>
      <h4>{ability.name}</h4>
      <dl>
        <AbilityField
          label="Descrição"
          help="Explica o efeito da habilidade. Exemplo: recupera Vida do alvo."
        >
          <em>{ability.text}</em>
        </AbilityField>
        {'id' in ability && (
          <>
            <AbilityField
              label="Vigor"
              help="Custo para usar a habilidade. Exemplo: 2 Vigor consome dois pontos."
            >
              {summary.vigorCost}
            </AbilityField>
            {summary.power && (
              <AbilityField
                label="Poder"
                help="Valor somado ao Ataque quando a habilidade causa dano. Exemplo: Poder 4 soma quatro pontos."
              >
                {ability.power}
              </AbilityField>
            )}
            <AbilityField
              label="Forma"
              help="Como a habilidade é aplicada. Exemplo: uma habilidade em área pode atingir vários alvos."
            >
              {summary.form?.label}
            </AbilityField>
            <AbilityField
              label="Momento de uso"
              help="Indica quando a habilidade está disponível. Exemplo: Em combate exige um combate ativo."
            >
              {abilityTimingLabels[ability.timing]}
            </AbilityField>
            <AbilityField
              label="Recarga"
              help="Turnos próprios de combate de espera. Exemplo: recarga 1 exige esperar um turno."
            >
              {ability.cooldown}
            </AbilityField>
            <AbilityField
              label="Usos por turno"
              help="Limite de usos em um mesmo turno de combate. Exemplo: 1 permite um uso."
            >
              {ability.usesPerTurn}
            </AbilityField>
            <AbilityField
              label="Alvo"
              help="Quem recebe o efeito. Exemplo: Próprio usuário aplica o efeito a quem usou a habilidade."
            >
              {abilityTargetLabels[ability.target]}
            </AbilityField>
            {ability.element && (
              <AbilityField
                label="Elemento"
                help="Influencia a efetividade conforme o elemento do alvo. Exemplo: Fogo."
              >
                {elementLabels[ability.element]}
              </AbilityField>
            )}
            {ability.classRestriction.length > 0 && (
              <AbilityField
                label="Classes permitidas"
                help="Define quem pode usar a habilidade. Exemplo: uma habilidade de Guerreiro só fica disponível para essa classe."
              >
                {ability.classRestriction
                  .map((entry) => playerClassLabels[entry])
                  .join(', ')}
              </AbilityField>
            )}
            {ability.channel && (
              <AbilityField
                label="Cargas necessárias"
                help="Quantidade de usos para liberar a habilidade canalizada. Exemplo: 2 exige dois usos."
              >
                {ability.channel.chargesRequired}
              </AbilityField>
            )}
            {ability.effects.length > 0 && (
              <AbilityField
                label="Efeitos"
                help="Consequências executadas pela habilidade. Exemplo: conceder um bônus de Defesa."
              >
                <Effects effects={ability.effects} />
              </AbilityField>
            )}
          </>
        )}
      </dl>
    </section>
  )
}

export function Abilities({ abilities }: { abilities: readonly Ability[] }) {
  const showInfo = useContext(CardInfoContext)
  return (
    <LabeledList
      label="Habilidades"
      items={abilities}
      render={(ability) =>
        showInfo ? (
          <AbilityInfo ability={ability} />
        ) : 'id' in ability ? (
          <AbilityDetails ability={ability} />
        ) : (
          <>
            <strong>{ability.name}</strong> <span>{ability.text}</span>
          </>
        )
      }
    />
  )
}

const abilityFormLabels = {
  targeted: 'Direcionada',
  projectile: 'Projétil',
  area: 'Área',
  continuous: 'Contínua',
  channeled: 'Canalizada',
  passive: 'Passiva',
}

function AbilityDetails({
  ability,
}: {
  ability: Extract<Ability, { id: string }>
}) {
  const { name, text, ...parameters } = ability
  return (
    <>
      <strong>{name}</strong> <span>{text}</span>
      <p>{abilityFormLabels[ability.form]}</p>
      {ability.power !== null && <p>Poder: {ability.power}</p>}
      <details>
        <summary>Parâmetros da habilidade</summary>
        <pre>{JSON.stringify(parameters, null, 2)}</pre>
      </details>
    </>
  )
}

/** Bloco com título curto e um texto de regra (D-27). */
export function RuleBlock({ title, rule }: { title: string; rule: RuleText }) {
  return (
    <div className="game-card-block">
      <p className="game-card-block-title">{title}</p>
      <p>{rule.text}</p>
    </div>
  )
}

/** Desfecho dos eventos (REQ-13): coisa boa, coisa ruim e "Sem fuga". */
export function EventOutcomes({
  goodOutcome,
  badOutcome,
  noEscape,
}: {
  goodOutcome: RuleText
  badOutcome: RuleText
  noEscape: boolean
}) {
  return (
    <>
      {!isEmptyOutcome(goodOutcome) && (
        <RuleBlock title="Coisa boa" rule={goodOutcome} />
      )}
      {!isEmptyOutcome(badOutcome) && (
        <RuleBlock title="Coisa ruim" rule={badOutcome} />
      )}
      {noEscape && <p>Sem fuga</p>}
    </>
  )
}

export function Effects({
  effects,
}: {
  effects: readonly (Effect | ZoneEffect)[]
}) {
  return (
    <LabeledList
      label="Efeitos"
      items={effects}
      render={(effect) => {
        const label =
          'polarity' in effect
            ? effectPolarityLabels[effect.polarity]
            : effect.mark && effectMarkLabels[effect.mark]
        return label ? `${label}: ${effect.text}` : effect.text
      }}
    />
  )
}

/** Materiais como "{quantity}× {nome}" (REQ-78); a lista some quando vazia. */
export function Materials({
  label,
  materials,
}: {
  label: string
  materials: readonly MaterialRequirement[]
}) {
  return (
    <LabeledList
      label={label}
      items={materials}
      render={(m) => (
        <>
          {formatNumber(m.quantity)}× <CardName cardId={m.cardId} />
        </>
      )}
    />
  )
}
