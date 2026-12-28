import combatTimingIcon from '../assets/abilities/in-combat.png'
import outsideCombatTimingIcon from '../assets/abilities/outside-combat.png'
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react'
import { useReducedMotion } from '@react-spring/web'
import type { CardType, Rarity } from '../api/catalog'
import type { ItemCategory } from '../api/vocabulary'
import consumableBackground from '../assets/item-backgrounds/consumable.webp'
import materialBackground from '../assets/item-backgrounds/material.webp'
import relicBackground from '../assets/item-backgrounds/relic.webp'
import toolBackground from '../assets/item-backgrounds/tool.webp'
import treasureBackground from '../assets/item-backgrounds/treasure.webp'
import documentBackground from '../assets/item-backgrounds/document.webp'
import boosterBackground from '../assets/item-backgrounds/booster.webp'
import specialBackground from '../assets/item-backgrounds/special.webp'
import mountBackground from '../assets/card-backgrounds/mount.webp'
import defaultCardArt from './cards/default-card-art.webp'
import attributeBackground from '../assets/attributes/attribute_background_image.webp'
import type {
  AbilityBlock,
  CardFaceData,
  EnemyIconRow,
  FaceEffect,
} from './cards/cardFace'
import { Tooltip } from './overlays/Tooltip'
import { TermText } from './TermText'
import { RewardCard } from './cards/RandomEventFace'
import { ModifierIcon } from './ModifierIcon'
import { RemoteImage } from './RemoteImage'
import { attributeIcons as attributeIconSrc } from './attributeIcons'
import { cardTypeIcons } from './cardTypeIcons'
import areaIcon from '../assets/abilities/area.png'
import channeledIcon from '../assets/abilities/channeled.png'
import continuousIcon from '../assets/abilities/continuous.png'
import passiveIcon from '../assets/abilities/passive.png'
import projectileIcon from '../assets/abilities/projectile.png'
import rechargeIcon from '../assets/abilities/recharge.png'
import targetedIcon from '../assets/abilities/targeted.png'
import { cardTypeLabels } from './labels'
import './CardFrame.css'

/** Fundos sob a arte centralizada (REQ-242): categorias de item e montaria (D-154). */
const artBackgrounds = {
  consumable: consumableBackground,
  material: materialBackground,
  relic: relicBackground,
  tool: toolBackground,
  treasure: treasureBackground,
  document: documentBackground,
  booster: boosterBackground,
  special: specialBackground,
  mount: mountBackground,
} satisfies Record<ItemCategory | 'mount', string>

/**
 * Frame de carta PSX (REQ-196, D-84). Só apresenta os campos que recebe;
 * quem monta os textos é o adaptador `cardFace`.
 */
export type CardFrameProps = Omit<CardFaceData, 'imageUrl' | 'enemyIcons'> & {
  imageUrl: string | null
  cardType?: CardType
  ref?: Ref<HTMLElement>
  /** Frame compacto da mesa (REQ-228): bordas, cantoneiras e arte, sem título. */
  compact?: boolean
  /** Corpo próprio no lugar da caixa de texto (REQ-245): ocupa a carta e rola. */
  body?: ReactNode
  /** Carrossel de inimigos (REQ-254): setas sobre as laterais da moldura. */
  enemyCarousel?: { onPrevious: () => void; onNext: () => void }
}

/** Raridade só em losangos (REQ-220); o nome vai no tooltip e no nome acessível. */
const rarityDisplay = {
  common: { pips: '◆', name: 'Comum' },
  uncommon: { pips: '◆◆', name: 'Incomum' },
  rare: { pips: '◆◆◆', name: 'Rara' },
  epic: { pips: '◆◆◆◆', name: 'Épica' },
  legendary: { pips: '◆◆◆◆◆', name: 'Lendária' },
} as const satisfies Record<Rarity, { pips: string; name: string }>

const formIcons = {
  targeted: targetedIcon,
  projectile: projectileIcon,
  area: areaIcon,
  continuous: continuousIcon,
  channeled: channeledIcon,
  passive: passiveIcon,
} as const satisfies Record<NonNullable<AbilityBlock['form']>['id'], string>

/** Elemento focável com tooltip e nome acessível (REQ-220). */
function Hint({
  label,
  description,
  className,
  children,
}: {
  label: string
  description?: string
  className: string
  children: ReactNode
}) {
  return (
    <Tooltip text={description ? `${label}. ${description}` : label}>
      {(trigger) => (
        <span
          role="img"
          aria-label={label}
          tabIndex={0}
          className={className}
          {...trigger}
        >
          {children}
        </span>
      )}
    </Tooltip>
  )
}

/**
 * Fileira de ícones de um inimigo (REQ-252, REQ-256), na linha do nome dele
 * no corpo da carta de combate (REQ-257). A base imita o medalhão de Pico.
 */
export function EnemyIconList({ row }: { row: EnemyIconRow }) {
  return (
    <ul className="ma-enemy-row" aria-label={`Inimigo: ${row.enemy}`}>
      {row.icons.map((icon, position) => (
        <li key={`${position}-${icon.label}`}>
          <Hint label={icon.label} className="ma-enemy-icon">
            <span className="ma-enemy-icon__glyph" aria-hidden="true">
              <span className="ma-enemy-icon__main">{icon.glyph.main}</span>
              {icon.glyph.seal !== undefined && (
                <span className="ma-enemy-icon__seal">{icon.glyph.seal}</span>
              )}
            </span>
            <span className="ma-enemy-icon__base" aria-hidden="true">
              {icon.value ?? ''}
            </span>
          </Hint>
        </li>
      ))}
    </ul>
  )
}

const categoryHelp = {
  attribute:
    'A categoria distingue atributos básicos, sinérgicos e aprimorados.',
  equipment:
    'O tipo de equipamento indica qual espaço ele ocupa ao ser equipado.',
  item: 'A categoria indica a finalidade do item. Um consumível, por exemplo, pode ser usado e gasto.',
  randomEvent:
    'Evento encontrado ao explorar, com condições e desfechos próprios.',
  combatEvent:
    'Encontro de combate com inimigos, recompensas e condições próprias.',
  mount:
    'Montaria usada para deslocamento, com características e habilidades próprias.',
  zone: 'O tipo de zona indica sua função no mapa e ajuda a identificar as ações disponíveis.',
  zoneQuest: 'Missão associada a uma zona, com etapas e recompensas.',
  dimension:
    'A dimensão reúne zonas e define as condições para concluir essa parte da campanha.',
}

export function AbilityBlockView({ ability }: { ability: AbilityBlock }) {
  return (
    <div className="ma-ability-block">
      <div className="ma-ability-head">
        <span className="ma-ability-name">{ability.name}</span>
        {ability.vigorCost !== undefined && (
          <span className="ma-ability-vigor">{ability.vigorCost}</span>
        )}
        {ability.power !== undefined && (
          <span className="ma-ability-power">{ability.power}</span>
        )}
      </div>
      <div className="ma-ability-icons">
        {ability.timingIcon && (
          <Hint label={ability.timing ?? ''} className="ma-ability-icon">
            <img
              src={
                ability.timingIcon === 'combat'
                  ? combatTimingIcon
                  : outsideCombatTimingIcon
              }
              alt=""
              draggable={false}
            />
          </Hint>
        )}
        {ability.recharge !== undefined && (
          <Hint
            label={`Recarga: ${ability.recharge}`}
            className="ma-ability-icon ma-ability-recharge"
          >
            <img src={rechargeIcon} alt="" draggable={false} />
            <span className="ma-ability-recharge-n">{ability.recharge}</span>
          </Hint>
        )}
        {ability.form !== undefined && (
          <Hint
            label={`Forma: ${ability.form.label}`}
            className="ma-ability-icon"
          >
            <img src={formIcons[ability.form.id]} alt="" draggable={false} />
          </Hint>
        )}
      </div>
      {(ability.text || ability.amplifyText || ability.restrictionText) && (
        // D-150: o Amplificar emenda no mesmo parágrafo do texto da habilidade.
        <p className="ma-ability-text">
          {ability.restrictionText && ability.restrictionText + ' '}
          {ability.text && <FaceEffectLines effects={[ability]} />}
          {ability.text && ability.amplifyText && ' '}
          {ability.amplifyText && (
            <span className="ma-ability-amplify">
              <FaceEffectLines
                effects={[
                  { text: ability.amplifyText, tone: ability.amplifyTone },
                ]}
              />
            </span>
          )}
        </p>
      )}
    </div>
  )
}

/**
 * Valor colorido no texto do efeito: número com sinal (REQ-263: "+8", "-3",
 * "+20%", "+1,5") ou porcentagem com "a mais", "mais" ou "menos" (REQ-268).
 */
const signedNumber =
  /([+\-−]\d+(?:[.,]\d+)?%?|\d+(?:[.,]\d+)?% (?:a mais|mais|menos)(?![\p{L}\p{N}]))/u

/** Um efeito por linha; só os números com sinal ganham a cor do tom (REQ-263). */
function FaceEffectLines({ effects }: { effects: readonly FaceEffect[] }) {
  return effects.map((effect, index) => (
    <Fragment key={index}>
      {index > 0 && '\n'}
      {effect.text.split(signedNumber).map((part, i) =>
        i % 2 === 1 && effect.tone !== undefined ? (
          <span
            key={i}
            className={`ma-effect-value ma-effect-value--${effect.tone}`}
          >
            {part}
          </span>
        ) : (
          <TermText key={i} text={part} />
        ),
      )}
    </Fragment>
  ))
}

const arrowGlyphs = {
  top: '▲',
  bottom: '▼',
  left: '◀',
  right: '▶',
} as const

/**
 * Texto que desliza da direita para a esquerda enquanto o cursor está sobre ele, só se não
 * couber (REQ-196). Com movimento reduzido, nunca desliza. `focusable` também
 * o desliza pelo foco do teclado (REQ-338).
 */
export function Marquee({
  text,
  as: Tag,
  id,
  viewportClass,
  textClass,
  highlightCategory = false,
  focusable = false,
  reduced,
}: {
  text: string
  as: 'h3' | 'h4' | 'span'
  id?: string
  focusable?: boolean
  viewportClass: string
  textClass: string
  highlightCategory?: boolean
  reduced: boolean
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [sliding, setSliding] = useState(false)
  const category = text.split(' · ')[0] ?? text
  const content = highlightCategory ? (
    <>
      <strong>{category}</strong>
      {text.slice(category.length)}
    </>
  ) : (
    text
  )

  function start() {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (reduced || viewport === null || track === null) return
    setSliding(track.scrollWidth > viewport.clientWidth)
  }
  const stop = () => setSliding(false)

  return (
    <div
      ref={viewportRef}
      className={`ma-marquee ${viewportClass}${sliding ? ' is-sliding' : ''}`}
      onPointerEnter={start}
      onPointerLeave={stop}
      {...(focusable && { tabIndex: 0, onFocus: start, onBlur: stop })}
    >
      <div ref={trackRef} className="ma-marquee-track">
        <Tag className={`${textClass} ma-marquee-clone`} aria-hidden="true">
          {content}
        </Tag>
        <Tag id={id} className={textClass}>
          {content}
        </Tag>
      </div>
    </div>
  )
}

/** Gerador determinístico (sem `Math.random`, regra do projeto). */
function makeRandom(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Partículas pixeladas de épica e lendária; param com movimento reduzido ou fora da tela. */
function Particles({
  rarity,
  animate,
}: {
  rarity: 'epic' | 'legendary'
  /** Só com movimento reduzido já conhecido como desligado. */
  animate: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const canvas = ref.current
    if (canvas === null || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry !== undefined) setVisible(entry.isIntersecting)
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = ref.current
    if (canvas === null || !animate || !visible) return
    const ctx = canvas.getContext('2d')
    if (ctx === null) return
    const W = 212
    const H = 316
    canvas.width = W
    canvas.height = H
    const random = makeRandom(rarity === 'legendary' ? 7 : 3)
    const particles = Array.from(
      { length: rarity === 'legendary' ? 26 : 14 },
      () => ({
        x: random() * W,
        y: random() * H,
        vy: -(0.25 + random() * 0.55),
        vx: (random() - 0.5) * 0.25,
        size: random() > 0.65 ? 2 : 1,
        phase: random() * Math.PI * 2,
      }),
    )
    let frame = 0
    const tick = () => {
      ctx.clearRect(0, 0, W, H)
      for (const p of particles) {
        p.y += p.vy
        p.x += p.vx + Math.sin(p.phase) * 0.12
        p.phase += 0.05
        if (p.y < 4) {
          p.y = H - 6
          p.x = random() * W
        }
        const alpha = 0.45 + 0.45 * Math.sin(p.phase * 1.5)
        ctx.fillStyle =
          rarity === 'legendary'
            ? `rgba(255, 228, 115, ${alpha.toFixed(2)})`
            : `rgba(224, 145, 255, ${alpha.toFixed(2)})`
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      ctx.clearRect(0, 0, W, H)
    }
  }, [rarity, animate, visible])

  return <canvas ref={ref} className="ma-fx-canvas" aria-hidden="true" />
}

export function CardFrame({
  title,
  subtitle,
  cardType,
  rarity,
  peak,
  modifiersLine,
  modifierIcons,
  classText,
  refinement,
  enchantmentText,
  zoneActions,
  effects,
  effectText,
  abilities,
  attributeIcons,
  flavorText,
  zoneArrows,
  standardArt,
  artBackground,
  imageUrl,
  compact = false,
  body,
  enemyCarousel,
  ref,
}: CardFrameProps) {
  const reducedMotion = useReducedMotion()
  const reduced = reducedMotion ?? false
  const subtitleText = subtitle ? (
    <Marquee
      as="span"
      text={subtitle}
      viewportClass="ma-subtitle-viewport"
      textClass="ma-subtitle-text"
      highlightCategory
      reduced={reduced}
    />
  ) : null
  const hasZoneActions = zoneActions !== undefined && zoneActions.length > 0
  const hasEffects = effects !== undefined && effects.length > 0
  const hasText =
    !compact &&
    body === undefined &&
    Boolean(
      modifiersLine ||
      hasZoneActions ||
      hasEffects ||
      effectText ||
      classText ||
      refinement ||
      enchantmentText ||
      flavorText ||
      (abilities !== undefined && abilities.length > 0),
    )

  return (
    <article
      ref={ref}
      className="ma-card-root"
      data-rarity={rarity ?? 'none'}
      data-border="iron"
      data-layout={body !== undefined ? 'event' : undefined}
      aria-label={`${title}. ${subtitle}`}
    >
      <div className="ma-art-viewport">
        {artBackground !== undefined && (
          <img
            src={artBackgrounds[artBackground]}
            className="ma-art-image ma-item-background"
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
        <RemoteImage
          src={imageUrl}
          className={
            artBackground === undefined
              ? 'ma-art-image'
              : 'ma-art-image ma-item-art'
          }
          fallback={
            artBackground !== undefined ? null : standardArt !== undefined &&
              standardArt.length > 0 ? (
              <div className="ma-standard-art" aria-hidden="true">
                <img
                  className="ma-art-image ma-standard-art__background"
                  src={attributeBackground}
                  alt=""
                />
                <div className="ma-standard-art__icons">
                  {standardArt.map((id) => (
                    <img
                      key={id}
                      className="ma-standard-art__icon"
                      src={attributeIconSrc[id]}
                      alt=""
                      draggable={false}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <img
                className="ma-art-image ma-art-image--pending"
                src={defaultCardArt}
                alt=""
                aria-hidden="true"
              />
            )
          }
        />
        <div className="ma-psx-dither" />
        <div className="ma-psx-scanlines" />
        <div className="ma-rarity-fx" />
        {(rarity === 'epic' || rarity === 'legendary') && (
          <Particles rarity={rarity} animate={reducedMotion === false} />
        )}
      </div>

      <div className="ma-psx-ornate-border" aria-hidden="true">
        {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
          <div
            key={side}
            className={`ma-psx-border-band ma-psx-border-band--${side}`}
          />
        ))}
        {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
          <div key={side} className={`ma-psx-crest ma-psx-crest--${side}`}>
            <span className="ma-psx-crest-core" />
          </div>
        ))}
        {(
          [
            'tl-h',
            'tr-h',
            'bl-h',
            'br-h',
            'tl-v',
            'tr-v',
            'bl-v',
            'br-v',
          ] as const
        ).map((id) => (
          <span key={id} className={`ma-psx-rivet ma-psx-rivet--${id}`} />
        ))}
      </div>

      {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
        <div
          key={corner}
          className={`ma-corner ma-corner--${corner}`}
          aria-hidden="true"
        >
          <span className="ma-corner-socket">
            <span className="ma-corner-gem" />
          </span>
        </div>
      ))}

      {zoneArrows !== undefined &&
        (['top', 'bottom', 'left', 'right'] as const).map(
          (side) =>
            zoneArrows[side] && (
              <div
                key={side}
                className={`ma-zone-arrow ma-zone-arrow--${side}`}
                aria-hidden="true"
              >
                {arrowGlyphs[side]}
              </div>
            ),
        )}

      {!compact &&
        enemyCarousel !== undefined &&
        (
          [
            ['previous', 'Inimigo anterior', '◀', enemyCarousel.onPrevious],
            ['next', 'Próximo inimigo', '▶', enemyCarousel.onNext],
          ] as const
        ).map(([side, label, glyph, onClick]) => (
          <Tooltip key={side} text={label}>
            {(trigger) => (
              <button
                type="button"
                className={`ma-enemy-carousel-arrow ma-enemy-carousel-arrow--${side}`}
                aria-label={label}
                onClick={onClick}
                {...trigger}
              >
                <span aria-hidden="true">{glyph}</span>
              </button>
            )}
          </Tooltip>
        ))}

      <div className="ma-hud-overlay">
        {!compact && peak > 0 && (
          <Hint
            label={`Pico mínimo: ${peak}`}
            description="Equipamentos exigem esse Pico para equipar e usar. Se o Pico cair abaixo do mínimo, o equipamento fica no slot com bônus, habilidades e efeitos desativados até o Pico voltar ao requisito."
            className="ma-peak-medal"
          >
            {peak}
          </Hint>
        )}
        {!compact && (
          <div className="ma-header-box">
            <div className="ma-header-top">
              {cardType !== undefined && (
                <Hint
                  label={cardTypeLabels[cardType]}
                  description={categoryHelp[cardType]}
                  className="ma-card-type"
                >
                  <img src={cardTypeIcons[cardType]} alt="" draggable={false} />
                </Hint>
              )}
              <Marquee
                as="h3"
                text={title}
                viewportClass="ma-title-viewport"
                textClass="ma-card-title"
                reduced={reduced}
              />
            </div>
            <div className="ma-header-sub">
              {subtitle && cardType === 'combatEvent' && (
                // REQ-261: no combate o subtítulo é o inimigo; a ajuda da
                // categoria ficaria fora de contexto.
                <div className="ma-category-label">{subtitleText}</div>
              )}
              {subtitle && cardType !== 'combatEvent' && (
                <Tooltip text={categoryHelp[cardType ?? 'item']}>
                  {(trigger) => (
                    <div
                      className="ma-category-label"
                      tabIndex={0}
                      {...trigger}
                    >
                      {subtitleText}
                    </div>
                  )}
                </Tooltip>
              )}
              {rarity !== undefined && (
                <Hint
                  label={`Raridade: ${rarityDisplay[rarity].name}`}
                  className="ma-rarity-pips"
                >
                  {rarityDisplay[rarity].pips}
                </Hint>
              )}
            </div>
          </div>
        )}

        {!compact &&
          attributeIcons !== undefined &&
          attributeIcons.length > 0 && (
            <div className="ma-attribute-icons">
              {attributeIcons.map((attribute) => (
                <Hint
                  key={attribute.id}
                  label={attribute.label}
                  className="ma-attribute-icon"
                >
                  <img
                    src={attributeIconSrc[attribute.id]}
                    alt=""
                    draggable={false}
                  />
                </Hint>
              ))}
            </div>
          )}

        {!compact &&
          modifierIcons !== undefined &&
          modifierIcons.length > 0 && (
            <ul
              className="ma-attribute-icons ma-modifier-icons"
              aria-label="Modificadores"
            >
              {modifierIcons.map(({ modifier, value }, index) => (
                <li key={modifier}>
                  <ModifierIcon
                    modifier={modifier}
                    value={value}
                    detail={index === 0 ? ' (principal)' : undefined}
                  />
                </li>
              ))}
            </ul>
          )}

        {!compact && body !== undefined && (
          <section className="ma-event-body" aria-label="Texto da carta">
            <div className="ma-rpg-window">
              <div className="ma-scroll-area">{body}</div>
            </div>
          </section>
        )}

        {hasText && (
          <section className="ma-lower-third">
            <div className="ma-rpg-window">
              <div className="ma-scroll-area">
                {modifiersLine && (
                  <div className="ma-modifiers-bar">
                    <Marquee
                      as="span"
                      text={modifiersLine}
                      viewportClass="ma-modifiers-viewport"
                      textClass="ma-modifiers-text"
                      reduced={reduced}
                    />
                  </div>
                )}
                {hasZoneActions && (
                  <ul
                    className="ma-zone-actions ma-modifiers-bar"
                    role="list"
                    aria-label="Ações de zona"
                  >
                    {zoneActions.map((action, index) => (
                      <li key={index}>{action}</li>
                    ))}
                  </ul>
                )}
                {classText && (
                  <p className="ma-effect-body ma-class-text">
                    <TermText text={classText} />
                  </p>
                )}
                {abilities !== undefined && abilities.length > 0 && (
                  <section
                    className="ma-upgrade-section ma-abilities-section"
                    aria-label="Habilidades"
                  >
                    <p className="ma-effect-body">
                      <strong>
                        [<TermText text="Habilidades" />]
                      </strong>
                    </p>
                    {abilities.map((ability, index) => (
                      <AbilityBlockView key={index} ability={ability} />
                    ))}
                  </section>
                )}
                {enchantmentText && (
                  <section
                    className="ma-upgrade-section"
                    aria-label="Encantamento"
                  >
                    <p className="ma-effect-body">
                      <strong>
                        [<TermText text="Encantamento" />]
                      </strong>
                      <TermText text={enchantmentText} />
                    </p>
                  </section>
                )}
                {(hasEffects || effectText) &&
                  (cardType === 'equipment' ? (
                    <section
                      className="ma-upgrade-section"
                      aria-label="Efeitos"
                    >
                      <p className="ma-effect-body">
                        <strong>
                          [<span className="ma-section-title">Efeitos</span>]
                        </strong>
                        {hasEffects && <FaceEffectLines effects={effects} />}
                        {hasEffects && effectText && '\n'}
                        {effectText && <TermText text={effectText} />}
                      </p>
                    </section>
                  ) : (
                    <p className="ma-effect-body">
                      {hasEffects && <FaceEffectLines effects={effects} />}
                      {hasEffects && effectText && '\n'}
                      {effectText && <TermText text={effectText} />}
                    </p>
                  ))}
                {refinement && (
                  <section className="ma-upgrade-section" aria-label="Refino">
                    <p className="ma-effect-body ma-refine-title">
                      <strong>
                        [<TermText text="Refino" />]
                      </strong>{' '}
                      Até{' '}
                      <span className="ma-effect-value ma-effect-value--buff">
                        +{refinement.maxLevel}
                      </span>
                      {refinement.materials.length === 0 &&
                        '\nMateriais não definidos'}
                    </p>
                    {refinement.materials.length > 0 && (
                      <ul
                        className="event-rewards ma-refine-materials"
                        aria-label="Materiais por tentativa"
                      >
                        {refinement.materials.map((m) => (
                          <RewardCard
                            key={m.cardId}
                            cardId={m.cardId}
                            copies={m.quantity}
                            search={false}
                            alwaysCount
                          />
                        ))}
                      </ul>
                    )}
                    {refinement.materials.length > 0 && (
                      <p className="ma-refine-note" aria-hidden="true">
                        Materiais por tentativa
                      </p>
                    )}
                  </section>
                )}
                {flavorText && (
                  <div className="ma-flavor-text">{flavorText}</div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
