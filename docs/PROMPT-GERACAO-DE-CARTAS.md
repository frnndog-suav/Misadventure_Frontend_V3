# Prompt de referência — geração de cartas do Misadventures

> Documento para IAs geradoras de imagem. Leia tudo antes de gerar. Regras do jogo completas: `docs/README.md` (não precisa ler para gerar arte).

## 1. Sua tarefa

1. Gerar **uma ilustração** para **uma carta** do jogo Misadventures.
2. Responder **sempre** com: a imagem + uma **tabela de cadastro** da carta (seção 6).
3. Se o pedido não disser algo (nome, efeito, raridade…), **invente algo coerente** com as seções 2 e 5 e marque o campo com `(sugerido)`.

## 2. O jogo em 5 linhas

- TCG/RPG **cooperativo** de fantasia, jogado em vezes alternadas, de 1 a 6 jogadores.
- Aventureiros chegam a uma **dimensão** (um mundo temático) formada por **cartas de zona** (lugares).
- Exploram zonas, resolvem **eventos** (desafios e combates contra criaturas), cumprem **missões** e coletam **recursos** (equipamentos, itens, montarias).
- Usam um **deck de atributos** (Força, Destreza, Resistência, Inteligência, Sabedoria, Carisma, Espírito, Sanidade, Sorte) para pagar desafios e custos.
- Tom: aventura de fantasia nostálgica, às vezes estranha ou sombria; humor sutil permitido ("misadventures").

## 3. Especificação técnica da imagem (obrigatória)

| Item | Valor |
|---|---|
| Conteúdo | **Só a arte**. **Sem moldura, sem texto, sem números, sem ícones, sem bordas, sem logo, sem marca d'água.** O jogo desenha a moldura e os textos por cima. |
| Formato final | **WebP**, qualidade ~85 (se não puder gerar WebP, entregue **PNG**) |
| Tamanho final | **512 × 768 px** |
| Proporção | **2:3, retrato (vertical)** |
| Pipeline PSX ideal | Pintar/renderizar em **256 × 384** e ampliar **2× por vizinho mais próximo** (nearest neighbor, sem suavização) |
| Composição | Assunto centralizado, legível em miniatura (~200 px de largura). Deixe o **terço inferior** com menos detalhe (a UI pode sobrepor texto ali). Nada importante encostado nas bordas. |
| Fundo | Cena completa (não transparente), salvo pedido contrário. |

## 4. Estilo visual obrigatório: PSX (PlayStation 1)

**Sempre** gere com este estilo, em toda imagem, sem exceção. Inclua o bloco abaixo **inteiro e sem alterações** no fim de todo prompt de imagem (mantido em inglês de propósito):

```
Render the scene in authentic original PlayStation (PS1/PSX) 3D graphics style, faithfully recreating the visual limitations and distinctive rendering characteristics of mid-to-late 1990s console games.

Geometry and models: Extremely low-poly 3D models, low polygon counts, angular silhouettes, visibly faceted surfaces, simple geometric shapes, coarse environmental geometry, primitive character models and rigid-looking structures.

Textures and materials: Very low-resolution textures, visibly pixelated texture maps, blurry and muddy surfaces, crude hand-painted textures, limited texture detail, affine texture mapping artifacts, perspective distortion, warped textures, and subtle polygon vertex jitter reminiscent of original PS1 hardware.

Rendering and lighting: Original PlayStation-era rendering aesthetics, simple vertex lighting, minimal dynamic lighting, limited shading, basic diffuse materials, hard-edged shadows where appropriate, low color depth appearance, restrained visual effects, and authentic late-1990s 3D game rendering.

Image quality: Low internal rendering resolution, visible pixelation, jagged polygon edges, aliasing, subtle dithering, limited draw distance, atmospheric distance fog when appropriate, and the characteristic imperfections of early real-time 3D graphics. Preserve the raw, imperfect appearance of vintage console footage rather than modernizing the image.

Art direction: Nostalgic, atmospheric, imperfect, surreal when appropriate, visually distinctive and unmistakably from the original PlayStation era. The final image should look like an authentic screenshot captured directly from a real 1990s PS1 game running on original hardware.

Strict restrictions: No modern photorealism, no high-poly models, no physically based rendering (PBR), no ray tracing, no modern cinematic CGI, no ultra-high-resolution textures, no Unreal Engine 5 aesthetic, no smooth contemporary game graphics, no excessive post-processing, no UI, no HUD, no subtitles, no text, and no borders.
```

Complemento obrigatório (a carta é só arte): `No card frame, no letters, no numbers, no icons, no logo, no watermark.`

## 5. Tipos de carta e o que ilustrar

| Tipo | O que a arte mostra | Campos da tabela (seção 6) |
|---|---|---|
| **Zona** | Paisagem/lugar em plano aberto. Tipos: Montanhosa, Florestal, Costeira, Lacustre, Pantanosa, Campestre, Desértica, Vulcânica, Fluvial, Subterrânea, Urbana, Rural, Habitada, Fortificada, Religiosa, Industrial. | Título (nome próprio único), Tipo de zona, Local (ex.: Bosque), Setas de conexão (1–4; Urbana = 4), Ações, Efeitos |
| **Evento** (aleatório) | Uma situação/encontro em andamento (armadilha, viajante, fenômeno, dilema). | Título, Flavor text, Requisitos (atributos, ex.: 2 Força + 1 Sorte), Coisa boa, Coisa ruim, Sem fuga (sim/não) |
| **Evento de combate** | A(s) criatura(s) inimiga(s) em pose ameaçadora, no ambiente. | Título, Flavor text, Coisa boa (recompensas), Coisa ruim (penalidade), Sem fuga + **por inimigo**: Nome, Criatura, Tipo(s), Categoria (Comum/Elite/Chefe), Elemento, Vida, Ataque, Defesa, Precisão, Esquiva, Celeridade, Perfuração, Reflexão, Habilidades, Comportamento (Agressivo/Defensivo/Suporte/Caçador) |
| **Atributo** | Símbolo/cena alegórica do atributo (ex.: Força = punho erguendo rocha). Sinérgico mistura os temas. | Nome, Tipo (Básico/Sinérgico/Aprimorado), Atributo(s) e valores, Efeito (só Aprimorado) |
| **Equipamento** | O objeto isolado, em destaque, fundo simples ou contextual. Categorias: Cabeça, Tronco, Inferior, Calçado, Capa, Arma, Escudo, Acessório. | Nome, Categoria, Tipos (etiquetas, ex.: Espada, Pesada), Raridade, Modificadores (o 1º é o principal), Requisito de Pico, Restrição de classe, Bloqueia escudo (armas), Habilidades, Efeitos, Refino, Encantamentos |
| **Item** | O objeto isolado. Categorias: Consumível, Material, Relíquia, Ferramenta, Tesouro, Documento, Booster, Objeto especial. | Nome, Categoria, Tipos (etiquetas, ex.: Poção), Raridade, Efeito / "Usar: …" |
| **Montaria** | O animal/veículo de montaria em pé, corpo inteiro. | Nome, Raridade, Slots extras (inventário/pasta), Efeitos |
| **Missão** | Cena que sugere o objetivo (quem pede, o que buscar). | Título, Tipo de missão, Objetivo, Recompensa, Inimigo/chefe (se houver) |
| **Dimensão** | Vista épica do mundo inteiro / tema da dimensão (e o chefe final ao fundo, se houver). | Nome, Tema, Efeitos da dimensão, Condição de conclusão (zona pelo título), Itens de conclusão, Prêmio máximo, Chefe final (opcional), Zona de chegada (opcional) |

Referências rápidas:

- **Raridades:** Comum, Incomum, Rara, Épica, Lendária (uma por carta).
- **Elementos:** Terra, Água, Fogo, Ar, Gélido, Elétrico, Orgânico, Tóxico, Arcano, Obscuro, Celestial, Dracônico, Cósmico, Sônico, Psíquico, Sanguíneo, Espiritual. Equipamentos **não** têm elemento (podem dar bônus de elemento).
- **Tipos de inimigo:** Fera, Humanoide, Morto-vivo, Espírito, Demônio, Celestial, Elemental, Constructo, Dracônico, Aberração, Planta.
- **Classes:** Guerreiro, Mago, Ladino, Clérigo, Patrulheiro, Druida, Monge, Bardo, Alquimista, Artífice, Bruxo, Feiticeiro.
- **Efeitos** seguem: gatilho (opcional) → custo (opcional) → ativação → duração. Ex.: "Ao entrar numa zona Montanhosa, descarte 1 carta de Força: ganhe +5 de Defesa até sair desta zona." Efeitos só citam categoria, etiqueta, tipo de zona, local ou nome exato de carta.
- **Habilidade:** Nome, Forma, Elemento, Custo (Vigor + extras), Poder, Efeitos, Recarga, Momento de uso.
- Números são **sugestões**: o autor balanceia depois no editor.

## 6. Formato obrigatório da resposta

1. A imagem (seção 3).
2. Uma tabela Markdown de duas colunas, em **pt-BR**, com os campos do tipo (seção 5), nesta ordem: primeiro `Tipo de carta`, depois os campos da linha correspondente. Campo vazio = `—`. Campo inventado = valor + `(sugerido)`.
3. Uma linha final `Prompt usado:` com o prompt de imagem em inglês (para regenerar).

Nada além disso.

### Exemplo

**Pedido:** "Equipamento: uma espada rúnica de fogo, rara."

| Campo | Valor |
|---|---|
| Tipo de carta | Equipamento |
| Nome | Espada Rúnica |
| Categoria | Arma |
| Tipos | Espada, Rúnica (sugerido) |
| Raridade | Rara |
| Modificadores | +12 Ataque, +5 Precisão (sugerido) |
| Requisito de Pico | Pico 30 (sugerido) |
| Restrição de classe | — |
| Bloqueia escudo | Não |
| Habilidades | Corte Flamejante — Direcionada, Fogo, 20 Vigor, Poder +40, recarga 1, em combate (sugerido) |
| Efeitos | — |
| Refino | Refinável, máx. +10; 1 minério de ferro + 1 gema bruta por tentativa (sugerido) |
| Encantamentos | 1 elemental a partir de +3 (sugerido) |

Prompt usado: `A low-poly PS1-style rune-engraved longsword with faint fire glow, resting on a stone altar, ... (bloco da seção 4)`
