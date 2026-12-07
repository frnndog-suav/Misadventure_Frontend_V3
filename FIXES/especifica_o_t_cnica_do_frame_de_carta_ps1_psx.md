# Especificação Técnica: Frame de Carta PS1/PSX — Misadventures TCG

> **Objetivo deste documento:** Fornecer instruções determinísticas, estrutura DOM/React e CSS puro (zero dependências) para que qualquer modelo de IA gere ou monte o componente visual de **qualquer carta do Misadventures** sobre uma imagem de arte fornecida.
> **Escopo:** Este arquivo cobre exclusivamente o **frame/layout da carta** (`MisadventuresCardFrame`). Não inclui ferramentas de estúdio ou pré-visualizador.

---

## 1. Regras Obrigatórias de Layout e Estética

1. **Estética PS1 / PSX (1997–1999):**
   - Proporção obrigatória **2:3 retrato** (`aspect-ratio: 848 / 1264`, resolução base `848 × 1264 px`).
   - Renderização da arte com `image-rendering: pixelated; image-rendering: crisp-edges;`.
   - Moldura externa estilizada em estilo RPG 32-bit com chanfros low-poly facetados, textura pixelada (metal/pedra), rebites nos cantos, brasões centrais nos quatro eixos e bastiões angulares com gemas indicadoras de raridade.
   - Efeitos atmosféricos opcionais sobre a arte: _Bayer Dithering_ 16-bit e _Scanlines CRT_, além de partículas pixeladas animadas em `<canvas>` para cartas **Épicas** e **Lendárias**.

2. **Restrições e Diretrizes Visuais Específicas:**
   - **Sem rodapé inferior:** Não renderizar barra de rodapé na base da carta (sem textos como `REF. MÁX +10`, `848×1264`, `PSX-UI`, `1 MÃO` ou `2 MÃOS`).
   - **Sem badge extra no cabeçalho:** Não renderizar badges extras como `"BARREIRA"`, `"VIDA 68"` ou `"2 SETAS"` ao lado do título. O cabeçalho exibe **apenas** o título da carta e, **exclusivamente quando `peak > 0`**, a badge `PICO {valor}`.
   - **Indicador de Raridade:** Mantido no lado direito da sub-linha do cabeçalho, usando losangos (`◆`) sem estrelas laterais na raridade Lendária:
     - `common` → `COMUM ◆`
     - `uncommon` → `INCOMUM ◆◆`
     - `rare` → `RARA ◆◆◆`
     - `epic` → `ÉPICA ◆◆◆◆`
     - `legendary` → `LENDÁRIA ◆◆◆◆◆` _(sem `★` em volta)_
   - **Carrossel Horizontal no Hover (Título e Subtítulo):** Tanto o **título principal** quanto o **texto logo abaixo do título** (`subtitleTags` — categoria e etiquetas) devem possuir um _marquee_ horizontal infinito (`animation: ma-marquee-ltr`) que desloca o texto continuamente para a direita ao passar o cursor (`:hover`) e para imediatamente quando o cursor sai.
   - **Caixa de Regras em Vidro Fosco Alta Transparência + Scroll Vertical:**
     - A janela inferior (`ma-rpg-window`) só deve ser renderizada se a carta possuir conteúdo textual (`modifiersLine`, `effectText` ou `flavorText`).
     - Deve ter fundo altamente transparente (`rgba(10, 12, 18, 0.28)`) com efeito de vidro fosco (`backdrop-filter: blur(6px) saturate(115%)`) para manter a arte visível por baixo, compensado por contorno de sombra nítido (`text-shadow`) no texto.
     - A área interna de descrição (`ma-scroll-area`) deve ter **rolagem vertical (`overflow-y: auto`)** estilizada em estilo PS1 para acomodar textos longos de efeitos, habilidades e _flavor text_ sem estourar o terço inferior.

---

## 2. Anatomia e Hierarquia de Camadas (Z-Index)

A carta é um contêiner relativo (`ma-card-root`) com `container-type: inline-size` (permitindo tipografia fluida em `cqi` proporcional à largura da carta em qualquer escala).

```text
.ma-card-root (aspect-ratio: 848 / 1264, position: relative, overflow: hidden)
│
├── [z-index: 1] .ma-art-viewport          -> Imagem da arte (100% width/height, object-fit: cover, pixelated)
│   ├── [z-index: 2] .ma-psx-dither        -> Camada de dithering Bayer PS1
│   ├── [z-index: 3] .ma-psx-scanlines     -> Linhas de varredura CRT
│   ├── [z-index: 4] .ma-rarity-fx         -> Shimmer (Rara), Pulso (Épica) ou Foil prismático (Lendária)
│   └── [z-index: 5] canvas.ma-fx-canvas   -> Partículas pixeladas animadas (Épica e Lendária)
│
├── [z-index: 6] .ma-hud-overlay           -> Área útil interna (inset: 24px na borda estilizada)
│   │
│   ├── TOPO: header.ma-header-box
│   │   ├── .ma-header-top
│   │   │   ├── .ma-title-viewport         -> Carrossel horizontal infinito no :hover (para a direita)
│   │   │   │   └── .ma-title-track        -> Contém título original + clone para loop contínuo
│   │   │   └── .ma-peak-badge             -> Renderizado APENAS se peak > 0 ("PICO {peak}")
│   │   └── .ma-header-sub
│   │       ├── .ma-subtitle-viewport      -> Carrossel horizontal infinito no :hover (para a direita)
│   │       │   └── .ma-subtitle-track     -> Categoria e etiquetas + clone para loop contínuo
│   │       └── .ma-rarity-pips            -> Ex: "RARA ◆◆◆" ou "LENDÁRIA ◆◆◆◆◆"
│   │
│   └── BASE (~32% inferiores): section.ma-lower-third (renderizada apenas se houver textos)
│       └── .ma-rpg-window                 -> Janela de vidro fosco translúcido (blur 6px, alpha 0.28)
│           └── .ma-scroll-area            -> Contêiner com overflow-y: auto (scroll vertical)
│               ├── .ma-modifiers-bar      -> Faixa superior de atributos/modificadores/requisitos
│               ├── .ma-effect-body        -> Efeitos, habilidades, desfechos ou etapas
│               └── .ma-flavor-text        -> Texto narrativo em itálico (separado por linha tracejada)
│
├── [z-index: 7] .ma-psx-ornate-border     -> Faixas texturizadas, brasões nos 4 eixos e rebites
├── [z-index: 8] .ma-zone-arrow            -> Setas direcionais (▲ ▼ ◀ ▶) EXCLUSIVAS para type === 'zone'
└── [z-index: 9] .ma-corner (--tl/tr/bl/br)-> Cantoneiras chanfradas com gema colorida por raridade
```

---

## 3. Mapeamento de Campos por Tipo de Carta

Ao gerar uma carta a partir dos dados do jogo e de uma imagem de arte, preencha os campos visuais do componente seguindo exatamente esta tabela:

| Tipo (`type`)     | `title`              | `subtitleTags`                             | `peak`                                | `modifiersLine`                                           | `effectText`                                                                           | `flavorText`                   | Extras                                          |
| :---------------- | :------------------- | :----------------------------------------- | :------------------------------------ | :-------------------------------------------------------- | :------------------------------------------------------------------------------------- | :----------------------------- | :---------------------------------------------- |
| **`equipment`**   | Nome do equipamento  | `{Categoria} · {Etiquetas}`                | Requisito de Pico (`0` se não houver) | Modificadores principais (ex: `+12 ATAQUE · +5 PRECISÃO`) | Habilidades (Forma, Elemento, Custo, Poder, Recarga) + Efeitos + Refino/Encantamento   | Citação / descrição narrativa  | —                                               |
| **`zone`**        | Título único da zona | `Zona {Tipo} · {Local}`                    | `0`                                   | `AÇÕES: {Lista de ações locais}`                          | Efeitos marcados com `[POSITIVO]` ou `[NEGATIVO]` + serviços disponíveis               | Descrição atmosférica do lugar | `zoneArrows` (`top`, `right`, `bottom`, `left`) |
| **`combatEvent`** | Título do encontro   | `Combate · {Criatura} · {Categoria}`       | `0`                                   | `VIDA {N} · ATQ {N} · DEF {N} · PREC {N} · CEL {N}`       | `Comportamento: {X}. Coisa boa: {Recompensa}. Coisa ruim: {Penalidade}.` + Habilidades | Ambientação do combate         | —                                               |
| **`randomEvent`** | Título do evento     | `Evento · {Tipos de zona}`                 | `0`                                   | `REQUISITO: {Custo ou verificação mínima}`                | `Coisa boa: {Efeito}. Coisa ruim: {Efeito}.`                                           | Narrativa da situação          | —                                               |
| **`attribute`**   | Nome da carta        | `Atributo · {Básico/Sinérgico/Aprimorado}` | `0`                                   | `FORNECE: {Atributo(s)}`                                  | Efeito especial (se Aprimorado) ou vazio                                               | Frase temática                 | —                                               |
| **`item`**        | Nome do item         | `Item · {Categoria} · {Etiquetas}`         | `0`                                   | `CATEGORIA: {Categoria}` (ou ferramenta de coleta)        | `Usar: {Efeito}` (para consumíveis) ou regra do item                                   | Descrição do objeto            | —                                               |
| **`mount`**       | Nome da montaria     | `Montaria · {Criatura} · {Tipos}`          | `0`                                   | `MOV. 2 ZONAS · INVENTÁRIO +4 · PASTA +10`                | Efeitos passivos e habilidades da montaria                                             | Descrição da criatura/veículo  | —                                               |
| **`zoneQuest`**   | Título da missão     | `Missão · Origem: {Zona de origem}`        | `0`                                   | `ETAPAS: {Resumo das zonas/etapas}`                       | `Objetivo: {Texto}. Recompensa: {Prêmios}.`                                            | Gancho narrativo               | —                                               |
| **`dimension`**   | Nome da dimensão     | `Dimensão · Ordem #{N}`                    | `0`                                   | `CONCLUSÃO: {Zona} ({Itens necessários})`                 | Efeitos globais (`[POSITIVO]`/`[NEGATIVO]`), Chefe Final e `Prêmio Máximo`             | Lenda da dimensão              | —                                               |

> **Nota para Cartas sem Caixa de Texto:** Se uma carta (por exemplo, um Atributo Básico puramente ilustrativo) tiver `modifiersLine`, `effectText` e `flavorText` vazios, a seção `.ma-lower-third` não é renderizada, exibindo 100% da arte entre o cabeçalho e a moldura.

---

## 4. Código CSS Puro Completo (`MisadventuresCardFrame.css`)

```css
/* ==========================================================================
   MISADVENTURES TCG — PS1 / PSX CARD FRAME (848 x 1264 px)
   CSS Puro: zero dependências externas.
   ========================================================================== */

.ma-card-root {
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

  /* Tokens base da interface PS1 */
  --frame-outer-dark: #15161a;
  --frame-bevel-light: #9499a6;
  --frame-bevel-mid: #505561;
  --frame-bevel-dark: #252830;
  --frame-accent: #c7cedb;
  --gem-core: #6a707c;
  --gem-highlight: #cfd5e0;
  --gem-glow: rgba(106, 112, 124, 0.35);
  --rarity-label-color: #c7cedb;
  --textbox-border-light: rgba(178, 186, 204, 0.65);
  --textbox-border-dark: rgba(12, 14, 20, 0.88);
  --title-bg: linear-gradient(
    180deg,
    rgba(46, 50, 62, 0.92) 0%,
    rgba(20, 22, 29, 0.95) 100%
  );
  --badge-bg: #22252e;
  --badge-text: #fde68a;

  /* Paleta padrão da borda externa (Ferro Forjado PSX) */
  --trim-outer: #0b0c10;
  --trim-hi: #8c95a6;
  --trim-mid: #434957;
  --trim-lo: #232730;
  --trim-deep: #13151b;
  --trim-filigree: #697387;
  --trim-rivet: #b8c2d4;

  border: 5px solid var(--trim-outer);
  box-shadow:
    inset 0 0 0 3px var(--trim-hi),
    inset 0 0 0 8px var(--trim-mid),
    inset 0 0 0 12px var(--trim-lo),
    inset 0 0 0 15px var(--trim-outer),
    inset 0 0 0 17px var(--trim-filigree),
    inset 0 0 0 20px var(--trim-deep),
    0 22px 48px rgba(0, 0, 0, 0.86);
}

.ma-card-root *,
.ma-card-root *::before,
.ma-card-root *::after {
  box-sizing: border-box;
}

/* ==========================================================================
   VARIAÇÕES DE MATERIAL DA BORDA ESTILIZADA (Ferro, Pedra Rúnica, Bronze)
   ========================================================================== */

.ma-card-root[data-border='stone'] {
  --trim-outer: #0d0c0b;
  --trim-hi: #948d81;
  --trim-mid: #524d46;
  --trim-lo: #2e2b27;
  --trim-deep: #191715;
  --trim-filigree: #736b5f;
  --trim-rivet: #bab2a4;
}

.ma-card-root[data-border='gilded'] {
  --trim-outer: #0f0b07;
  --trim-hi: #c9a255;
  --trim-mid: #785b28;
  --trim-lo: #423114;
  --trim-deep: #211809;
  --trim-filigree: #9e7b38;
  --trim-rivet: #edd08c;
}

/* ==========================================================================
   TOKENS DE COR POR RARIDADE (Gemas e Rótulo)
   ========================================================================== */

.ma-card-root[data-rarity='uncommon'] {
  --gem-core: #15803d;
  --gem-highlight: #4ade80;
  --gem-glow: rgba(34, 197, 94, 0.65);
  --rarity-label-color: #86efac;
}

.ma-card-root[data-rarity='rare'] {
  --gem-core: #1d4ed8;
  --gem-highlight: #60a5fa;
  --gem-glow: rgba(59, 130, 246, 0.72);
  --rarity-label-color: #93c5fd;
}

.ma-card-root[data-rarity='epic'] {
  --gem-core: #6b21a8;
  --gem-highlight: #c084fc;
  --gem-glow: rgba(168, 85, 247, 0.78);
  --rarity-label-color: #d8b4fe;
}

.ma-card-root[data-rarity='legendary'] {
  --gem-core: #b45309;
  --gem-highlight: #fbbf24;
  --gem-glow: rgba(245, 158, 11, 0.85);
  --rarity-label-color: #fde68a;
}

/* ==========================================================================
   VIEWPORT DA ARTE & FILTROS PSX
   ========================================================================== */

.ma-art-viewport {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  background-color: #101218;
}

.ma-art-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.ma-psx-dither {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    radial-gradient(rgba(0, 0, 0, 0.24) 1px, transparent 0),
    radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 0);
  background-size: 4px 4px;
  background-position:
    0 0,
    2px 2px;
  mix-blend-mode: overlay;
  z-index: 2;
}

.ma-psx-scanlines {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0) 0px,
    rgba(0, 0, 0, 0) 2px,
    rgba(0, 0, 0, 0.24) 3px,
    rgba(0, 0, 0, 0.24) 4px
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
   MOLDURA EXTERNA ESTILIZADA PS1 (Faixas, Brasões, Rebites e Cantoneiras)
   ========================================================================== */

.ma-psx-ornate-border {
  position: absolute;
  inset: 0;
  z-index: 7;
  pointer-events: none;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.ma-psx-border-band {
  position: absolute;
  background-color: var(--trim-mid);
  background-image:
    repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.08) 0px,
      rgba(255, 255, 255, 0.08) 2px,
      rgba(0, 0, 0, 0.24) 2px,
      rgba(0, 0, 0, 0.24) 4px
    ),
    repeating-linear-gradient(
      0deg,
      rgba(0, 0, 0, 0.18) 0px,
      rgba(0, 0, 0, 0.18) 2px,
      transparent 2px,
      transparent 4px
    );
  border: 2px solid var(--trim-outer);
  box-shadow:
    inset 1px 1px 0 var(--trim-hi),
    inset -1px -1px 0 var(--trim-lo);
}

.ma-psx-border-band--top {
  top: 3px;
  left: 34px;
  right: 34px;
  height: 15px;
}
.ma-psx-border-band--bottom {
  bottom: 3px;
  left: 34px;
  right: 34px;
  height: 15px;
}
.ma-psx-border-band--left {
  left: 3px;
  top: 34px;
  bottom: 34px;
  width: 15px;
}
.ma-psx-border-band--right {
  right: 3px;
  top: 34px;
  bottom: 34px;
  width: 15px;
}

.ma-psx-crest {
  position: absolute;
  background: linear-gradient(
    180deg,
    var(--trim-hi) 0%,
    var(--trim-mid) 48%,
    var(--trim-lo) 100%
  );
  border: 2px solid var(--trim-outer);
  box-shadow:
    inset 1px 1px 0 rgba(255, 255, 255, 0.35),
    inset -1px -1px 0 var(--trim-deep),
    0 2px 4px rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ma-psx-crest--top {
  top: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 84px;
  height: 18px;
  clip-path: polygon(8% 0%, 92% 0%, 100% 50%, 92% 100%, 8% 100%, 0% 50%);
}
.ma-psx-crest--bottom {
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 84px;
  height: 18px;
  clip-path: polygon(8% 0%, 92% 0%, 100% 50%, 92% 100%, 8% 100%, 0% 50%);
}
.ma-psx-crest--left {
  left: 2px;
  top: 50%;
  transform: translateY(-50%);
  width: 18px;
  height: 76px;
  clip-path: polygon(50% 0%, 100% 10%, 100% 90%, 50% 100%, 0% 90%, 0% 10%);
}
.ma-psx-crest--right {
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
  width: 18px;
  height: 76px;
  clip-path: polygon(50% 0%, 100% 10%, 100% 90%, 50% 100%, 0% 90%, 0% 10%);
}

.ma-psx-crest-core {
  width: 8px;
  height: 8px;
  background: var(--gem-core);
  border: 1px solid var(--trim-outer);
  box-shadow:
    inset 1px 1px 0 var(--gem-highlight),
    0 0 5px var(--gem-glow);
  transform: rotate(45deg);
}

.ma-psx-rivet {
  position: absolute;
  width: 6px;
  height: 6px;
  background: var(--trim-rivet);
  border: 1px solid var(--trim-outer);
  box-shadow: inset 1px 1px 0 #ffffff;
}

.ma-psx-rivet--tl-h {
  top: 7px;
  left: 42px;
}
.ma-psx-rivet--tr-h {
  top: 7px;
  right: 42px;
}
.ma-psx-rivet--bl-h {
  bottom: 7px;
  left: 42px;
}
.ma-psx-rivet--br-h {
  bottom: 7px;
  right: 42px;
}
.ma-psx-rivet--tl-v {
  top: 42px;
  left: 7px;
}
.ma-psx-rivet--tr-v {
  top: 42px;
  right: 7px;
}
.ma-psx-rivet--bl-v {
  bottom: 42px;
  left: 7px;
}
.ma-psx-rivet--br-v {
  bottom: 42px;
  right: 7px;
}

.ma-corner {
  position: absolute;
  width: 34px;
  height: 34px;
  z-index: 9;
  background: linear-gradient(
    135deg,
    var(--trim-hi) 0%,
    var(--trim-mid) 52%,
    var(--trim-lo) 100%
  );
  border: 2px solid var(--trim-outer);
  box-shadow:
    inset 2px 2px 0 rgba(255, 255, 255, 0.32),
    inset -2px -2px 0 var(--trim-deep),
    0 3px 6px rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ma-corner--tl {
  top: 4px;
  left: 4px;
  clip-path: polygon(0 0, 100% 0, 100% 62%, 62% 100%, 0 100%);
}
.ma-corner--tr {
  top: 4px;
  right: 4px;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 38% 100%, 0 62%);
}
.ma-corner--bl {
  bottom: 4px;
  left: 4px;
  clip-path: polygon(0 0, 62% 0, 100% 38%, 100% 100%, 0 100%);
}
.ma-corner--br {
  bottom: 4px;
  right: 4px;
  clip-path: polygon(38% 0, 100% 0, 100% 100%, 0 100%, 0 38%);
}

.ma-corner-socket {
  width: 18px;
  height: 18px;
  background: var(--trim-deep);
  border: 1px solid var(--trim-outer);
  box-shadow:
    inset 1px 1px 0 rgba(0, 0, 0, 0.9),
    1px 1px 0 rgba(255, 255, 255, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(45deg);
}

.ma-corner-gem {
  width: 10px;
  height: 10px;
  background: var(--gem-core);
  border: 1px solid var(--frame-outer-dark);
  box-shadow:
    inset 1.5px 1.5px 0 var(--gem-highlight),
    0 0 8px var(--gem-glow);
}

/* ==========================================================================
   SETAS DE CONEXÃO DE ZONA (Exclusivo para type === 'zone')
   ========================================================================== */

.ma-zone-arrow {
  position: absolute;
  z-index: 8;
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
   HUD SOBREPOSTO — CABEÇALHO E CARROSSEL INFINITO PARA A DIREITA NO HOVER
   ========================================================================== */

.ma-hud-overlay {
  position: absolute;
  inset: 24px;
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
  padding: 1.5% 2.4%;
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

/* Animação contínua deslocando o texto para a direita no :hover */
@keyframes ma-marquee-ltr {
  0% {
    transform: translateX(-50%);
  }
  100% {
    transform: translateX(0%);
  }
}

.ma-title-viewport,
.ma-subtitle-viewport {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  position: relative;
  cursor: default;
  mask-image: linear-gradient(90deg, #000 0%, #000 92%, transparent 100%);
  -webkit-mask-image: linear-gradient(
    90deg,
    #000 0%,
    #000 92%,
    transparent 100%
  );
}

.ma-title-viewport:hover,
.ma-subtitle-viewport:hover {
  mask-image: linear-gradient(
    90deg,
    transparent 0%,
    #000 5%,
    #000 95%,
    transparent 100%
  );
  -webkit-mask-image: linear-gradient(
    90deg,
    transparent 0%,
    #000 5%,
    #000 95%,
    transparent 100%
  );
}

.ma-title-track,
.ma-subtitle-track {
  display: inline-flex;
  align-items: center;
  width: max-content;
  will-change: transform;
  transform: translateX(0%);
}

.ma-title-viewport:hover .ma-title-track {
  animation: ma-marquee-ltr 7s linear infinite;
}

.ma-subtitle-viewport:hover .ma-subtitle-track {
  animation: ma-marquee-ltr 8s linear infinite;
}

.ma-marquee-clone {
  display: none;
}

.ma-title-viewport:hover .ma-marquee-clone,
.ma-subtitle-viewport:hover .ma-marquee-clone {
  display: inline-block;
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

.ma-peak-badge {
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
  gap: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  padding-top: 3px;
  font-size: clamp(9px, 1.35cqi, 14px);
  color: var(--frame-accent);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.ma-subtitle-text {
  white-space: nowrap;
  padding-right: 2.4em;
  text-shadow: 1px 1px 0 #000;
}

.ma-rarity-pips {
  flex-shrink: 0;
  font-weight: 900;
  color: var(--rarity-label-color);
  text-shadow: 1px 1px 0 #000;
}

/* ==========================================================================
   TERÇO INFERIOR — JANELA DE REGRAS EM VIDRO FOSCO TRANSPARENTE + SCROLL
   ========================================================================== */

.ma-lower-third {
  margin-top: auto;
  height: 31.5%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  pointer-events: auto;
}

.ma-rpg-window {
  height: 100%;
  background: rgba(10, 12, 18, 0.28);
  backdrop-filter: blur(6px) saturate(115%);
  -webkit-backdrop-filter: blur(6px) saturate(115%);
  border: 2px solid var(--frame-outer-dark);
  box-shadow:
    inset 2px 2px 0 var(--textbox-border-light),
    inset -2px -2px 0 var(--textbox-border-dark),
    0 -4px 16px rgba(0, 0, 0, 0.45);
  padding: 2% 2.4%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Área interna rolável verticalmente para descrições longas */
.ma-scroll-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
  scrollbar-width: thin;
  scrollbar-color: rgba(164, 172, 190, 0.65) rgba(10, 12, 18, 0.35);
}

.ma-scroll-area::-webkit-scrollbar {
  width: 5px;
}

.ma-scroll-area::-webkit-scrollbar-track {
  background: rgba(10, 12, 18, 0.35);
  border-left: 1px solid rgba(255, 255, 255, 0.12);
}

.ma-scroll-area::-webkit-scrollbar-thumb {
  background: rgba(164, 172, 190, 0.7);
  border: 1px solid #0b0c10;
}

.ma-modifiers-bar {
  flex-shrink: 0;
  background: rgba(8, 10, 14, 0.34);
  border: 1px solid rgba(164, 172, 190, 0.45);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.14);
  padding: 3px 7px;
  font-size: clamp(9px, 1.45cqi, 15px);
  font-weight: 800;
  color: #eef2fa;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-shadow:
    1px 1px 0 #000,
    -1px -1px 0 #000,
    1px -1px 0 #000,
    -1px 1px 0 #000,
    0 2px 4px rgba(0, 0, 0, 0.95);
}

.ma-effect-body {
  margin: 0;
  font-size: clamp(10px, 1.52cqi, 16px);
  line-height: 1.36;
  font-weight: 600;
  color: #ffffff;
  text-shadow:
    1px 1px 0 #050508,
    -1px -1px 0 #050508,
    1px -1px 0 #050508,
    -1px 1px 0 #050508,
    0 2px 6px rgba(0, 0, 0, 0.98);
}

.ma-flavor-text {
  flex-shrink: 0;
  font-size: clamp(9px, 1.3cqi, 13.5px);
  font-style: italic;
  font-weight: 600;
  line-height: 1.28;
  color: #e6ebf5;
  border-top: 1px dashed rgba(255, 255, 255, 0.35);
  padding-top: 4px;
  text-shadow:
    1px 1px 0 #000,
    -1px -1px 0 #000,
    0 2px 5px rgba(0, 0, 0, 0.98);
}
```

---

## 5. Código do Componente React / TSX (`MisadventuresCardFrame.tsx`)

```tsx
import React, { useEffect, useRef } from 'react'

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

export type BorderStyleMode = 'iron' | 'stone' | 'gilded'

export interface MisadventuresCardData {
  title: string
  type: CardType
  rarity: CardRarity
  /** Exibido abaixo do título com carrossel horizontal no hover */
  subtitleTags: string
  /** Requisito de Pico (exibido apenas se > 0) */
  peak?: number
  /** Faixa superior dentro da caixa de texto (modificadores, atributos ou ações) */
  modifiersLine?: string
  /** Texto principal de efeitos, habilidades ou regras */
  effectText?: string
  /** Texto narrativo em itálico na base da caixa de texto */
  flavorText?: string
  /** Apenas para type === 'zone': setas de conexão nas bordas */
  zoneArrows?: { top: boolean; right: boolean; bottom: boolean; left: boolean }
}

export interface MisadventuresCardFrameProps {
  card: MisadventuresCardData
  imageSrc: string
  borderStyle?: BorderStyleMode
  showScanlines?: boolean
  showDither?: boolean
  style?: React.CSSProperties
  className?: string
}

const RARITY_DISPLAY: Record<CardRarity, { label: string; pips: string }> = {
  common: { label: 'COMUM', pips: '◆' },
  uncommon: { label: 'INCOMUM', pips: '◆◆' },
  rare: { label: 'RARA', pips: '◆◆◆' },
  epic: { label: 'ÉPICA', pips: '◆◆◆◆' },
  legendary: { label: 'LENDÁRIA', pips: '◆◆◆◆◆' },
}

export const MisadventuresCardFrame: React.FC<MisadventuresCardFrameProps> = ({
  card,
  imageSrc,
  borderStyle = 'iron',
  showScanlines = true,
  showDither = true,
  style,
  className = '',
}) => {
  const particlesCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Partículas pixeladas 1/4 de escala para cartas Épicas e Lendárias
  useEffect(() => {
    const canvas = particlesCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (card.rarity !== 'epic' && card.rarity !== 'legendary') {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }

    const W = 212
    const H = 316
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

  const rarityInfo = RARITY_DISPLAY[card.rarity]
  const hasTextContent = Boolean(
    card.modifiersLine?.trim() ||
    card.effectText?.trim() ||
    card.flavorText?.trim(),
  )

  return (
    <div
      className={`ma-card-root ${className}`}
      data-rarity={card.rarity}
      data-border={borderStyle}
      style={{ containerType: 'inline-size', ...style }}
    >
      {/* 1. Viewport da Arte (848 x 1264) */}
      <div className="ma-art-viewport">
        <img src={imageSrc} alt={card.title} className="ma-art-image" />
        {showDither && <div className="ma-psx-dither" />}
        {showScanlines && <div className="ma-psx-scanlines" />}
        <div className="ma-rarity-fx" />
        <canvas ref={particlesCanvasRef} className="ma-fx-canvas" />
      </div>

      {/* 2. Moldura Externa Estilizada PS1 / PSX */}
      <div className="ma-psx-ornate-border" aria-hidden="true">
        <div className="ma-psx-border-band ma-psx-border-band--top" />
        <div className="ma-psx-border-band ma-psx-border-band--bottom" />
        <div className="ma-psx-border-band ma-psx-border-band--left" />
        <div className="ma-psx-border-band ma-psx-border-band--right" />

        <div className="ma-psx-crest ma-psx-crest--top">
          <span className="ma-psx-crest-core" />
        </div>
        <div className="ma-psx-crest ma-psx-crest--bottom">
          <span className="ma-psx-crest-core" />
        </div>
        <div className="ma-psx-crest ma-psx-crest--left">
          <span className="ma-psx-crest-core" />
        </div>
        <div className="ma-psx-crest ma-psx-crest--right">
          <span className="ma-psx-crest-core" />
        </div>

        <span className="ma-psx-rivet ma-psx-rivet--tl-h" />
        <span className="ma-psx-rivet ma-psx-rivet--tr-h" />
        <span className="ma-psx-rivet ma-psx-rivet--bl-h" />
        <span className="ma-psx-rivet ma-psx-rivet--br-h" />
        <span className="ma-psx-rivet ma-psx-rivet--tl-v" />
        <span className="ma-psx-rivet ma-psx-rivet--tr-v" />
        <span className="ma-psx-rivet ma-psx-rivet--bl-v" />
        <span className="ma-psx-rivet ma-psx-rivet--br-v" />
      </div>

      {/* 3. Cantoneiras Chanfradas com Gemas de Raridade */}
      <div className="ma-corner ma-corner--tl">
        <span className="ma-corner-socket">
          <span className="ma-corner-gem" />
        </span>
      </div>
      <div className="ma-corner ma-corner--tr">
        <span className="ma-corner-socket">
          <span className="ma-corner-gem" />
        </span>
      </div>
      <div className="ma-corner ma-corner--bl">
        <span className="ma-corner-socket">
          <span className="ma-corner-gem" />
        </span>
      </div>
      <div className="ma-corner ma-corner--br">
        <span className="ma-corner-socket">
          <span className="ma-corner-gem" />
        </span>
      </div>

      {/* 4. Setas de Conexão (Exclusivo para Carta de Zona) */}
      {card.type === 'zone' && card.zoneArrows && (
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

      {/* 5. HUD Sobreposto */}
      <div className="ma-hud-overlay">
        {/* Cabeçalho Superior */}
        <header className="ma-header-box">
          <div className="ma-header-top">
            <div className="ma-title-viewport">
              <div className="ma-title-track">
                <span
                  className="ma-card-title ma-marquee-clone"
                  aria-hidden="true"
                >
                  {card.title}
                </span>
                <h2 className="ma-card-title">{card.title}</h2>
              </div>
            </div>

            {typeof card.peak === 'number' && card.peak > 0 && (
              <span className="ma-peak-badge">PICO {card.peak}</span>
            )}
          </div>

          <div className="ma-header-sub">
            <div className="ma-subtitle-viewport">
              <div className="ma-subtitle-track">
                <span
                  className="ma-subtitle-text ma-marquee-clone"
                  aria-hidden="true"
                >
                  {card.subtitleTags}
                </span>
                <span className="ma-subtitle-text">{card.subtitleTags}</span>
              </div>
            </div>

            <span className="ma-rarity-pips">
              {rarityInfo.label} {rarityInfo.pips}
            </span>
          </div>
        </header>

        {/* Terço Inferior (Renderizado apenas se a carta tiver textos de regras/descrição) */}
        {hasTextContent && (
          <section className="ma-lower-third">
            <div className="ma-rpg-window">
              <div className="ma-scroll-area">
                {card.modifiersLine && (
                  <div className="ma-modifiers-bar">{card.modifiersLine}</div>
                )}
                {card.effectText && (
                  <p className="ma-effect-body">{card.effectText}</p>
                )}
                {card.flavorText && (
                  <div className="ma-flavor-text">{card.flavorText}</div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
```

---

## 6. Exemplo de Instanciação (HTML Estático Equivalente)

Caso outra IA precise gerar apenas HTML + CSS puro sem React, esta é a estrutura exata do DOM que ela deve produzir:

```html
<div
  class="ma-card-root"
  data-rarity="legendary"
  data-border="iron"
  style="container-type: inline-size; width: 424px;"
>
  <div class="ma-art-viewport">
    <img
      src="arte-da-carta.webp"
      alt="Cajado Rúnico da Égide"
      class="ma-art-image"
    />
    <div class="ma-psx-dither"></div>
    <div class="ma-psx-scanlines"></div>
    <div class="ma-rarity-fx"></div>
  </div>

  <div class="ma-psx-ornate-border" aria-hidden="true">
    <div class="ma-psx-border-band ma-psx-border-band--top"></div>
    <div class="ma-psx-border-band ma-psx-border-band--bottom"></div>
    <div class="ma-psx-border-band ma-psx-border-band--left"></div>
    <div class="ma-psx-border-band ma-psx-border-band--right"></div>
    <div class="ma-psx-crest ma-psx-crest--top">
      <span class="ma-psx-crest-core"></span>
    </div>
    <div class="ma-psx-crest ma-psx-crest--bottom">
      <span class="ma-psx-crest-core"></span>
    </div>
    <div class="ma-psx-crest ma-psx-crest--left">
      <span class="ma-psx-crest-core"></span>
    </div>
    <div class="ma-psx-crest ma-psx-crest--right">
      <span class="ma-psx-crest-core"></span>
    </div>
    <span class="ma-psx-rivet ma-psx-rivet--tl-h"></span>
    <span class="ma-psx-rivet ma-psx-rivet--tr-h"></span>
    <span class="ma-psx-rivet ma-psx-rivet--bl-h"></span>
    <span class="ma-psx-rivet ma-psx-rivet--br-h"></span>
    <span class="ma-psx-rivet ma-psx-rivet--tl-v"></span>
    <span class="ma-psx-rivet ma-psx-rivet--tr-v"></span>
    <span class="ma-psx-rivet ma-psx-rivet--bl-v"></span>
    <span class="ma-psx-rivet ma-psx-rivet--br-v"></span>
  </div>

  <div class="ma-corner ma-corner--tl">
    <span class="ma-corner-socket"><span class="ma-corner-gem"></span></span>
  </div>
  <div class="ma-corner ma-corner--tr">
    <span class="ma-corner-socket"><span class="ma-corner-gem"></span></span>
  </div>
  <div class="ma-corner ma-corner--bl">
    <span class="ma-corner-socket"><span class="ma-corner-gem"></span></span>
  </div>
  <div class="ma-corner ma-corner--br">
    <span class="ma-corner-socket"><span class="ma-corner-gem"></span></span>
  </div>

  <div class="ma-hud-overlay">
    <header class="ma-header-box">
      <div class="ma-header-top">
        <div class="ma-title-viewport">
          <div class="ma-title-track">
            <span class="ma-card-title ma-marquee-clone" aria-hidden="true"
              >Cajado Rúnico da Égide Prismática</span
            >
            <h2 class="ma-card-title">Cajado Rúnico da Égide Prismática</h2>
          </div>
        </div>
        <span class="ma-peak-badge">PICO 30</span>
      </div>

      <div class="ma-header-sub">
        <div class="ma-subtitle-viewport">
          <div class="ma-subtitle-track">
            <span class="ma-subtitle-text ma-marquee-clone" aria-hidden="true"
              >Arma · Cajado, Arcano, Proteção</span
            >
            <span class="ma-subtitle-text"
              >Arma · Cajado, Arcano, Proteção</span
            >
          </div>
        </div>
        <span class="ma-rarity-pips">LENDÁRIA ◆◆◆◆◆</span>
      </div>
    </header>

    <section class="ma-lower-third">
      <div class="ma-rpg-window">
        <div class="ma-scroll-area">
          <div class="ma-modifiers-bar">
            +10 DEFESA MÁGICA · +6 PRECISÃO ARCANA
          </div>
          <p class="ma-effect-body">
            Círculo de Proteção (Reação · Arcano · 25 Vigor): Conjura 8 runas
            orbitais que reduzem em 45% o dano do próximo ataque. Recarga: 2
            turnos.
          </p>
          <div class="ma-flavor-text">
            “O cristal na ponta do cajado ressoa com os símbolos antigos da
            caverna.”
          </div>
        </div>
      </div>
    </section>
  </div>
</div>
```
