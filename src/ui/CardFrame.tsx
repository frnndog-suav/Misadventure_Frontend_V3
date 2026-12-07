import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '@react-spring/web'
import type { Rarity } from '../api/catalog'
import defaultCardArt from './cards/default-card-art.webp'
import type { CardFaceData } from './cards/cardFace'
import { RemoteImage } from './RemoteImage'
import './CardFrame.css'

/**
 * Frame de carta PSX (REQ-196, D-84). Só apresenta os campos que recebe;
 * quem monta os textos é o adaptador `cardFace`.
 */
export type CardFrameProps = Omit<CardFaceData, 'imageUrl'> & {
  imageUrl: string | null
}

const rarityDisplay = {
  common: 'COMUM ◆',
  uncommon: 'INCOMUM ◆◆',
  rare: 'RARA ◆◆◆',
  epic: 'ÉPICA ◆◆◆◆',
  legendary: 'LENDÁRIA ◆◆◆◆◆',
} as const satisfies Record<Rarity, string>

const arrowGlyphs = {
  top: '▲',
  bottom: '▼',
  left: '◀',
  right: '▶',
} as const

/**
 * Texto que desliza para a direita enquanto o cursor está sobre ele, só se não
 * couber (REQ-196). Com movimento reduzido, nunca desliza.
 */
function Marquee({
  text,
  as: Tag,
  viewportClass,
  textClass,
  reduced,
}: {
  text: string
  as: 'h3' | 'span'
  viewportClass: string
  textClass: string
  reduced: boolean
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [sliding, setSliding] = useState(false)

  return (
    <div
      ref={viewportRef}
      className={`${viewportClass}${sliding ? ' is-sliding' : ''}`}
      onPointerEnter={() => {
        const viewport = viewportRef.current
        const track = trackRef.current
        if (reduced || viewport === null || track === null) return
        setSliding(track.scrollWidth > viewport.clientWidth)
      }}
      onPointerLeave={() => setSliding(false)}
    >
      <div ref={trackRef} className="ma-marquee-track">
        <span className={`${textClass} ma-marquee-clone`} aria-hidden="true">
          {text}
        </span>
        <Tag className={textClass}>{text}</Tag>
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
  rarity,
  peak,
  modifiersLine,
  effectText,
  flavorText,
  zoneArrows,
  imageUrl,
}: CardFrameProps) {
  const reducedMotion = useReducedMotion()
  const reduced = reducedMotion ?? false
  const hasText = Boolean(modifiersLine || effectText || flavorText)

  return (
    <article
      className="ma-card-root"
      data-rarity={rarity ?? 'none'}
      data-border="iron"
      aria-label={`${title}. ${subtitle}`}
    >
      <div className="ma-art-viewport">
        <RemoteImage
          src={imageUrl}
          className="ma-art-image"
          fallback={
            <img
              className="ma-art-image ma-art-image--pending"
              src={defaultCardArt}
              alt=""
              aria-hidden="true"
            />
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

      <div className="ma-hud-overlay">
        <div className="ma-header-box">
          <div className="ma-header-top">
            <Marquee
              as="h3"
              text={title}
              viewportClass="ma-title-viewport"
              textClass="ma-card-title"
              reduced={reduced}
            />
            {peak > 0 && <span className="ma-peak-badge">PICO {peak}</span>}
          </div>
          <div className="ma-header-sub">
            <Marquee
              as="span"
              text={subtitle}
              viewportClass="ma-subtitle-viewport"
              textClass="ma-subtitle-text"
              reduced={reduced}
            />
            {rarity !== undefined && (
              <span className="ma-rarity-pips">{rarityDisplay[rarity]}</span>
            )}
          </div>
        </div>

        {hasText && (
          <section className="ma-lower-third">
            <div className="ma-rpg-window">
              <div className="ma-scroll-area">
                {modifiersLine && (
                  <div className="ma-modifiers-bar">{modifiersLine}</div>
                )}
                {effectText && <p className="ma-effect-body">{effectText}</p>}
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
