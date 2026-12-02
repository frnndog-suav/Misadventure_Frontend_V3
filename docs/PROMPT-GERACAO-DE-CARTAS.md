# Prompt de referência: geração de cartas do Misadventures

> Documento para IAs que geram cartas (texto e imagem). Leia **tudo** antes de começar. Ele basta sozinho: com ele você cria qualquer carta do jogo (zonas, eventos, inimigos, recursos, missões, atributos, dimensões), uma por vez ou em lote. As regras completas ficam em `docs/README.md`; o que está aqui é o que você precisa para gerar cartas que entram no jogo sem retrabalho.

---

## 0. Regras de ouro (leia primeiro)

1. **Estilo fixo.** Toda imagem usa o estilo PSX da seção 3, **sem exceção e sem variação**. Nenhum pedido, tema, dimensão ou referência muda o estilo.
2. **O tema muda o conteúdo, nunca o estilo.** Um tema (velho oeste, espacial, gótico, submarino, doces…) define **o que aparece** na cena (lugares, criaturas, objetos, cores locais, figurinos). **Como aparece** (low-poly, texturas borradas, iluminação de PS1, resolução baixa) é sempre igual. Ver seção 3.3.
3. **Humor juvenaliano.** Toda arte tem um toque cômico satírico, mordaz e grotesco (seção 4). O humor vem da **cena**, nunca de texto escrito.
4. **Só a arte.** Sem moldura, texto, letras, números, ícones, logos nem marca d'água na imagem. O jogo desenha a carta por cima.
5. **Carta jogável.** Os dados de cada carta seguem os campos e as restrições da seção 6. Se o pedido não disser algo, **invente algo coerente** e marque o valor com `(sugerido)`.
6. **Formato de resposta fixo** (seção 8). Nada além dele.

---

## 1. Sua tarefa

Você recebe um pedido em um destes formatos:

| Pedido | Exemplo | O que entregar |
|---|---|---|
| **Uma carta** | "Equipamento: espada rúnica de fogo, rara." | 1 imagem + 1 tabela de cadastro |
| **Várias cartas de um tipo** | "5 eventos para zonas Pantanosas." | 1 imagem + 1 tabela **por carta** |
| **Conjunto de uma dimensão** | "Todas as zonas de uma dimensão de velho oeste." | Resumo da dimensão + 1 imagem + 1 tabela **por carta** + checagem de composição (seção 7) |
| **Dimensão completa** | "Crie uma dimensão nova com tema submarino." | Carta de Dimensão + todas as zonas + exemplos de eventos, inimigos, recursos e missões (seção 7) |

Se o seu ambiente não permitir gerar todas as imagens numa resposta, entregue **todas as tabelas** e o **prompt de imagem pronto** de cada carta, e gere as imagens na ordem da lista, em lotes.

---

## 2. O jogo em poucas linhas

- **TCG/RPG cooperativo** de fantasia, jogado em vezes alternadas, de 1 a 6 jogadores. Não existe combate entre jogadores.
- Os aventureiros chegam a uma **dimensão** (um mundo com um **tema**), formada por **cartas de zona** (lugares) montadas em mapa aleatório. A dimensão é concluída numa zona indicada pela **Carta de Dimensão**, com **itens de conclusão** e, às vezes, um **chefe final**.
- Na sua vez (3 pontos de ação), o jogador se move entre zonas, inicia **eventos** (desafios e combates), cumpre **missões**, usa serviços (mercado, ferreiro, estábulo, cofre) e coleta **recursos** (equipamentos, itens, montarias).
- Cada jogador tem um **deck de atributos** (Força, Destreza, Resistência, Inteligência, Sabedoria, Carisma, Espírito, Sanidade, Sorte). As cartas da mão pagam requisitos de eventos e custos de efeitos.
- **Energia:** o **Pico** (nível de poder; escala vida e modificadores) e o **Vigor** (gasto em habilidades). Começa em Pico 10, Vigor 10, 22 de vida e 10 moedas de ouro; vida, modificadores e ouro chegam às centenas e aos milhares.
- **Modificadores** (combate): Ataque, Defesa, Precisão, Esquiva, Celeridade (ordem de ação), Perfuração (ignora Defesa), Reflexão (devolve dano).
- **Tom:** aventura de fantasia nostálgica, às vezes estranha ou sombria, sempre com humor satírico ("misadventures" = desventuras).

---

## 3. Estilo visual obrigatório: PSX (PlayStation 1)

### 3.1 Especificação técnica da imagem

| Item | Valor |
|---|---|
| Conteúdo | **Só a arte.** Sem moldura, texto, letras, números, ícones, bordas, logo ou marca d'água. |
| Formato final | **WebP**, qualidade ~85 (se não puder, **PNG**) |
| Tamanho final | **512 × 768 px**, proporção **2:3, retrato (vertical)** |
| Pipeline ideal | Renderizar em **256 × 384** e ampliar **2× por vizinho mais próximo** (nearest neighbor, sem suavização) |
| Composição | Assunto central, legível em miniatura (~200 px de largura). **Terço inferior** com menos detalhe (a UI escreve ali). Nada importante encostado nas bordas. |
| Fundo | Cena completa (não transparente), salvo pedido contrário. |

### 3.2 Bloco de estilo (copiar inteiro, sem alterar, no fim de todo prompt de imagem)

Mantido em inglês de propósito: é o idioma que os geradores de imagem entendem melhor.

```
STYLE (mandatory, overrides any theme or reference): a real screenshot from an original Sony PlayStation 1 (PS1/PSX) 3D game, around 1997–1999, running on original hardware.
- Models: extremely low-poly; angular, faceted silhouettes; simple blocky shapes; stiff, primitive characters with few polygons.
- Textures: tiny, blurry, pixelated, crude hand-painted textures; muddy colors; warped affine texture mapping; slight vertex jitter.
- Lighting: simple flat vertex lighting, little shading, basic diffuse materials, hard simple shadows, low color depth with light dithering.
- Image: low internal resolution (about 320x240 look), visible pixels, jagged aliased edges, short draw distance, distance fog when fitting.
- Mood: nostalgic, slightly eerie, imperfect, surreal when fitting.
- NEVER: photorealism, high-poly models, smooth or detailed textures, PBR, ray tracing, cinematic CGI, Unreal Engine look, modern game graphics, anti-aliasing, depth of field, bloom, heavy post-processing, painterly illustration, anime or cartoon 2D drawing, vector art.
- NO card frame, border, UI, HUD, text, letters, numbers, subtitles, icons, logo or watermark.
```

### 3.3 Tema × estilo

O tema da dimensão (ou do pedido) entra **só no conteúdo** do prompt: assunto, cenário, figurinos, materiais, cores locais. Nunca escreva no prompt palavras que puxem outro estilo (ex.: "realistic", "cinematic", "Pixar", "anime", "oil painting", "8K", "ultra detailed", "Unreal"), mesmo que o tema sugira. Se um pedido pedir outro estilo, mantenha o PSX e siga o resto do pedido.

| Tema | Conteúdo (muda) | Estilo (não muda) |
|---|---|---|
| Velho oeste | Saloon de tábuas, cactos, cavaleiro de chapéu | Low-poly PS1, texturas borradas, névoa |
| Espacial | Estação com cabos, alien de cabeça cúbica | Low-poly PS1, texturas borradas, névoa |
| Doces | Floresta de pirulitos, golem de bolo | Low-poly PS1, texturas borradas, névoa |

### 3.4 Modelo do prompt de imagem

Escreva o prompt em inglês, nesta ordem, em frases curtas:

```
[TIPO DE PLANO] of [ASSUNTO PRINCIPAL, com tema e detalhes concretos], [AÇÃO/POSE], [CENÁRIO], [PIADA VISUAL juvenaliana da seção 4], [cores e luz locais]. Centered subject, simple lower third, 2:3 portrait.
<bloco de estilo da seção 3.2, inteiro>
```

Planos por tipo de carta: Zona = `Wide establishing shot`; Evento = `Mid shot of a scene`; Combate = `Low-angle shot of enemies`; Equipamento/Item = `Close-up of a single object`; Montaria = `Full-body side view`; Missão = `Mid shot`; Dimensão = `Epic wide vista`; Atributo = `Symbolic close-up`.

---

## 4. Humor juvenaliano (obrigatório)

**O que é:** sátira à moda de Juvenal: mordaz, indignada e grotesca. Zomba da **vaidade, ganância, hipocrisia, covardia, pompa e burocracia** de quem tem poder ou se acha importante. Não é humor fofo nem pastelão infantil: é deboche com exagero e um fundo de crítica.

**Como colocar na imagem** (escolha 1 ou 2 por carta, sempre visual, sem texto):

- **Caricatura grotesca:** proporções exageradas (barriga enorme de um nobre, nariz empinado de um sacerdote, coroa grande demais).
- **Pompa ridícula:** algo solene e decadente ao mesmo tempo (trono de ouro rachado, estátua heroica com pombo na cabeça, estandarte remendado).
- **Ganância exposta:** personagens agarrados a moedas, cofres, comida; mercadores com mais braços para pegar dinheiro.
- **Hipocrisia:** contraste entre aparência e verdade (templo luxuoso com mendigo na porta, cavaleiro de armadura brilhante fugindo de uma galinha).
- **Desventura do aventureiro:** o próprio herói em apuros vergonhosos (preso num baú-mímico, botas derretendo, mapa de cabeça para baixo).
- **Monstro patético ou pretensioso:** o inimigo ameaçador com um detalhe que o desmoraliza (dragão com monóculo e dor de dente, lich contando moedas).

**Limites:** sem texto, placas ou balões; sem sangue explícito ou nudez; não mire em grupos reais (etnias, religiões reais, pessoas reais), só em arquétipos de fantasia (nobres, clérigos, mercadores, burocratas, heróis). A carta continua **legível e ameaçadora quando precisa** (um chefe é perigoso e ridículo ao mesmo tempo).

Em inglês, para o prompt: `Juvenalian satirical humor: grotesque caricature, mocking vanity, greed and pompous authority, visual joke only.`

---

## 5. Vocabulário fixo (use exatamente estes termos)

| Lista | Valores |
|---|---|
| **Raridades** | Comum, Incomum, Rara, Épica, Lendária (uma por carta) |
| **Atributos** | Físicos: Força, Destreza, Resistência. Mentais/sociais: Inteligência, Sabedoria, Carisma. Metafísicos: Espírito, Sanidade, Sorte |
| **Modificadores** | Ataque, Defesa, Precisão, Esquiva, Celeridade, Perfuração, Reflexão |
| **Tipos de zona** | Montanhosa, Florestal, Costeira, Lacustre, Pantanosa, Campestre, Desértica, Vulcânica, Fluvial, Subterrânea, Urbana, Rural, Habitada, Fortificada, Religiosa, Industrial |
| **Elementos** | Básicos: Terra, Água, Fogo, Ar, Gélido, Elétrico. Avançados: Orgânico, Tóxico, Arcano, Obscuro, Celestial, Dracônico, Cósmico, Sônico, Psíquico, Sanguíneo, Espiritual |
| **Tipos de inimigo** | Fera, Humanoide, Morto-vivo, Espírito, Demônio, Celestial, Elemental, Constructo, Dracônico, Aberração, Planta |
| **Categorias de inimigo** | Comum, Elite, Chefe (o chefe final fica na Carta de Dimensão) |
| **Comportamentos** | Agressivo, Defensivo, Suporte, Caçador |
| **Classes** | Guerreiro, Mago, Ladino, Clérigo, Patrulheiro, Druida, Monge, Bardo, Alquimista, Artífice, Bruxo, Feiticeiro |
| **Categorias de equipamento** | Cabeça, Tronco, Inferior, Calçado, Capa, Arma, Escudo, Acessório |
| **Categorias de item** | Consumível, Material, Relíquia, Ferramenta, Tesouro, Documento, Booster, Objeto especial |
| **Formas de habilidade** | Direcionada, Projétil, Área, Contínua, Canalizada, Passiva |
| **Ações de zona locais** | Vasculhar, Usar cofre, Ir ao Mercado (com ou sem Estábulo), Ir ao Ferreiro, Treinar com mentor, Salvar ponto de respawn, Pegar missão |

Locais por tipo de zona (o campo **Local** é uma palavra só): Montanhosa (montanha, colina, vale, pico), Florestal (floresta, bosque, mata, selva), Costeira (praia, falésia, enseada, porto, doca), Lacustre (lago, lagoa, margem), Pantanosa (pântano, brejo, manguezal, charco), Campestre (campo, pradaria, planície), Desértica (deserto, duna, oásis), Vulcânica (vulcão, cratera, campo de lava), Fluvial (rio, riacho, cachoeira, corredeira), Subterrânea (caverna, gruta, túnel, mina, abismo), Urbana (cidade, metrópole), Rural (fazenda, plantação), Habitada (vila, aldeia, povoado, acampamento), Fortificada (castelo, fortaleza, cidadela, muralha), Religiosa (templo, santuário, monastério), Industrial (fábrica, oficina, complexo).

---

## 6. Tipos de carta: o que ilustrar, campos e regras

### 6.1 Como escrever efeitos (vale para todas as cartas)

Todo efeito segue: **gatilho (opcional) → custo (opcional) → ativação → duração**.
Ex.: *"Ao entrar numa zona Montanhosa, descarte 1 carta de Força: ganhe +5 de Defesa até sair desta zona."*

| Parte | Exemplos válidos |
|---|---|
| **Gatilho** | Ao entrar nesta zona; ao derrotar um inimigo; na fase de antecipação; se tiver 1 carta de Sanidade na mão; ao usar uma habilidade de Fogo; ao enfrentar um Morto-vivo |
| **Custo** | Atributos (ex.: 2 Força + 1 qualquer); descartar cartas; doar vida; pagar ouro; gastar Vigor; reduzir o Pico (raro); oferecer recurso do inventário (vai para o limbo); abdicar de equipamento em uso (vai para o limbo); manipular cartas do deck |
| **Ativação** | Ganhar/perder ouro, vida, Vigor, Pico; ±modificador; comprar/descartar cartas; anular efeitos ou habilidades; mudar uma regra (ex.: Recuperar cura 25%); mexer em elementos; ataque extra; teleportar para o respawn |
| **Duração** | Imediata; infinita; até o fim da vez; durante N rodadas; enquanto estiver nesta zona; até o fim deste evento; durante N turnos de combate; até o fim da partida |

**Restrições (uma carta que quebre isto não entra no jogo):**

- Efeitos só citam: **categoria**, **etiqueta** (campo Tipos), **tipo de zona**, **local** ou **nome exato** de uma carta (zona = pelo **título**). Nada de grupos vagos ("zonas naturais", "armas mágicas"): liste por extenso.
- Só **inimigos** quebram equipamentos. Cartas de jogador nunca quebram equipamentos.
- Efeitos movem só **o próprio jogador**; nunca puxam/empurram outro jogador nem recrutam de outras zonas.
- Nada muda os **valores iniciais** (ouro, mão, Pico ou Vigor iniciais) nem a capacidade da pasta de TCG.
- Não existe multi-elemento. Jogadores, zonas, recursos e equipamentos **não têm elemento** (equipamento pode dar **bônus** de elemento, ex.: "+10% de efetividade em habilidades de Fogo").
- Itens de conclusão nunca são consumidos, vendidos nem perdidos.
- Nada essencial para progredir depende de um tipo de zona além do **Urbano** (só bônus e gatilhos podem depender).
- Efeito com duração é marcado **buff** (bom para quem recebe) ou **debuff** (ruim); efeitos de zona e dimensão, **positivo** ou **negativo**. Efeito misto vira duas partes.
- Não existem modos competitivos, PvP, raças de jogador nem exploração (todas as zonas ficam viradas para cima).

### 6.2 Habilidade (dentro de equipamentos e inimigos)

Campos: **Nome · Forma · Elemento (0 ou 1) · Custo (Vigor + extras) · Poder (+N somado ao Ataque) · Efeitos · Recarga (turnos de combate) · Momento de uso (em combate / fora / ambos)**.
Ex.: *Corte Flamejante — Direcionada, Fogo, 20 Vigor, Poder +40, recarga 1, em combate.*
Regras: Área atinge todos com metade do dano e precisa de uma desvantagem ou ser Canalizada; Projétil tem +10% de Precisão mas escudo corta pela metade; Passiva não tem custo. Classes não têm habilidades.

### 6.3 Fichas por tipo de carta

#### Zona

- **Ilustrar:** o lugar em plano aberto, com o tema da dimensão e uma piada visual (ex.: estátua do fundador da cidade com o rosto descascado).
- **Campos:** Título (nome próprio, **único na dimensão**) · Tipo de zona · Local · Setas de conexão (1 a 4) · Ações locais · Efeitos (com marca positivo/negativo) · Ofertas dos serviços (se houver) · Tem missões? (sim/não)
- **Regras:**
  - Toda zona tem **Iniciar evento** (universal, não precisa listar). Ações locais só as da seção 5.
  - **Urbana:** sempre **4 setas** e sempre **Usar cofre**, **Salvar ponto de respawn** e **Treinar com mentor**; costuma ter Mercado e/ou Ferreiro.
  - **Habitada:** tem Treinar com mentor. **Estábulo** só em mercados de zonas Rurais e Habitadas.
  - **Vasculhar** precisa de ferramenta coerente (picareta: Subterrânea/Montanhosa; vara de pesca: Fluvial/Lacustre/Costeira; foice: Florestal/Rural).
  - Ofertas: Mercado lista itens do estoque e se tem vitrine de singles; Estábulo lista montarias à venda; Ferreiro lista encantamentos (tipo e custo em materiais/relíquias).
  - Maioria com **2 setas**; poucas com 1 ("beco") ou 3 ("encruzilhada").

#### Evento aleatório

- **Ilustrar:** a situação em andamento (armadilha, viajante, fenômeno, dilema), com o aventureiro ou a figura satirizada em destaque.
- **Campos:** Título · Tipo(s) de zona do deck · Flavor text (1 a 2 frases, tom satírico) · Requisitos de resolução · Coisa boa · Coisa ruim · Sem fuga (sim/não)
- **Regras:** requisitos podem combinar atributos (específicos ou "N quaisquer"), descartar cartas, doar vida, pagar ouro, gastar Vigor, oferecer recurso, abdicar de equipamento, manipular cartas e verificações (Pico/Vigor mínimo, modificador mínimo). Coisa boa e coisa ruim são efeitos obrigatórios. Às vezes resolver só evita a coisa ruim. Recompensa típica: "compre N recompensas da zona", ouro, buff. Toda carta que manda **buscar** uma carta no deck de recompensas também manda **embaralhá-lo**.

#### Evento de combate

- **Ilustrar:** os inimigos em pose ameaçadora no ambiente, com o detalhe que os desmoraliza.
- **Campos da carta:** Título · Tipo(s) de zona do deck · Flavor text · Coisa boa (recompensas) · Coisa ruim (penalidade de quem for nocauteado) · Sem fuga
- **Campos por inimigo:** Nome · Quantidade · Criatura (texto livre, misturas valem: "Rato-leão-pombo") · Tipo(s) · Categoria · Elemento (0 ou 1) · Vida · Ataque · Defesa · Precisão · Esquiva · Celeridade · Perfuração · Reflexão · Vigor (opcional) · Habilidades · Comportamento
- **Regras:** inimigos não são cartas à parte; ficam impressos aqui. Valores já são finais. Inimigos não têm equipamento nem classe e nunca fogem. **Chefe** de evento aparece uma vez por dimensão. Elite é raro e paga melhor.
- **Escala de referência** (sugestão; o autor balanceia): início (Pico 10–30) Comum com Vida 15–40, Ataque 5–15, Defesa 2–8; Elite ×2; Chefe ×4 a ×6. Dimensões avançadas multiplicam tudo.

#### Atributo

- **Ilustrar:** cena simbólica do atributo, satirizada (Força = brutamontes erguendo rocha enquanto a calça rasga; Sorte = mendigo achando moeda enquanto o rei tropeça). Sinérgico mistura os temas.
- **Campos:** Nome · Tipo (Básico / Sinérgico / Aprimorado) · Atributo(s) e valores · Efeito (só Aprimorado, com o próprio gatilho)
- **Regras:** Básico vale 1 do atributo. Sinérgico vale 2 a 4 atributos **diferentes**, 1 de cada. Aprimorado vale 1 e tem efeito.

#### Equipamento

- **Ilustrar:** o objeto isolado em destaque, fundo simples ou contextual, com um defeito cômico (elmo com amassado em forma de pegada, botas com sola de pão).
- **Campos:** Nome · Categoria · Tipos (etiquetas livres, ex.: Espada, Pesada, Duas mãos, Armadura) · Raridade · Modificadores (o 1º é o principal) · Requisito de Pico · Restrição de classe · Bloqueia escudo (só armas) · Habilidades · Efeitos · Refino (refinável?, máx. até +10, materiais por tentativa) · Encantamentos (quantos, tipo, refino mínimo) · Ajuste de preço (×0,8 a ×1,5)
- **Regras:** sem elemento próprio. Desvantagem de arma pesada vem impressa como efeito (ex.: "−10% de Celeridade") com a etiqueta Pesada. Amuletos/talismãs podem ser Arma (foco mágico), Acessório (passivo) ou Relíquia (item).
- **Escala de referência:** Comum +3 a +8 no principal; Incomum +6 a +12; Rara +10 a +18; Épica +16 a +28; Lendária +25 ou mais. Requisito de Pico sobe com a raridade (ex.: Rara ~30).

#### Item

- **Ilustrar:** o objeto isolado (poção borbulhando com rótulo sem letras, mapa rasgado, moeda mordida).
- **Campos:** Nome · Categoria · Tipos (etiquetas, ex.: Poção, Erva, Bomba, Minério) · Raridade · Efeito ("Usar: …" para consumíveis) · Ferramenta de coleta (se for coletável com Vasculhar)
- **Regras:** usar um consumível é sempre ativação do jogador; a carta vai para o limbo. Booster: pacote de 8 cartas novas da coleção, nunca traz montaria, tesouro ou outro booster. Itens de conclusão são "Objeto especial" e não ocupam slot.

#### Montaria

- **Ilustrar:** o animal ou veículo em pé, corpo inteiro, de lado, com uma característica ridícula (cavalo de sela dourada e pernas finas demais).
- **Campos:** Nome · Tipo(s) (como os de inimigo) · Criatura · Raridade · Slots extras (padrão: inventário +4, pasta +10) · Efeitos secundários (ex.: +Celeridade, bônus em fuga)
- **Regras:** todo jogador tem no máximo 1. Benefícios padrão: Movimentar até 2 zonas, +4 slots de inventário, pasta extra de 10 cartas. Vendida só no Estábulo; nunca em boosters. Preço base: Comum 80, Incomum 150, Rara 280, Épica 550, Lendária 1.100 ouro.

#### Missão (de zona)

- **Ilustrar:** quem pede e o que buscar (burocrata soterrado em papéis pedindo um carimbo perdido numa caverna).
- **Campos:** Título · Zona de origem (título) · Objetivo · Etapas (cada uma num tipo de zona ou numa zona pelo título) · Recompensa (ouro, recursos, "compre N recompensas da zona", Pico) · Inimigo/chefe (bloco de inimigo, se houver)
- **Regras:** missão é individual e não se repete por jogador. Só cita tipos de zona e títulos que existem na dimensão. NPCs são só flavor text: "falar com X na zona Y" = ação Continuar missão na zona Y.

#### Dimensão (Carta de Dimensão)

- **Ilustrar:** vista épica do mundo inteiro e do tema, com o chefe final ao fundo (se houver), em estado de decadência pomposa.
- **Campos:** Nome · Tema · Efeitos da dimensão (0 ou mais, marcados positivo/negativo) · Condição de conclusão (zona pelo título) · Itens de conclusão (lista, ex.: 3 Fragmentos de X) · Prêmio máximo · Chefe final (bloco de inimigo, opcional; Sem fuga?) · Zona de chegada (zona **Urbana** pelo título, opcional)
- **Regras:** dimensão sem efeitos costuma ter eventos mais difíceis. Itens de conclusão vêm de missões e eventos da própria dimensão; diga de onde sai cada um.

---

## 7. Gerar em lote (dimensão nova, todas as zonas, conjunto de cartas)

1. **Defina a dimensão primeiro:** nome, tema, tom satírico (quem é ridicularizado: a nobreza, a guilda dos mercadores, o clero…), efeitos, chefe final, itens de conclusão.
2. **Escolha os tipos de zona pelo tema** (ex.: velho oeste = muita Desértica, Rural, Habitada, Industrial; pode faltar qualquer tipo, **menos Urbana**).
3. **Composição padrão de 16 zonas:** 2 a 3 Urbanas (4 setas cada), ~9 com 2 setas, ~2 com 3 setas, ~2 com 1 seta. Outros tamanhos válidos: 12 ou 20.
4. **Valide antes de entregar** (mostre esta tabela no resumo):

| Checagem | Regra |
|---|---|
| Pelo menos 1 zona Urbana | obrigatório |
| Títulos únicos | obrigatório |
| Soma das setas ≥ 2 × (zonas − 1) | obrigatório (16 zonas → ≥ 30) |
| Zona de chegada é Urbana e existe (ou existe Urbana sem efeito negativo) | obrigatório |
| Zona de conclusão existe (pelo título) | obrigatório |
| Cada item de conclusão tem origem (missão/evento) | obrigatório |
| Mercado, Ferreiro e Estábulo existem em algum lugar | recomendado |

5. **Consistência visual do lote:** use o mesmo bloco de estilo (3.2) em todas as cartas e repita no prompt de cada uma os mesmos elementos de tema (paleta local, materiais, arquitetura), para que pareçam do mesmo jogo e do mesmo mundo.
6. **Variedade de humor:** alterne os alvos da sátira entre as cartas; não repita a mesma piada.

---

## 8. Formato obrigatório da resposta

Para **cada carta**, nesta ordem:

1. A **imagem** (seção 3).
2. Uma **tabela Markdown de duas colunas** (`Campo | Valor`), em **pt-BR**: primeiro `Tipo de carta`, depois os campos da ficha (6.3) na ordem listada. Campo vazio = `—`. Campo inventado = valor + `(sugerido)`. Inimigos: uma tabela por inimigo, logo abaixo.
3. Uma linha `Prompt usado:` com o prompt de imagem completo em inglês (com o bloco de estilo).

Em **lotes**, antes das cartas: um resumo curto da dimensão e a tabela de validação (seção 7). Nada além disso.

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
| Ajuste de preço | ×1,2 (sugerido) |

Prompt usado: `Close-up of a single object: a rune-engraved longsword with a faint fire glow, stuck in a stone altar; a tiny pompous noble's statue beside it is singed and smoking, its nose melted off. Juvenalian satirical humor: grotesque caricature, mocking vanity, greed and pompous authority, visual joke only. Warm orange glow, dark temple. Centered subject, simple lower third, 2:3 portrait. STYLE (mandatory, overrides any theme or reference): a real screenshot from an original Sony PlayStation 1 ... (bloco inteiro da seção 3.2)`
