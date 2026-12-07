import React, { useEffect, useRef, useState } from 'react'

// ============================================================================
// TIPOS DO DOMÍNIO (Baseados na seção 4, 5 e 7.2 do guia Misadventures)
// ============================================================================

export type CardRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export type CardType =
  | 'equipment'
  | 'zone'
  | 'combatEvent'
  | 'randomEvent'
  | 'attribute'
  | 'item'
  | 'mount'
  | 'zoneQuest'
  | 'dimension'

export interface MisadventuresCardData {
  title: string
  type: CardType
  rarity: CardRarity
  subtitleTags: string
  peak: number
  badgeTopRight: string
  modifiersLine: string
  effectText: string
  flavorText: string
  footerLeft: string
  footerRight: string
  /** Apenas para tipo 'zone': setas de conexão (1 a 4) */
  zoneArrows: { top: boolean; right: boolean; bottom: boolean; left: boolean }
}

type ArtPreset = 'sword' | 'zone' | 'boss' | 'custom'
type ZoomMode = 'fit' | '50' | '75' | '100'

// ============================================================================
// CONSTANTES E PRESETS COERENTES COM O GUIA DO JOGO
// ============================================================================

const RARITY_LABELS: Record<
  CardRarity,
  { pt: string; code: string; stars: string }
> = {
  common: { pt: 'Comum', code: 'CM', stars: '◆' },
  uncommon: { pt: 'Incomum', code: 'IN', stars: '◆◆' },
  rare: { pt: 'Rara', code: 'RR', stars: '◆◆◆' },
  epic: { pt: 'Épica', code: 'EP', stars: '◆◆◆◆' },
  legendary: { pt: 'Lendária', code: 'LD', stars: '★ ◆◆◆◆◆ ★' },
}

const CARD_TYPE_META: Record<
  CardType,
  {
    label: string
    defaultPreset: ArtPreset
    sample: Omit<MisadventuresCardData, 'type' | 'rarity'>
  }
> = {
  equipment: {
    label: 'Equipamento',
    defaultPreset: 'sword',
    sample: {
      title: 'Espada Rúnica das Brasas Eternas do Abismo',
      subtitleTags: 'Arma · Espada, Rúnica',
      peak: 30,
      badgeTopRight: '',
      modifiersLine: '+12 ATAQUE  ·  +5 PRECISÃO',
      effectText:
        'Corte Flamejante (Direcionada · Fogo · 20 Vigor): Poder +40. Recarga: 1 turno de combate. Encantável a partir de +3.',
      flavorText:
        '“Sulcos rúnicos vertem uma brasa fria sobre a pedra antiga.”',
      footerLeft: 'REF. MÁX +10',
      footerRight: '1 MÃO',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  zone: {
    label: 'Zona',
    defaultPreset: 'zone',
    sample: {
      title: 'Farol das Cinzas Esquecidas',
      subtitleTags: 'Zona Costeira · Falésia',
      peak: 0,
      badgeTopRight: '2 SETAS',
      modifiersLine: 'AÇÕES: INICIAR EVENTO · VASCULHAR (VARA)',
      effectText:
        '[POSITIVO] Ao entrar nesta zona: ganhe +2 de Precisão enquanto estiver aqui. A névoa oculta trilhas ao norte.',
      flavorText:
        '“A lanterna gira sem chama, guiando apenas o que já afundou.”',
      footerLeft: 'MISSÕES: SIM',
      footerRight: 'COSTEIRA',
      zoneArrows: { top: true, right: true, bottom: false, left: false },
    },
  },
  combatEvent: {
    label: 'Evento de Combate',
    defaultPreset: 'boss',
    sample: {
      title: 'Sentinela de Obsidiana da Cripta Antiga',
      subtitleTags: 'Combate · Constructo · Elite',
      peak: 0,
      badgeTopRight: 'VIDA 68',
      modifiersLine: 'ATQ 14 · DEF 8 · PREC 4 · CEL 2 · PERF 3',
      effectText:
        'Comportamento: Defensivo. Coisa boa: Compre 2 recompensas da zona e ganhe 18 de ouro. Coisa ruim (nocaute): Perca 15 de ouro.',
      flavorText: '“Cada junta range como portões de ferro enferrujado.”',
      footerLeft: 'FUGA: 12+',
      footerRight: 'ELITE',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  randomEvent: {
    label: 'Evento Aleatório',
    defaultPreset: 'zone',
    sample: {
      title: 'A Ponte Bamba sobre o Desfiladeiro',
      subtitleTags: 'Evento · Montanhosa / Florestal',
      peak: 0,
      badgeTopRight: 'REQ: 2 DES',
      modifiersLine: 'REQUISITO: PAGAR 2 DESTREZA OU 15 VIGOR',
      effectText:
        'Coisa boa: Atravesse em segurança; compre 1 recompensa da zona. Coisa ruim: Perca 6 de vida e volte à zona anterior.',
      flavorText: '“As cordas gemem sob o peso de passos hesitantes.”',
      footerLeft: 'FUGA: LIVRE',
      footerRight: 'EVENTO',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  attribute: {
    label: 'Atributo',
    defaultPreset: 'sword',
    sample: {
      title: 'Força Ancestral dos Titãs',
      subtitleTags: 'Atributo · Aprimorado',
      peak: 0,
      badgeTopRight: '+1 FORÇA',
      modifiersLine: 'FORNECE: 1 FORÇA (ARTE EXCLUSIVA)',
      effectText:
        'Ao pagar esta carta para um requisito de combate: ganhe +3 de Ataque até o fim deste evento.',
      flavorText: '“O peso do mundo cede aos ombros que não recuam.”',
      footerLeft: 'PREÇO ×1,2',
      footerRight: 'ATRIBUTO',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  item: {
    label: 'Item',
    defaultPreset: 'sword',
    sample: {
      title: 'Elixir de Brasas Destiladas',
      subtitleTags: 'Item · Consumível · Poção',
      peak: 0,
      badgeTopRight: 'CONSUMÍVEL',
      modifiersLine: 'CATEGORIA: POÇÃO (VAI PARA O LIMBO)',
      effectText:
        'Usar: Recupere 12 de vida e ganhe +15% de efetividade em habilidades de Fogo durante 3 turnos de combate.',
      flavorText: '“O vidro permanece quente mesmo sob geada.”',
      footerLeft: 'ESTOQUE: 25G',
      footerRight: 'ITEM',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  mount: {
    label: 'Montaria',
    defaultPreset: 'zone',
    sample: {
      title: 'Corcel de Cobalto das Planícies',
      subtitleTags: 'Montaria · Fera · Elemental',
      peak: 0,
      badgeTopRight: 'MOV. 2 ZONAS',
      modifiersLine: 'INVENTÁRIO +4 SLOTS  ·  PASTA +10 CARTAS',
      effectText:
        'Passivo: Ganhe +4 de Celeridade e +2 de bônus em testes de fuga enquanto estiver montado.',
      flavorText: '“Seus cascos deixam faíscas azuis na terra úmida.”',
      footerLeft: 'BASE: 280G',
      footerRight: 'MONTARIA',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  zoneQuest: {
    label: 'Missão de Zona',
    defaultPreset: 'zone',
    sample: {
      title: 'Ecos da Cripta Submersa',
      subtitleTags: 'Missão · Origem: Farol das Cinzas',
      peak: 0,
      badgeTopRight: '2 ETAPAS',
      modifiersLine: 'ETAPA 1: COSTEIRA  →  ETAPA 2: SUBTERRÂNEA',
      effectText:
        'Objetivo: Vença 2 combates na zona Subterrânea e retorne ao Farol. Recompensa: 60 ouro + 1 Fragmento Abissal.',
      flavorText:
        '“O velho sineiro promete abrir o cofre selado se o sino calar.”',
      footerLeft: 'INDIVIDUAL',
      footerRight: 'MISSÃO',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
  dimension: {
    label: 'Carta de Dimensão',
    defaultPreset: 'boss',
    sample: {
      title: 'Arquipélago da Névoa Férrea',
      subtitleTags: 'Dimensão · Fantasia Sombria',
      peak: 0,
      badgeTopRight: 'ORDEM #01',
      modifiersLine: 'CONCLUSÃO: FAROL DAS CINZAS (3 FRAGMENTOS)',
      effectText:
        '[NEGATIVO] Todos os testes de fuga sofrem −1. Prêmio Máximo: 200 ouro + Relíquia do Vigia para cada aventureiro.',
      flavorText:
        '“Onde o mar termina, as torres de ferro começam a respirar.”',
      footerLeft: 'CHEGADA: URBANA',
      footerRight: 'DIMENSÃO',
      zoneArrows: { top: false, right: false, bottom: false, left: false },
    },
  },
}

// ============================================================================
// CSS PURO EMBUTIDO (Pronto para copiar e usar sem Tailwind!)
// ============================================================================

export const MISADVENTURES_PURE_CSS = `/* ==========================================================================
   MISADVENTURES TCG — PS1 / PSX CARD FRAME (848 x 1264 px)
   CSS Puro: zero dependências, bordas chanfradas estilo RPG 32-bit (1997-1999),
   dithering Bayer, animação de raridade e terço inferior translúcido.
   ========================================================================== */

.ma-card-root {
  /* Proporção exata da arte: 848 x 1264 */
  --ma-base-w: 848;
  --ma-base-h: 1264;
  aspect-ratio: 848 / 1264;
  position: relative;
  box-sizing: border-box;
  user-select: none;
  font-family: 'Courier New', Courier, monospace;
  color: #f2efe9;
  background-color: #141318;
  overflow: hidden;

  /* Tokens padrão uniformes (Preto / Grafite Escuro PS1 para TODAS as raridades) */
  --frame-outer-dark: #15161a;
  --frame-bevel-light: #9499a6;
  --frame-bevel-mid: #505561;
  --frame-bevel-dark: #252830;
  --frame-accent: #b5bcc9;
  --frame-accent-glow: rgba(0, 0, 0, 0.45);
  --gem-core: #6a707c;
  --gem-highlight: #cfd5e0;
  --gem-glow: rgba(106, 112, 124, 0.35);
  --rarity-label-color: #b5bcc9;
  --textbox-bg: rgba(12, 14, 19, 0.24);
  --textbox-border-light: rgba(164, 172, 190, 0.65);
  --textbox-border-dark: rgba(15, 17, 24, 0.85);
  --title-bg: linear-gradient(180deg, #323642 0%, #181a21 100%);
  --badge-bg: #22252e;
  --badge-text: #e6e9f0;

  /* Moldura externa chanfrada pixel-stepped */
  border: 4px solid var(--frame-outer-dark);
  box-shadow:
    inset 0 0 0 3px var(--frame-bevel-light),
    inset 0 0 0 7px var(--frame-bevel-mid),
    inset 0 0 0 10px var(--frame-bevel-dark),
    0 18px 40px rgba(0, 0, 0, 0.78);
}

.ma-card-root *,
.ma-card-root *::before,
.ma-card-root *::after {
  box-sizing: border-box;
}

/* ==========================================================================
   HUD SUPERIOR — CABEÇALHO DA CARTA & CARROSSEL DE TÍTULO NO HOVER
   ========================================================================== */

.ma-hud-overlay {
  position: absolute;
  inset: 14px;
  z-index: 6;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.ma-header-box {
  background: var(--title-bg);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 2px 2px 0 var(--textbox-border-light),
    inset -2px -2px 0 var(--textbox-border-dark),
    0 4px 0 rgba(0, 0, 0, 0.65);
  padding: 1.4% 2.4%;
  display: flex;
  flex-direction: column;
  gap: 4px;
  pointer-events: auto;
}

.ma-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

/* Carrossel infinito de título ao passar o mouse */
@keyframes ma-title-marquee {
  0% {
    transform: translateX(0%);
  }
  100% {
    transform: translateX(-50%);
  }
}

.ma-title-viewport {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  position: relative;
  cursor: default;
  mask-image: linear-gradient(90deg, #000 0%, #000 92%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 92%, transparent 100%);
}

.ma-title-viewport:hover {
  mask-image: linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%);
}

.ma-title-track {
  display: inline-flex;
  align-items: center;
  width: max-content;
  will-change: transform;
  transform: translateX(0%);
}

.ma-title-viewport:hover .ma-title-track {
  animation: ma-title-marquee 7s linear infinite;
}

.ma-card-title {
  margin: 0;
  font-size: clamp(13px, 2.35cqi, 24px);
  font-weight: 900;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #ffffff;
  text-shadow: 2px 2px 0 #09090d;
  white-space: nowrap;
  padding-right: 2.2em;
}

.ma-title-clone {
  opacity: 0;
  transition: opacity 0.15s ease;
}

.ma-title-viewport:hover .ma-title-clone {
  opacity: 1;
}

.ma-header-badges {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.ma-peak-badge,
.ma-top-badge {
  flex-shrink: 0;
  background: var(--badge-bg);
  color: var(--badge-text);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 1px 1px 0 var(--frame-bevel-light),
    inset -1px -1px 0 var(--frame-bevel-dark);
  padding: 2px 8px;
  font-size: clamp(10px, 1.55cqi, 16px);
  font-weight: 800;
  letter-spacing: 0.06em;
  text-shadow: 1px 1px 0 #000;
}

.ma-peak-badge {
  color: #fde68a;
  border-color: #15161a;
}

/* 2. INCOMUM — Verde esmeralda */
.ma-card-root[data-rarity='uncommon'] {
  --gem-core: #15803d;
  --gem-highlight: #4ade80;
  --gem-glow: rgba(34, 197, 94, 0.65);
  --rarity-label-color: #86efac;
}

/* 3. RARA — Azul safira */
.ma-card-root[data-rarity='rare'] {
  --gem-core: #1d4ed8;
  --gem-highlight: #60a5fa;
  --gem-glow: rgba(59, 130, 246, 0.72);
  --rarity-label-color: #93c5fd;
}

/* 4. ÉPICA — Roxo ametista */
.ma-card-root[data-rarity='epic'] {
  --gem-core: #6b21a8;
  --gem-highlight: #c084fc;
  --gem-glow: rgba(168, 85, 247, 0.78);
  --rarity-label-color: #d8b4fe;
}

/* 5. LENDÁRIA — Ouro celestial / âmbar */
.ma-card-root[data-rarity='legendary'] {
  --gem-core: #b45309;
  --gem-highlight: #fbbf24;
  --gem-glow: rgba(245, 158, 11, 0.85);
  --rarity-label-color: #fde68a;
}

/* ==========================================================================
   TERÇO INFERIOR — JANELA DE REGRAS RPG PS1 ALTA TRANSPARÊNCIA
   Permite enxergar claramente a arte PSX por baixo com desfoque sutil.
   ========================================================================== */

.ma-lower-third {
  margin-top: auto;
  height: 31.5%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 5px;
}

.ma-rpg-window {
  flex: 1;
  background: var(--textbox-bg);
  backdrop-filter: blur(3px) saturate(110%);
  -webkit-backdrop-filter: blur(3px) saturate(110%);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 2px 2px 0 var(--textbox-border-light),
    inset -2px -2px 0 var(--textbox-border-dark),
    0 -4px 14px rgba(0, 0, 0, 0.38);
  padding: 2% 2.6%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}

/* Faixa de modificadores / atributos */
.ma-modifiers-bar,
.ma-stat-strip {
  background: rgba(8, 10, 14, 0.28);
  border: 1px solid rgba(148, 153, 166, 0.45);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.14);
  padding: 3px 7px;
  font-size: clamp(9px, 1.45cqi, 15px);
  font-weight: 800;
  color: #e6ebf5;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-shadow:
    1px 1px 0 #000,
    -1px -1px 0 #000,
    1px -1px 0 #000,
    -1px 1px 0 #000,
    0 2px 4px rgba(0, 0, 0, 0.95);
}

/* Texto principal de efeito/regras com contorno escuro nítido para leitura */
.ma-effect-body {
  font-size: clamp(10px, 1.52cqi, 16px);
  line-height: 1.34;
  font-weight: 600;
  color: #ffffff;
  text-shadow:
    1px 1px 0 #050508,
    -1px -1px 0 #050508,
    1px -1px 0 #050508,
    -1px 1px 0 #050508,
    0 2px 6px rgba(0, 0, 0, 0.95);
  margin: 4px 0;
  overflow: hidden;
}

/* Flavor text em itálico */
.ma-flavor-text {
  font-size: clamp(9px, 1.3cqi, 13.5px);
  font-style: italic;
  font-weight: 600;
  line-height: 1.25;
  color: #e2e7f2;
  border-top: 1px dashed rgba(255, 255, 255, 0.32);
  padding-top: 4px;
  text-shadow:
    1px 1px 0 #000,
    -1px -1px 0 #000,
    0 2px 5px rgba(0, 0, 0, 0.95);
}

.ma-art-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  /* Preserva pixels nítidos estilo PS1 256x384 -> 848x1264 */
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* Textura de Bayer Dithering PS1 (16-bit color depth feel) */
.ma-psx-dither {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(rgba(0, 0, 0, 0.24) 1px, transparent 0),
    radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 0);
  background-size: 4px 4px;
  background-position: 0 0, 2px 2px;
  mix-blend-mode: overlay;
  z-index: 2;
}

/* Scanlines CRT opcionais */
.ma-psx-scanlines {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0) 0px,
    rgba(0, 0, 0, 0) 2px,
    rgba(0, 0, 0, 0.26) 3px,
    rgba(0, 0, 0, 0.26) 4px
  );
  z-index: 3;
}

/* ==========================================================================
   EFEITOS ANIMADOS POR RARIDADE (Rara, Épica, Lendária)
   ========================================================================== */

@keyframes ma-rare-shimmer {
  0% {
    transform: translateX(-140%) skewX(-22deg);
  }
  45%,
  100% {
    transform: translateX(240%) skewX(-22deg);
  }
}

@keyframes ma-epic-pulse {
  0%,
  100% {
    opacity: 0.35;
    box-shadow: inset 0 0 18px rgba(210, 122, 255, 0.45);
  }
  50% {
    opacity: 0.85;
    box-shadow: inset 0 0 34px rgba(234, 181, 255, 0.85);
  }
}

@keyframes ma-legendary-foil {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

.ma-rarity-fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
}

.ma-card-root[data-rarity='rare'] .ma-rarity-fx::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 38%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(158, 208, 255, 0.18) 50%,
    transparent 100%
  );
  animation: ma-rare-shimmer 4.5s infinite ease-in-out;
}

.ma-card-root[data-rarity='epic'] .ma-rarity-fx {
  border: 2px solid rgba(226, 150, 255, 0.65);
  animation: ma-epic-pulse 2.8s infinite ease-in-out;
}

.ma-card-root[data-rarity='legendary'] .ma-rarity-fx {
  background: linear-gradient(
    125deg,
    rgba(255, 224, 102, 0.14) 0%,
    rgba(255, 115, 64, 0.12) 25%,
    rgba(130, 255, 214, 0.12) 50%,
    rgba(255, 224, 102, 0.18) 75%,
    rgba(255, 174, 52, 0.14) 100%
  );
  background-size: 250% 250%;
  mix-blend-mode: screen;
  animation: ma-legendary-foil 5s infinite linear;
}

.ma-fx-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
  image-rendering: pixelated;
}

/* ==========================================================================
   CANTONEIRAS CHANFRADAS & GEMAS DE RARIDADE (Pixel-Bevel Corners)
   ========================================================================== */

.ma-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  z-index: 8;
  background: var(--frame-bevel-mid);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 2px 2px 0 var(--frame-bevel-light),
    inset -2px -2px 0 var(--frame-bevel-dark);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ma-corner--tl {
  top: 6px;
  left: 6px;
}
.ma-corner--tr {
  top: 6px;
  right: 6px;
}
.ma-corner--bl {
  bottom: 6px;
  left: 6px;
}
.ma-corner--br {
  bottom: 6px;
  right: 6px;
}

.ma-corner-gem {
  width: 10px;
  height: 10px;
  background: var(--gem-core);
  border: 1px solid var(--frame-outer-dark);
  box-shadow:
    inset 1.5px 1.5px 0 var(--gem-highlight),
    0 0 6px var(--gem-glow);
}

/* ==========================================================================
   HUD SUPERIOR — CABEÇALHO DA CARTA
   ========================================================================== */

.ma-hud-overlay {
  position: absolute;
  inset: 14px;
  z-index: 6;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.ma-header-box {
  background: var(--title-bg);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 2px 2px 0 var(--textbox-border-light),
    inset -2px -2px 0 var(--textbox-border-dark),
    0 4px 0 rgba(0, 0, 0, 0.65);
  padding: 1.4% 2.4%;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ma-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ma-card-title {
  margin: 0;
  font-size: clamp(13px, 2.35cqi, 24px);
  font-weight: 900;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #ffffff;
  text-shadow: 2px 2px 0 #09090d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ma-top-badge {
  flex-shrink: 0;
  background: var(--badge-bg);
  color: var(--badge-text);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 1px 1px 0 var(--frame-bevel-light),
    inset -1px -1px 0 var(--frame-bevel-dark);
  padding: 2px 8px;
  font-size: clamp(10px, 1.55cqi, 16px);
  font-weight: 800;
  letter-spacing: 0.06em;
  text-shadow: 1px 1px 0 #000;
}

.ma-header-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  padding-top: 3px;
  font-size: clamp(9px, 1.35cqi, 14px);
  color: var(--frame-accent);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.ma-rarity-pips {
  font-weight: 900;
  color: var(--rarity-label-color);
  text-shadow: 1px 1px 0 #000;
}

/* ==========================================================================
   SETAS DE CONEXÃO DE ZONA (Exclusivo para Carta de Zona)
   ========================================================================== */

.ma-zone-arrow {
  position: absolute;
  z-index: 7;
  width: 28px;
  height: 28px;
  background: var(--title-bg);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 1px 1px 0 var(--frame-bevel-light),
    0 2px 6px rgba(0, 0, 0, 0.8);
  color: var(--frame-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
  text-shadow: 1px 1px 0 #000;
}

.ma-zone-arrow--top {
  top: 2px;
  left: 50%;
  transform: translateX(-50%);
}
.ma-zone-arrow--bottom {
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
}
.ma-zone-arrow--left {
  left: 2px;
  top: 44%;
  transform: translateY(-50%);
}
.ma-zone-arrow--right {
  right: 2px;
  top: 44%;
  transform: translateY(-50%);
}

/* ==========================================================================
   TERÇO INFERIOR — JANELA DE REGRAS RPG PS1 EM VIDRO FOSCO TRANSLÚCIDO
   Ocupa ~31% inferiores deixando a arte PSX visível por baixo com blur.
   ========================================================================== */

.ma-lower-third {
  margin-top: auto;
  height: 31.5%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 5px;
}

.ma-rpg-window {
  flex: 1;
  background: rgba(12, 14, 19, 0.56);
  backdrop-filter: blur(8px) saturate(120%);
  -webkit-backdrop-filter: blur(8px) saturate(120%);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 2px 2px 0 var(--textbox-border-light),
    inset -2px -2px 0 var(--textbox-border-dark),
    0 -4px 16px rgba(0, 0, 0, 0.55);
  padding: 2% 2.6%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}

/* Faixa de modificadores / atributos */
.ma-modifiers-bar {
  background: rgba(8, 10, 14, 0.48);
  border: 1px solid var(--frame-bevel-mid);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.14);
  padding: 3px 7px;
  font-size: clamp(9px, 1.45cqi, 15px);
  font-weight: 800;
  color: var(--frame-accent);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-shadow: 1px 1px 0 #000;
}

/* Texto principal de efeito/regras */
.ma-effect-body {
  font-size: clamp(10px, 1.52cqi, 16px);
  line-height: 1.34;
  color: #f4f2ed;
  text-shadow: 1px 1px 1px #050508, 0 0 4px rgba(0, 0, 0, 0.85);
  margin: 4px 0;
  overflow: hidden;
}

/* Flavor text em itálico */
.ma-flavor-text {
  font-size: clamp(9px, 1.3cqi, 13.5px);
  font-style: italic;
  line-height: 1.25;
  color: #c5cad6;
  border-top: 1px dashed rgba(255, 255, 255, 0.22);
  padding-top: 4px;
  text-shadow: 1px 1px 1px #000;
}

/* Rodapé técnico da carta */
.ma-footer-bar {
  background: var(--title-bg);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 1px 1px 0 var(--textbox-border-light),
    inset -1px -1px 0 var(--textbox-border-dark);
  padding: 2px 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: clamp(8.5px, 1.25cqi, 13px);
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--frame-accent);
  text-transform: uppercase;
  text-shadow: 1px 1px 0 #000;
}
`

// ============================================================================
// GERADOR DE ARTE PSX SIMULADA EM CANVAS (256x384 -> 848x1264 Nearest-Neighbor)
// ============================================================================

function renderPsxSampleCanvas(
  canvas: HTMLCanvasElement,
  preset: ArtPreset,
  rarity: CardRarity,
) {
  // Pipeline do guia (Seção 3.1): renderizar em baixa resolução 256x384 e escalar sem suavização
  const W = 256
  const H = 384
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.imageSmoothingEnabled = false

  // Paleta influenciada sutilmente pela atmosfera da carta
  const skyTop =
    preset === 'zone' ? '#152238' : preset === 'boss' ? '#24101c' : '#12131a'
  const skyBottom =
    preset === 'zone' ? '#4d6b82' : preset === 'boss' ? '#592534' : '#282b38'

  // Céu/Fundo em bandas horizontais (color banding clássico de 15-bit PS1)
  const bands = 24
  for (let i = 0; i < bands; i++) {
    const t = i / bands
    ctx.fillStyle = i % 2 === 0 ? skyTop : skyBottom
    ctx.globalAlpha = 0.25 + t * 0.75
    ctx.fillRect(0, Math.floor((i * H) / bands), W, Math.ceil(H / bands) + 1)
  }
  ctx.globalAlpha = 1

  // Helper para desenhar polígonos low-poly com flat vertex shading
  const drawPoly = (pts: [number, number][], fill: string, stroke?: string) => {
    ctx.beginPath()
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(Math.round(x), Math.round(y))
      else ctx.lineTo(Math.round(x), Math.round(y))
    })
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  if (preset === 'sword') {
    // Altar de pedra low-poly no fundo
    drawPoly(
      [
        [20, 290],
        [80, 220],
        [176, 220],
        [236, 290],
        [236, 384],
        [20, 384],
      ],
      '#262933',
      '#14161c',
    )
    drawPoly(
      [
        [80, 220],
        [176, 220],
        [164, 248],
        [92, 248],
      ],
      '#3c404f',
    )

    // Brilho rúnico atrás da espada
    const glowColor =
      rarity === 'legendary'
        ? '#ffaa22'
        : rarity === 'epic'
          ? '#b84dff'
          : rarity === 'rare'
            ? '#3b9eff'
            : rarity === 'uncommon'
              ? '#38c982'
              : '#ff6a1a'

    // Lâmina facetada (duas metades com iluminação plana PS1)
    drawPoly(
      [
        [128, 36],
        [114, 70],
        [118, 210],
        [128, 210],
      ],
      '#9da6ba',
      '#1a1c24',
    )
    drawPoly(
      [
        [128, 36],
        [142, 70],
        [138, 210],
        [128, 210],
      ],
      '#5d6475',
      '#1a1c24',
    )

    // Sulco rúnico brilhante central
    ctx.fillStyle = glowColor
    ctx.fillRect(126, 68, 4, 132)
    ctx.fillRect(122, 102, 12, 3)
    ctx.fillRect(122, 142, 12, 3)

    // Guarda-mão angular
    drawPoly(
      [
        [88, 206],
        [168, 206],
        [160, 218],
        [96, 218],
      ],
      '#6e5838',
      '#1c150c',
    )
    // Gema na guarda
    ctx.fillStyle = glowColor
    ctx.fillRect(124, 208, 8, 8)

    // Empunhadura & Pomo
    ctx.fillStyle = '#3b2316'
    ctx.fillRect(123, 218, 10, 34)
    drawPoly(
      [
        [128, 250],
        [137, 258],
        [128, 266],
        [119, 258],
      ],
      '#7a623e',
      '#1c150c',
    )
  } else if (preset === 'zone') {
    // Lua baixa pixelada
    ctx.fillStyle = '#dce6f2'
    ctx.fillRect(172, 48, 28, 28)
    ctx.fillStyle = '#9fb2c9'
    ctx.fillRect(176, 54, 10, 8)

    // Montanhas distantes com névoa PS1
    drawPoly(
      [
        [0, 175],
        [55, 110],
        [120, 165],
        [195, 95],
        [256, 155],
        [256, 240],
        [0, 240],
      ],
      '#394e63',
    )

    // Mar / Falésia
    drawPoly(
      [
        [0, 195],
        [256, 195],
        [256, 384],
        [0, 384],
      ],
      '#1c2b3a',
    )

    // Marco memorável: Farol Low-Poly na falésia
    drawPoly(
      [
        [15, 265],
        [125, 190],
        [155, 235],
        [130, 384],
        [0, 384],
      ],
      '#282c34',
      '#121417',
    )
    // Torre do farol
    drawPoly(
      [
        [86, 188],
        [94, 116],
        [112, 116],
        [120, 188],
      ],
      '#b8b2a6',
      '#22201e',
    )
    drawPoly(
      [
        [103, 116],
        [112, 116],
        [120, 188],
        [103, 188],
      ],
      '#7d786e',
    )
    // Lanterna do farol
    ctx.fillStyle = '#ffcf54'
    ctx.fillRect(96, 102, 14, 14)
    drawPoly(
      [
        [92, 102],
        [103, 88],
        [114, 102],
      ],
      '#5c2626',
    )
  } else if (preset === 'boss') {
    // Chão de templo sombrio em perspectiva affine
    drawPoly(
      [
        [0, 240],
        [256, 240],
        [256, 384],
        [0, 384],
      ],
      '#1b1621',
    )

    // Silhueta blocada da Sentinela de Obsidiana (Low-poly)
    // Ombros largos
    drawPoly(
      [
        [54, 110],
        [102, 86],
        [154, 86],
        [202, 110],
        [186, 178],
        [70, 178],
      ],
      '#2d293b',
      '#0e0c14',
    )
    // Peitoral facetado iluminado
    drawPoly(
      [
        [88, 104],
        [128, 96],
        [168, 104],
        [156, 172],
        [100, 172],
      ],
      '#47415c',
    )
    // Cabeça cúbica com visor brilhante
    drawPoly(
      [
        [108, 52],
        [148, 52],
        [144, 88],
        [112, 88],
      ],
      '#38334a',
      '#0e0c14',
    )
    ctx.fillStyle = '#ff3b5c'
    ctx.fillRect(114, 66, 28, 6)
    // Núcleo rúnico no peito
    ctx.fillStyle = '#ff3b5c'
    ctx.fillRect(122, 124, 12, 16)
    // Braços massivos
    drawPoly(
      [
        [44, 122],
        [72, 122],
        [66, 224],
        [36, 218],
      ],
      '#252130',
      '#0e0c14',
    )
    drawPoly(
      [
        [184, 122],
        [212, 122],
        [220, 218],
        [190, 224],
      ],
      '#252130',
      '#0e0c14',
    )
  }

  // Terço inferior propositalmente mais escuro/limpo conforme Seção 3.1 ("Terço inferior com menos detalhe")
  const grad = ctx.createLinearGradient(0, H * 0.62, 0, H)
  grad.addColorStop(0, 'rgba(8, 9, 14, 0)')
  grad.addColorStop(1, 'rgba(8, 9, 14, 0.72)')
  ctx.fillStyle = grad
  ctx.fillRect(0, Math.floor(H * 0.62), W, Math.ceil(H * 0.38))

  // Dithering pontilhado no canvas
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)'
  for (let y = 0; y < H; y += 2) {
    for (let x = y % 4 === 0 ? 0 : 1; x < W; x += 2) {
      ctx.fillRect(x, y, 1, 1)
    }
  }
}

// ============================================================================
// COMPONENTE REUTILIZÁVEL DO FRAME DA CARTA (848 x 1264)
// ============================================================================

export interface MisadventuresCardFrameProps {
  card: MisadventuresCardData
  imageSrc?: string | null
  artPreset?: ArtPreset
  showScanlines?: boolean
  showDither?: boolean
  style?: React.CSSProperties
  className?: string
}

export const MisadventuresCardFrame: React.FC<MisadventuresCardFrameProps> = ({
  card,
  imageSrc,
  artPreset = 'sword',
  showScanlines = true,
  showDither = true,
  style,
  className = '',
}) => {
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const particlesCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Renderiza arte PSX de exemplo quando não houver imagem customizada
  useEffect(() => {
    if (!imageSrc && sampleCanvasRef.current) {
      renderPsxSampleCanvas(sampleCanvasRef.current, artPreset, card.rarity)
    }
  }, [imageSrc, artPreset, card.rarity])

  // Partículas pixeladas em Canvas leve para cartas Épicas e Lendárias
  useEffect(() => {
    const canvas = particlesCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (card.rarity !== 'epic' && card.rarity !== 'legendary') {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }

    const W = 212 // 1/4 de 848 para pixels nítidos PS1
    const H = 316 // 1/4 de 1264
    canvas.width = W
    canvas.height = H

    const count = card.rarity === 'legendary' ? 26 : 14
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vy: -(0.25 + Math.random() * 0.55),
      vx: (Math.random() - 0.5) * 0.25,
      size: Math.random() > 0.65 ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
    }))

    let animId = 0
    const tick = () => {
      ctx.clearRect(0, 0, W, H)
      for (const p of particles) {
        p.y += p.vy
        p.x += p.vx + Math.sin(p.phase) * 0.12
        p.phase += 0.05
        if (p.y < 4) {
          p.y = H - 6
          p.x = Math.random() * W
        }
        const alpha = 0.45 + 0.45 * Math.sin(p.phase * 1.5)
        ctx.fillStyle =
          card.rarity === 'legendary'
            ? `rgba(255, 228, 115, ${alpha.toFixed(2)})`
            : `rgba(224, 145, 255, ${alpha.toFixed(2)})`
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
      }
      animId = requestAnimationFrame(tick)
    }

    animId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animId)
  }, [card.rarity])

  const rarityInfo = RARITY_LABELS[card.rarity]

  return (
    <div
      className={`ma-card-root ${className}`}
      data-rarity={card.rarity}
      style={{ containerType: 'inline-size', ...style }}
    >
      {/* 1. Viewport da Arte 848 x 1264 */}
      <div className="ma-art-viewport">
        {imageSrc ? (
          <img src={imageSrc} alt={card.title} className="ma-art-image" />
        ) : (
          <canvas ref={sampleCanvasRef} className="ma-art-image" />
        )}
        {showDither && <div className="ma-psx-dither" />}
        {showScanlines && <div className="ma-psx-scanlines" />}
        <div className="ma-rarity-fx" />
        <canvas ref={particlesCanvasRef} className="ma-fx-canvas" />
      </div>

      {/* 2. Cantoneiras Pixel-Bevel com Gemas de Raridade */}
      <div className="ma-corner ma-corner--tl">
        <span className="ma-corner-gem" />
      </div>
      <div className="ma-corner ma-corner--tr">
        <span className="ma-corner-gem" />
      </div>
      <div className="ma-corner ma-corner--bl">
        <span className="ma-corner-gem" />
      </div>
      <div className="ma-corner ma-corner--br">
        <span className="ma-corner-gem" />
      </div>

      {/* 3. Setas de Conexão (Exclusivo para Carta de Zona) */}
      {card.type === 'zone' && (
        <>
          {card.zoneArrows.top && (
            <div className="ma-zone-arrow ma-zone-arrow--top">▲</div>
          )}
          {card.zoneArrows.bottom && (
            <div className="ma-zone-arrow ma-zone-arrow--bottom">▼</div>
          )}
          {card.zoneArrows.left && (
            <div className="ma-zone-arrow ma-zone-arrow--left">◀</div>
          )}
          {card.zoneArrows.right && (
            <div className="ma-zone-arrow ma-zone-arrow--right">▶</div>
          )}
        </>
      )}

      {/* 4. HUD Sobreposto (Cabeçalho Superior + Terço Inferior Reservado) */}
      <div className="ma-hud-overlay">
        {/* Cabeçalho */}
        <header className="ma-header-box">
          <div className="ma-header-top">
            <div
              className="ma-title-viewport"
              title="Passe o mouse para rolar o título completo"
            >
              <div className="ma-title-track">
                <h2 className="ma-card-title">{card.title || 'Sem Título'}</h2>
                <span
                  className="ma-card-title ma-title-clone"
                  aria-hidden="true"
                >
                  {card.title || 'Sem Título'}
                </span>
              </div>
            </div>

            <div className="ma-header-badges">
              {typeof card.peak === 'number' && card.peak > 0 && (
                <span className="ma-peak-badge">PICO {card.peak}</span>
              )}
              {card.badgeTopRight && (
                <span className="ma-top-badge">{card.badgeTopRight}</span>
              )}
            </div>
          </div>
          <div className="ma-header-sub">
            <span>{card.subtitleTags}</span>
            <span
              className="ma-rarity-pips"
              title={`Raridade: ${rarityInfo.pt}`}
            >
              {rarityInfo.pt.toUpperCase()} {rarityInfo.stars}
            </span>
          </div>
        </header>

        {/* Terço Inferior (UI de Regras & Flavor Text) */}
        <section className="ma-lower-third">
          <div className="ma-rpg-window">
            {card.modifiersLine && (
              <div className="ma-modifiers-bar ma-stat-strip">
                {card.modifiersLine}
              </div>
            )}
            <p className="ma-effect-body">{card.effectText}</p>
            {card.flavorText && (
              <div className="ma-flavor-text">{card.flavorText}</div>
            )}
          </div>

          <footer className="ma-footer-bar">
            <span>{card.footerLeft}</span>
            <span>848×1264 · PSX-UI</span>
            <span>{card.footerRight}</span>
          </footer>
        </section>
      </div>
    </div>
  )
}

// ============================================================================
// APP PRÉ-VISUALIZADOR INTERATIVO E EXPORTADOR DE CÓDIGO
// ============================================================================

export default function App() {
  const [selectedType, setSelectedType] = useState<CardType>('equipment')
  const [rarity, setRarity] = useState<CardRarity>('rare')
  const [cardData, setCardData] = useState<MisadventuresCardData>({
    type: 'equipment',
    rarity: 'rare',
    ...CARD_TYPE_META.equipment.sample,
  })

  const [artPreset, setArtPreset] = useState<ArtPreset>('sword')
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState<string>('')
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit')
  const [showScanlines, setShowScanlines] = useState<boolean>(true)
  const [showDither, setShowDither] = useState<boolean>(true)
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview')
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null)

  // Troca de tipo de carta carrega um preset coerente com o guia do Misadventures
  const handleSelectType = (nextType: CardType) => {
    const meta = CARD_TYPE_META[nextType]
    setSelectedType(nextType)
    setCardData({
      type: nextType,
      rarity,
      ...meta.sample,
    })
    if (!customImageUrl) {
      setArtPreset(meta.defaultPreset)
    }
  }

  const handleSelectRarity = (nextRarity: CardRarity) => {
    setRarity(nextRarity)
    setCardData((prev) => ({ ...prev, rarity: nextRarity }))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result)
        setArtPreset('custom')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault()
    if (!urlInput.trim()) {
      setCustomImageUrl(null)
      setArtPreset(CARD_TYPE_META[selectedType].defaultPreset)
      return
    }
    setCustomImageUrl(urlInput.trim())
    setArtPreset('custom')
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopiedNotice(label)
    setTimeout(() => setCopiedNotice(null), 2400)
  }

  // Cálculo de dimensão de exibição mantendo rigorosamente 848 / 1264
  const getPreviewDimensions = (): React.CSSProperties => {
    switch (zoomMode) {
      case '50':
        return { width: '424px', height: '632px' }
      case '75':
        return { width: '636px', height: '948px' }
      case '100':
        return { width: '848px', height: '1264px' }
      case 'fit':
      default:
        return {
          width: 'min(440px, 88vw)',
          maxHeight: '82vh',
        }
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0c0d12',
        color: '#e6e8f0',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Injeta o CSS puro da carta no documento */}
      <style>{MISADVENTURES_PURE_CSS}</style>

      {/* Barra Superior do Estúdio */}
      <header
        style={{
          backgroundColor: '#14161f',
          borderBottom: '1px solid #262a3a',
          padding: '12px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                background: '#2b59c3',
                color: '#fff',
                fontFamily: 'monospace',
                fontWeight: 800,
                fontSize: '12px',
                padding: '3px 8px',
                borderRadius: '4px',
              }}
            >
              PSX / 1997–1999
            </span>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Misadventures — Frame TCG (848 × 1264 px)
            </h1>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#949ab0' }}>
            CSS Puro + Canvas · Proporção exata 848:1264 · Terço inferior
            reservado para UI
          </p>
        </div>

        {/* Abas Preview vs Código CSS/React */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid #353b52',
              background: activeTab === 'preview' ? '#2b59c3' : '#1b1e2b',
              color: '#fff',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            Pré-visualizador Interativo
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid #353b52',
              background: activeTab === 'code' ? '#2b59c3' : '#1b1e2b',
              color: '#fff',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            Exportar CSS Puro & TSX
          </button>
        </div>
      </header>

      {activeTab === 'preview' ? (
        <main
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '20px',
            padding: '20px',
            maxWidth: '1440px',
            width: '100%',
            margin: '0 auto',
          }}
        >
          {/* PAINEL DE CONTROLES (ESQUERDA) */}
          <aside
            style={{
              backgroundColor: '#14161f',
              border: '1px solid #262a3a',
              borderRadius: '10px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            {/* 1. Raridade & Título / Pico */}
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#9aa1b8',
                }}
              >
                1. Raridade, Título e Pico
              </label>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: '6px',
                }}
              >
                {(
                  [
                    'common',
                    'uncommon',
                    'rare',
                    'epic',
                    'legendary',
                  ] as CardRarity[]
                ).map((rKey) => {
                  const active = rarity === rKey
                  return (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => handleSelectRarity(rKey)}
                      style={{
                        padding: '7px 6px',
                        borderRadius: '6px',
                        border: active
                          ? '1px solid #598bff'
                          : '1px solid #2a2f42',
                        background: active ? '#223359' : '#181a24',
                        color: active ? '#fff' : '#b4bacd',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      {RARITY_LABELS[rKey].pt}
                    </button>
                  )
                })}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1fr',
                  gap: '8px',
                }}
              >
                <input
                  type="text"
                  value={cardData.title}
                  onChange={(e) =>
                    setCardData({ ...cardData, title: e.target.value })
                  }
                  placeholder="Título da carta (passe o mouse no card)"
                  style={inputStyle}
                />
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={cardData.peak}
                  onChange={(e) =>
                    setCardData({
                      ...cardData,
                      peak: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  title="Requisito de Pico (0 oculta a badge)"
                  placeholder="Pico (0 = oculto)"
                  style={inputStyle}
                />
                <input
                  type="text"
                  value={cardData.badgeTopRight}
                  onChange={(e) =>
                    setCardData({ ...cardData, badgeTopRight: e.target.value })
                  }
                  placeholder="Badge extra"
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    setCardData({
                      ...cardData,
                      title:
                        'Lâmina Ancestral do Crepúsculo Carmesim dos Guardiões Esquecidos',
                    })
                  }
                  style={{
                    padding: '4px 8px',
                    borderRadius: '5px',
                    border: '1px solid #353b52',
                    background: '#1b1e2b',
                    color: '#cbd5e1',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  Testar Título Longo (Carrossel)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCardData({
                      ...cardData,
                      peak: cardData.peak > 0 ? 0 : 30,
                    })
                  }
                  style={{
                    padding: '4px 8px',
                    borderRadius: '5px',
                    border: '1px solid #353b52',
                    background: '#1b1e2b',
                    color: '#fde68a',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {cardData.peak > 0
                    ? `Ocultar Pico (Atual: ${cardData.peak})`
                    : 'Mostrar Pico (Pico 30)'}
                </button>
              </div>
            </div>

            {/* 2. Tipo de Carta */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#9aa1b8',
                  marginBottom: '8px',
                }}
              >
                2. Tipo de Carta (Vocabulário Oficial)
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '6px',
                }}
              >
                {(Object.keys(CARD_TYPE_META) as CardType[]).map((tKey) => {
                  const active = selectedType === tKey
                  return (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => handleSelectType(tKey)}
                      style={{
                        padding: '7px 8px',
                        borderRadius: '6px',
                        border: active
                          ? '1px solid #598bff'
                          : '1px solid #2a2f42',
                        background: active ? '#223359' : '#181a24',
                        color: active ? '#fff' : '#b4bacd',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      {CARD_TYPE_META[tKey].label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 3. Testar Imagem 848x1264 ou Cena PSX */}
            <div
              style={{
                background: '#191c28',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #2a2f42',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#9aa1b8',
                }}
              >
                3. Arte de Fundo (848 × 1264 px)
              </span>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'sword', label: 'PSX Espada' },
                    { id: 'zone', label: 'PSX Farol' },
                    { id: 'boss', label: 'PSX Chefe' },
                  ] as { id: ArtPreset; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setCustomImageUrl(null)
                      setArtPreset(p.id)
                    }}
                    style={{
                      padding: '5px 10px',
                      fontSize: '12px',
                      borderRadius: '5px',
                      border:
                        !customImageUrl && artPreset === p.id
                          ? '1px solid #598bff'
                          : '1px solid #32384d',
                      background:
                        !customImageUrl && artPreset === p.id
                          ? '#243763'
                          : '#14161f',
                      color: '#e2e6f0',
                      cursor: 'pointer',
                    }}
                  >
                    {p.label}
                  </button>
                ))}

                <label
                  style={{
                    padding: '5px 10px',
                    fontSize: '12px',
                    borderRadius: '5px',
                    border: '1px solid #3c8c64',
                    background: '#163626',
                    color: '#a8f0cb',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Enviar Imagem...
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <form
                onSubmit={handleApplyUrl}
                style={{ display: 'flex', gap: '6px' }}
              >
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Ou cole a URL da imagem 848x1264..."
                  style={{
                    flex: 1,
                    background: '#11131a',
                    border: '1px solid #2e3447',
                    borderRadius: '5px',
                    padding: '6px 8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '6px 10px',
                    borderRadius: '5px',
                    border: '1px solid #3a4159',
                    background: '#252a3b',
                    color: '#fff',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  Aplicar
                </button>
              </form>
            </div>

            {/* 4. Campos Editáveis da Carta */}
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#9aa1b8',
                }}
              >
                4. Conteúdo da Carta
              </span>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr',
                  gap: '8px',
                }}
              >
                <input
                  type="text"
                  value={cardData.title}
                  onChange={(e) =>
                    setCardData({ ...cardData, title: e.target.value })
                  }
                  placeholder="Título da carta"
                  style={inputStyle}
                />
                <input
                  type="text"
                  value={cardData.badgeTopRight}
                  onChange={(e) =>
                    setCardData({ ...cardData, badgeTopRight: e.target.value })
                  }
                  placeholder="Badge (ex: PICO 30)"
                  style={inputStyle}
                />
              </div>

              <input
                type="text"
                value={cardData.subtitleTags}
                onChange={(e) =>
                  setCardData({ ...cardData, subtitleTags: e.target.value })
                }
                placeholder="Categoria · Etiquetas"
                style={inputStyle}
              />

              <input
                type="text"
                value={cardData.modifiersLine}
                onChange={(e) =>
                  setCardData({ ...cardData, modifiersLine: e.target.value })
                }
                placeholder="Linha de Modificadores / Atributos"
                style={inputStyle}
              />

              <textarea
                rows={3}
                value={cardData.effectText}
                onChange={(e) =>
                  setCardData({ ...cardData, effectText: e.target.value })
                }
                placeholder="Efeito, habilidade ou regras..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />

              <input
                type="text"
                value={cardData.flavorText}
                onChange={(e) =>
                  setCardData({ ...cardData, flavorText: e.target.value })
                }
                placeholder="Flavor text (1 a 2 frases)"
                style={inputStyle}
              />

              {/* Setas de conexão caso seja Carta de Zona */}
              {selectedType === 'zone' && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#191c28',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: '#9aa1b8', fontWeight: 600 }}>
                    Setas de Zona:
                  </span>
                  {(['top', 'right', 'bottom', 'left'] as const).map((dir) => (
                    <label
                      key={dir}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={cardData.zoneArrows[dir]}
                        onChange={(e) =>
                          setCardData({
                            ...cardData,
                            zoneArrows: {
                              ...cardData.zoneArrows,
                              [dir]: e.target.checked,
                            },
                          })
                        }
                      />
                      {dir === 'top'
                        ? 'Norte'
                        : dir === 'right'
                          ? 'Leste'
                          : dir === 'bottom'
                            ? 'Sul'
                            : 'Oeste'}
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Filtros PS1 */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                fontSize: '12px',
                color: '#c4cadb',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={showDither}
                  onChange={(e) => setShowDither(e.target.checked)}
                />
                Bayer Dithering PS1
              </label>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={showScanlines}
                  onChange={(e) => setShowScanlines(e.target.checked)}
                />
                Scanlines CRT
              </label>
            </div>
          </aside>

          {/* PALCO DE PRÉ-VISUALIZAÇÃO DA CARTA (DIREITA) */}
          <section
            style={{
              backgroundColor: '#10121a',
              border: '1px solid #262a3a',
              borderRadius: '10px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              overflow: 'auto',
            }}
          >
            {/* Controles de Escala (Fit, 50%, 75%, 100% 848x1264) */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                gap: '8px',
                paddingBottom: '10px',
                borderBottom: '1px solid #222636',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  color: '#9aa1b8',
                  fontFamily: 'monospace',
                }}
              >
                Resolução nativa da arte: <strong>848 × 1264 px</strong> (2:3)
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {(
                  [
                    { id: 'fit', label: 'Ajustar à Tela' },
                    { id: '50', label: '50% (424×632)' },
                    { id: '75', label: '75% (636×948)' },
                    { id: '100', label: '100% Real (848×1264)' },
                  ] as { id: ZoomMode; label: string }[]
                ).map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setZoomMode(z.id)}
                    style={{
                      padding: '5px 9px',
                      borderRadius: '5px',
                      border:
                        zoomMode === z.id
                          ? '1px solid #598bff'
                          : '1px solid #2d3245',
                      background: zoomMode === z.id ? '#223359' : '#181a24',
                      color: '#fff',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Frame Renderizado */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                padding: '8px 0',
              }}
            >
              <MisadventuresCardFrame
                card={cardData}
                imageSrc={customImageUrl}
                artPreset={artPreset}
                showScanlines={showScanlines}
                showDither={showDither}
                style={getPreviewDimensions()}
              />
            </div>
          </section>
        </main>
      ) : (
        /* ABA DE EXPORTAÇÃO DE CSS PURO PARA O PROJETO VITE / REACT 19 */
        <main
          style={{
            maxWidth: '1100px',
            width: '100%',
            margin: '20px auto',
            padding: '0 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              background: '#14161f',
              border: '1px solid #262a3a',
              borderRadius: '10px',
              padding: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '16px' }}>
                  MisadventuresCardFrame.css (CSS Puro — Zero Dependências)
                </h2>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: '12px',
                    color: '#9aa1b8',
                  }}
                >
                  Compatível diretamente com o seu <code>package.json</code>{' '}
                  (React 19 + Vite, sem necessidade de Tailwind). Usa{' '}
                  <code>aspect-ratio: 848 / 1264</code> e{' '}
                  <code>container-type: inline-size</code> para escalar a
                  tipografia em qualquer tamanho de carta.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(MISADVENTURES_PURE_CSS, 'CSS Puro copiado!')
                }
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #4c8bf5',
                  background: '#2b59c3',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                {copiedNotice || 'Copiar CSS Completo'}
              </button>
            </div>

            <pre
              style={{
                background: '#0b0c10',
                border: '1px solid #232736',
                borderRadius: '8px',
                padding: '14px',
                fontSize: '12px',
                fontFamily: 'monospace',
                color: '#cbd5e1',
                maxHeight: '520px',
                overflow: 'auto',
                margin: 0,
              }}
            >
              {MISADVENTURES_PURE_CSS}
            </pre>
          </div>
        </main>
      )}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#11131a',
  border: '1px solid #2e3447',
  borderRadius: '6px',
  padding: '8px 10px',
  color: '#f2f4fa',
  fontSize: '13px',
  fontFamily: 'inherit',
}
