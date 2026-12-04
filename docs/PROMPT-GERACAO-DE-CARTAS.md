# Prompt de referência: geração de cartas do Misadventures

> Use este documento como instrução para criar fichas e arte de cartas do Misadventures. Leia as regras gerais, a ficha de cada tipo solicitado e o formato de saída. Para regras além das descritas aqui, consulte [o manual](README.md). Para JSON importável, use também o contrato indicado na seção 7.1.

---

## 0. Regras de ouro (leia primeiro)

1. **Estilo fixo.** Toda imagem usa o estilo PSX da seção 3, **sem exceção e sem variação**. Nenhum pedido, tema, dimensão ou referência muda o estilo.
2. **O tema muda o conteúdo, nunca o estilo.** Um tema (velho oeste, espacial, gótico, submarino, doces…) define **o que aparece** na cena (lugares, criaturas, objetos, cores locais, figurinos). **Como aparece** (low-poly, texturas borradas, iluminação de PS1, resolução baixa) é sempre igual. Ver seção 3.3.
3. **Só a arte.** Sem moldura, texto, letras, números, ícones, logos nem marca d'água na imagem. O jogo desenha a carta por cima.
4. **Carta jogável.** Siga a ficha do tipo e as restrições da seção 5. Preencha decisões de criação em aberto com valores coerentes e marque-os com `(sugerido)` na ficha. Use `—` para campos opcionais sem valor. Se a carta depender de conteúdo existente, use os dados fornecidos pelo usuário ou peça a referência indispensável.
5. **Formato de resposta fixo** (seção 7). Nada além dele.

---

## 1. Sua tarefa

Você recebe um pedido em um destes formatos:

| Pedido | Exemplo | O que entregar |
|---|---|---|
| **Uma carta** | "Equipamento: espada rúnica de fogo, rara." | 1 imagem + 1 tabela de cadastro |
| **Lote de um ou mais tipos** | "3 eventos Pantanosos e 2 equipamentos." | 5 fichas completas no formato da seção 7 |
| **Todas as zonas** | "Todas as zonas de uma dimensão de velho oeste." | Uma ficha por zona + checagem do mapa (seção 6) |
| **Dimensão completa** | "Crie uma dimensão submarina jogável." | Carta de Dimensão, mapa e cartas necessárias para jogar e concluir a dimensão (seção 6) |

Separe quantidade, tipos de carta, tema, faixa de Pico e referências existentes. Respeite as quantidades por tipo e mantenha a ordem pedida. Trate “inimigo” como pedido de evento de combate, salvo se o usuário indicar que é um inimigo de missão ou chefe final. Para limites de imagem ou de resposta, siga a seção 7.

---

## 2. O jogo em poucas linhas

- **TCG/RPG cooperativo** de fantasia, jogado em vezes alternadas, de 1 a 6 jogadores. Não existe combate entre jogadores.
- Os aventureiros chegam a uma **dimensão** (um mundo com um **tema**), formada por **cartas de zona** (lugares) montadas em mapa aleatório. A dimensão é concluída numa zona indicada pela **Carta de Dimensão**, com **itens de conclusão** e, às vezes, um **chefe final**.
- Na sua vez (3 pontos de ação), o jogador se move entre zonas, inicia **eventos** (desafios e combates), cumpre **missões**, usa serviços (mercado, ferreiro, estábulo, cofre) e coleta **recursos** (equipamentos, itens, montarias).
- Cada jogador tem um **deck de atributos** (Força, Destreza, Resistência, Inteligência, Sabedoria, Carisma, Espírito, Sanidade, Sorte). As cartas da mão pagam requisitos de eventos e custos de efeitos.
- **Início de campanha:** Pico 10, Vigor 10, 22 de vida, 10 moedas de ouro e 7 cartas de atributo na mão. O jogador escolhe uma classe e começa a primeira dimensão sem equipamentos, recursos ou montaria.
- **Modificadores** (combate): Ataque, Defesa, Precisão, Esquiva, Celeridade (ordem de ação), Perfuração (ignora Defesa), Reflexão (devolve dano).
- **Tom:** aventura de fantasia nostálgica, às vezes estranha ou sombria.

### Como as cartas entram no jogo

- **Mapa e decks.** Zonas do mesmo tipo compartilham os decks de eventos e recompensas na dimensão. Um evento pode estar associado a vários tipos de zona. O deck de recompensas contém atributos, equipamentos e itens, inclusive boosters. Missões de zona pertencem a uma zona específica, identificada pelo título.
- **Desafios e combate.** O jogador usa cartas da mão e outros recursos para resolver eventos aleatórios. Um evento de combate é resolvido com vitória. Os inimigos ficam na própria carta de evento, de missão ou de dimensão. As habilidades ofensivas somam seu Poder ao Ataque e são ações adicionais ao ataque padrão.
- **Tempo.** Fora do combate, uma **vez** é a oportunidade de um jogador agir e uma **rodada** passa quando todos jogam sua vez. Em combate, um **turno de combate** pertence a um participante e um **ciclo de combate** passa quando todos os participantes agem. Use essas unidades nas durações e use turnos do usuário ou vezes do usuário para recarga, conforme o contexto.
- **Progressão.** O Pico afeta a escala de vida e modificadores e pode liberar o uso de equipamentos. Vigor é um recurso gasto em habilidades. Use a faixa de Pico pretendida para dimensionar recompensa, penalidade e custo, especialmente em conteúdo inicial.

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
[TIPO DE PLANO] of [ASSUNTO PRINCIPAL, com tema e detalhes concretos], [AÇÃO/POSE], [CENÁRIO], [cores e luz locais]. Centered subject, simple lower third, 2:3 portrait.
<bloco de estilo da seção 3.2, inteiro>
```

Planos por tipo de carta: Zona = `Breathtaking wide establishing shot of an empty landscape, no people, no characters` (e incluir no prompt o primeiro plano, o marco, a luz, o céu e o clima da ficha de Zona, 5.3); Evento = `Mid shot of a scene`; Combate = `Low-angle shot of enemies`; Equipamento/Item = `Close-up of a single object`; Montaria = `Full-body side view`; Missão = `Mid shot`; Dimensão = `Epic wide vista`; Atributo = `Symbolic close-up`.

---

## 4. Vocabulário fixo (use exatamente estes termos)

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

## 5. Tipos de carta: o que ilustrar, campos e regras

### 5.1 Como escrever efeitos (vale para todas as cartas)

Todo efeito segue: **gatilho (opcional) → custo (opcional) → ativação → duração**.
Ex.: *"Ao entrar numa zona Montanhosa, descarte 1 carta de Força: ganhe +5 de Defesa até sair desta zona."*

| Parte | Exemplos válidos |
|---|---|
| **Gatilho** | Ao entrar nesta zona; ao derrotar um inimigo; na fase de antecipação; se tiver 1 carta de Sanidade na mão; ao usar uma habilidade de Fogo; ao enfrentar um Morto-vivo |
| **Custo** | Atributos (ex.: 2 Força + 1 qualquer); descartar cartas; doar vida; pagar ouro; gastar Vigor; reduzir o Pico (raro); oferecer recurso do inventário (vai para o limbo); abdicar de equipamento em uso (vai para o limbo); manipular cartas do deck |
| **Ativação** | Ganhar/perder ouro, vida, Vigor, Pico; ±modificador; comprar/descartar cartas; anular efeitos ou habilidades; mudar uma regra (ex.: Recuperar cura 25%); mexer em elementos; ataque extra; teleportar para o respawn |
| **Duração** | Imediata; infinita; até o fim da vez; durante N rodadas; enquanto estiver nesta zona; até o fim deste evento; durante N turnos de combate; até o fim da partida |

Na ativação, diga **quem** recebe o efeito, **quanto** ganha ou perde e, para cartas, **de onde saem e para onde vão**. Use `Imediata` para uma ação pontual. Um efeito de jogador com gatilho e custo permite decidir se paga quando o gatilho ocorre. Com gatilho e sem custo, dispara automaticamente. Sem gatilho, o custo indica ativação pelo jogador. Sem gatilho nem custo, é passivo e exige uma fonte que permaneça ativa. Efeitos de zona, dimensão, evento e inimigo são obrigatórios. Se impõem um custo para uma ação, pagar é condição para realizá-la. Consumíveis são usados por escolha do jogador.

**Restrições (uma carta que quebre isto não entra no jogo):**

- Efeitos só citam: **categoria**, **etiqueta** (campo Tipos), **tipo de zona**, **local** ou **nome exato** de uma carta (zona = pelo **título**). Nada de grupos vagos ("zonas naturais", "armas mágicas"): liste por extenso.
- Só **inimigos** quebram equipamentos. Cartas de jogador nunca quebram equipamentos.
- Efeitos movem só **o próprio jogador**; nunca puxam/empurram outro jogador nem recrutam de outras zonas.
- Preserve os **valores iniciais** (ouro, mão, Pico e Vigor iniciais), a capacidade do inventário e a da pasta de TCG. Os espaços extras da montaria são separados.
- Não existe multi-elemento. Jogadores, zonas, recursos e equipamentos **não têm elemento** (equipamento pode dar **bônus** de elemento, ex.: "+10% de efetividade em habilidades de Fogo").
- Itens de conclusão nunca são consumidos, vendidos nem perdidos.
- Nada essencial para progredir depende de um tipo de zona além do **Urbano** (só bônus e gatilhos podem depender).
- Efeito com duração é marcado **buff** (bom para quem recebe) ou **debuff** (ruim); efeitos de zona e dimensão, **positivo** ou **negativo**. Efeito misto vira duas partes.
- Não existem modos competitivos, PvP, raças de jogador nem exploração (todas as zonas ficam viradas para cima).

### 5.2 Habilidade (dentro de equipamentos e inimigos)

Campos: **Nome · Forma · Elemento (0 ou 1) · Custo (Vigor + extras) · Poder (+N somado ao Ataque quando causa dano) · Efeitos · Recarga (turnos de combate em combate, vezes fora de combate) · Momento de uso (em combate / fora / ambos) · Restrição de classe (opcional)**.
Ex.: *Corte Flamejante — Direcionada, Fogo, 20 Vigor, Poder +40, recarga 1, em combate.*
Regras: Direcionada escolhe um alvo e rola acerto normalmente. Projétil escolhe um alvo com +10% de Precisão e escudo funcional reduz seu dano pela metade. Área atinge todos os oponentes sem rolar acerto e causa metade do dano por alvo. Em geral, compense Área com uma desvantagem ou canalização. Contínua paga uma vez e dura N turnos de combate, com uma ativa por equipamento. Canalizada especifica quantas cargas leva para disparar. Passiva vale enquanto a fonte estiver ativa e dispensa custo de ativação. Classes têm efeitos. Habilidades ficam em equipamentos ou inimigos.

### 5.3 Fichas por tipo de carta

#### Zona

- **Ilustrar:** **só a paisagem** do lugar, em plano aberto, com o tema da dimensão. **Sem jogadores, aventureiros, personagens ou inimigos** em destaque. No máximo silhuetas minúsculas e distantes de moradores ou animais, quando o lugar pedir (ex.: fumaça de chaminés numa vila), nunca como assunto.
- **Capricho visual:** a zona é a carta mais bonita do jogo; trate cada uma como um cartão-postal da dimensão, **dentro do estilo PSX** (o capricho está na composição e na atmosfera, nunca em mais polígonos ou resolução):
  - **Composição em camadas:** primeiro plano com um elemento que enquadra (rocha, galho, cerca, pilar), plano médio com o marco do local, fundo com horizonte e névoa.
  - **Marco memorável:** um elemento único que identifique a zona à primeira vista (árvore gigante torta, farol solitário, ponte de pedra arqueada, torre em ruínas).
  - **Luz e hora do dia** escolhidas a dedo: pôr do sol alaranjado, aurora fria, lua cheia, céu tempestuoso, raios de luz entre nuvens, brilho de lava.
  - **Céu expressivo:** gradiente de cores, nuvens baixas, estrelas, auroras, sol ou lua visíveis.
  - **Clima e partículas:** neblina, chuva, neve, vaga-lumes, cinzas, folhas ao vento, quando combinar com o lugar.
  - **Paleta harmoniosa** de 3 a 4 cores dominantes, coerente com o tema e com as outras zonas da dimensão.
  - **Sensação de escala e profundidade:** caminho ou rio que leva o olhar ao fundo, horizonte amplo.
- **Campos:** Título (nome próprio, **único na dimensão**) · Tipo de zona · Local · Setas de conexão (liste 1 a 4 direções distintas: Norte, Leste, Sul, Oeste) · Ações locais · Efeitos (com marca positivo/negativo) · Ofertas dos serviços (se houver) · Tem missões? (sim/não)
- **Regras:**
  - Toda zona tem **Iniciar evento** (universal, não precisa listar). Ações locais só as da seção 4.
  - **Urbana:** sempre **4 setas** e sempre **Usar cofre**, **Salvar ponto de respawn** e **Treinar com mentor**; costuma ter Mercado e/ou Ferreiro.
  - **Habitada:** tem Treinar com mentor. Todo Mercado de zona Rural ou Habitada inclui **Estábulo**, exclusivo desses dois tipos.
  - **Vasculhar** precisa de ferramenta coerente (picareta: Subterrânea/Montanhosa; vara de pesca: Fluvial/Lacustre/Costeira; foice: Florestal/Rural).
  - Ofertas: Mercado lista consumíveis, materiais básicos e ferramentas do estoque e indica se tem vitrine de singles. Estábulo lista montarias à venda. Ferreiro lista encantamentos (tipo e custo em materiais/relíquias).
  - Maioria com **2 setas**; poucas com 1 ("beco") ou 3 ("encruzilhada").

Para eventos aleatórios e de combate, gere apenas a ilustração. A imagem deve vir sem texto de qualquer tipo, inclusive no cenário: sem título, descrição, legenda, letras ou números. Entregue a descrição e os demais campos da carta separadamente. O jogo adiciona esses textos à carta via código.

#### Evento aleatório

- **Ilustrar:** a situação em andamento (armadilha, viajante, fenômeno, dilema), com o aventureiro ou a figura central em destaque.
- **Campos:** Título · Tipo(s) de zona do deck · Flavor text (1 a 2 frases) · Requisitos de resolução · Coisa boa · Coisa ruim · Sem fuga (sim/não)
- **Regras:** requisitos podem combinar atributos (específicos ou "N quaisquer"), descartar cartas, doar vida, pagar ouro, gastar Vigor, oferecer recurso, abdicar de equipamento, manipular cartas e verificações (Pico/Vigor mínimo, modificador mínimo). Coisa boa e coisa ruim são efeitos obrigatórios. Às vezes resolver só evita a coisa ruim. Recompensa típica: "compre N recompensas da zona", ouro, buff. Toda carta que manda **buscar** uma carta no deck de recompensas também manda **embaralhá-lo**.
- **Resolução:** cumprir todos os requisitos aplica a coisa boa. Recusar ou desistir aplica a coisa ruim. Separe custos pagos de verificações de valor mínimo. Registre `Evita a coisa ruim` quando o êxito não der outra recompensa.

#### Evento de combate

- **Ilustrar:** os inimigos em pose ameaçadora no ambiente.
- **Campos da carta:** Título · Tipo(s) de zona do deck · Flavor text · Coisa boa (recompensas) · Coisa ruim (penalidade de quem for nocauteado) · Sem fuga
- **Campos por inimigo:** Nome · Quantidade · Criatura (texto livre, misturas valem: "Rato-leão-pombo") · Tipo(s) · Categoria · Elemento (0 ou 1) · Vida · Ataque · Defesa · Precisão · Esquiva · Celeridade · Perfuração · Reflexão · Vigor (opcional) · Habilidades · Comportamento
- **Regras:** inimigos ficam na carta, com valores finais, sem equipamento, classe ou fuga. Pode haver vários **Chefes** de evento na dimensão. Cada carta de Chefe de evento sai de jogo após sua primeira derrota por qualquer jogador. Chefes de missão são enfrentados por missão individual. Elite é raro e paga melhor.
- **Escala de referência** (sugestão; o autor balanceia): início (Pico 10–30) Comum com Vida 15–40, Ataque 5–15, Defesa 2–8; Elite ×2; Chefe ×4 a ×6. Dimensões avançadas multiplicam tudo.

#### Atributo

- **Ilustrar:** cena simbólica do atributo (Força = guerreiro erguendo uma rocha; Sorte = moeda caindo de pé entre dados). Sinérgico mistura os temas.
- **Campos:** Nome · Tipo (Básico / Sinérgico / Aprimorado) · Atributo(s) e valores · Efeito (só Aprimorado, com o próprio gatilho)
- **Regras:** Básico vale 1 do atributo. Sinérgico vale 2 a 4 atributos **diferentes**, 1 de cada. Todos são fornecidos no mesmo pagamento. Para requisitos que contam cartas, um Sinérgico conta como uma carta. Aprimorado vale 1 e tem efeito.

#### Equipamento

- **Ilustrar:** o objeto isolado em destaque, fundo simples ou contextual.
- **Campos:** Nome · Categoria · Tipos (etiquetas livres, ex.: Espada, Pesada, Duas mãos, Armadura) · Raridade · Modificadores (o 1º é o principal) · Requisito de Pico · Restrição de classe · Bloqueia escudo (só armas) · Habilidades · Efeitos · Refino (refinável?, máx. até +10, materiais por tentativa) · Encantamentos (quantos, tipo, refino mínimo) · Ajuste de preço (×0,8 a ×1,5)
- **Regras:** sem elemento próprio. Desvantagem de arma pesada vem impressa como efeito (ex.: "−10% de Celeridade") com a etiqueta Pesada. Amuletos/talismãs podem ser Arma (foco mágico), Acessório (passivo) ou Relíquia (item).
- **Escala de referência:** Comum +3 a +8 no principal; Incomum +6 a +12; Rara +10 a +18; Épica +16 a +28; Lendária +25 ou mais. Requisito de Pico sobe com a raridade (ex.: Rara ~30).

#### Item

- **Ilustrar:** o objeto isolado (poção borbulhando com rótulo sem letras, mapa rasgado, moeda mordida).
- **Campos:** Nome · Categoria · Tipos (etiquetas, ex.: Poção, Erva, Bomba, Minério) · Raridade · Efeito ("Usar: …" para consumíveis) · Ferramenta de coleta (se for coletável com Vasculhar)
- **Regras:** usar um consumível é sempre ativação do jogador; a carta vai para o limbo. Booster: pacote de 8 cartas novas da coleção, nunca traz montaria, tesouro ou outro booster. Itens de conclusão são "Objeto especial" e não ocupam slot.

#### Montaria

- **Ilustrar:** o animal ou veículo em pé, corpo inteiro, de lado.
- **Campos:** Nome · Tipo(s) (como os de inimigo) · Criatura · Raridade · Slots extras (padrão: inventário +4, pasta +10) · Efeitos secundários (ex.: +Celeridade, bônus em fuga)
- **Regras:** todo jogador tem no máximo 1. Benefícios padrão: Movimentar até 2 zonas, +4 slots de inventário separado e pasta extra de 10 cartas. Pode ser comprada no Estábulo ou concedida por evento ou missão. Fica fora dos boosters. Preço base: Comum 80, Incomum 150, Rara 280, Épica 550, Lendária 1.100 ouro.

#### Missão (de zona)

- **Ilustrar:** quem pede e o que buscar (ancião da vila pedindo um amuleto perdido numa caverna).
- **Campos:** Título · Zona de origem (título) · Objetivo · Etapas (cada uma num tipo de zona ou numa zona pelo título) · Recompensa (ouro, recursos, "compre N recompensas da zona", Pico) · Inimigo/chefe (bloco de inimigo, se houver)
- **Regras:** missão é individual e não se repete por jogador. Só cita tipos de zona e títulos que existem na dimensão. NPCs são só flavor text: "falar com X na zona Y" = ação Continuar missão na zona Y.

#### Dimensão (Carta de Dimensão)

- **Ilustrar:** vista épica do mundo inteiro e do tema, com o chefe final ao fundo (se houver).
- **Campos:** Nome · Tema · Efeitos da dimensão (0 ou mais, marcados positivo/negativo) · Condição de conclusão (zona pelo título) · Itens de conclusão (lista, ex.: 3 Fragmentos de X) · Prêmio máximo · Chefe final (bloco de inimigo, opcional; Sem fuga?) · Zona de chegada (zona **Urbana** pelo título, opcional)
- **Regras:** use apenas a posse dos itens de conclusão como requisito para liberar **Concluir dimensão** na zona indicada. Um único jogador precisa ter todos os itens, que são verificáveis sem consumo e podem ser negociados. Sem chefe final, a ação conclui a dimensão imediatamente. Com chefe final, é preciso vencer o combate. Cada jogador recebe o prêmio máximo. Registre a fonte e a quantidade de cada item de conclusão obtido em missões ou eventos da dimensão.

---

## 6. Gerar em lote (dimensão nova, todas as zonas, conjunto de cartas)

1. **Monte a lista antes de escrever as fichas.** Use a quantidade solicitada por tipo. Para pedidos abertos sem quantidade, proponha uma composição, indique a contagem como sugerida e entregue as fichas. Em todo lote, confira quantidade, campos, vocabulário, custos, durações e referências cruzadas.
2. **Use a dimensão como contexto quando o pedido envolver uma.** Para um mapa novo, combine tipos de zona com o tema e inclua pelo menos uma Urbana. Com 16 zonas, uma distribuição possível é 3 Urbanas de 4 setas, 9 zonas de 2 setas, 2 de 3 setas e 2 de 1 seta (38 setas). O laboratório também prevê testar mapas de 12 e 20 zonas.
3. **Feche as dependências da dimensão completa.** Defina chegada, conclusão, itens e fontes antes de escrever as cartas. Inclua eventos e recompensas para os tipos usados no mapa e missões nas zonas anunciadas. Confira que um jogador tem como obter a quantidade exigida de cada item e chegar à conclusão. Use as quantidades solicitadas de outras cartas. Se o pedido for apenas um mapa ou um conjunto parcial, valide o que está no escopo e marque as checagens externas como `Pendente — dados da dimensão` quando faltarem dados.
4. **Mostre a validação pertinente ao pedido** no resumo de lotes com mapa ou dimensão. Informe o valor encontrado em cada checagem (por exemplo, `38 ≥ 30`):

| Checagem | Regra |
|---|---|
| Pelo menos 1 zona Urbana | obrigatório |
| Títulos únicos | obrigatório |
| Soma das setas ≥ 2 × (zonas − 1) | obrigatório (16 zonas → ≥ 30) |
| Zona de chegada indicada existe e é Urbana. Se omitida, há uma Urbana sem efeito negativo | obrigatório |
| Zona de conclusão existe (pelo título) | obrigatório |
| Cada item de conclusão tem origem (missão/evento) e quantidade suficiente | obrigatório |
| Mercado, Ferreiro e Estábulo existem em algum lugar | recomendado |

5. **Consistência visual do lote:** use o mesmo bloco de estilo (3.2) em todas as cartas e repita no prompt de cada uma os mesmos elementos de tema (paleta local, materiais, arquitetura), para que pareçam do mesmo jogo e do mesmo mundo.

---

## 7. Formato obrigatório da resposta

Use a mesma ficha para uma carta avulsa e para cada carta de um lote. Repita este bloco inteiro, na ordem:

1. A **imagem** (seção 3). Se a imagem não estiver disponível nesta resposta, escreva `Imagem pendente` neste mesmo lugar.
2. Uma **tabela Markdown de duas colunas** (`Campo | Valor`), em **pt-BR**. A primeira linha de dados é `Tipo de carta`, seguida dos campos da ficha (5.3) na ordem listada. Campo vazio = `—`. Valor definido por você = valor + `(sugerido)`. Para inimigos, coloque uma tabela por ficha de inimigo logo abaixo da principal e indique a quantidade nela.
3. A linha `Prompt usado:` seguida do prompt de imagem em um bloco de código de texto. Escreva a descrição em inglês e termine com o bloco de estilo **integral** da seção 3.2, repetido em cada carta. Se a imagem estiver pendente, o prompt deve sair igualmente pronto para uso.

Em **lotes**, abra com um resumo curto com a quantidade por tipo e, quando houver, a dimensão ou o tema comum. Inclua a tabela de validação para mapas e dimensões. Separe fichas consecutivas com uma linha horizontal. Conte apenas as cartas principais, não as tabelas de inimigos. Se houver limite de resposta, divida somente entre fichas e informe no resumo a faixa entregue e quantas faltam. Para limite de imagens, priorize entregar todas as fichas e seus prompts e mantenha a ordem.

Entregue JSON importável somente quando o usuário o pedir expressamente. Siga a seção 7.1. Se o pedido incluir fichas e JSON, mantenha o mesmo conteúdo nos dois formatos e entregue o JSON em um bloco ou arquivo separado. Se pedir somente JSON, entregue somente o JSON.

### 7.1 JSON para importar no Editor

Escolha o formato conforme o destino solicitado. Use [CONTRATO.md](CONTRATO.md) §3, FEAT-31, FEAT-35 e FEAT-37, e os tipos de carta da FEAT-04 e suas extensões. Se você não tiver acesso ao contrato vigente ou a uma exportação representativa fornecida pelo usuário, peça essa referência antes de produzir um arquivo importável.

#### Importar uma coleção

No fluxo de importação de coleção, entregue um `CollectionExport` por arquivo.

- Use `formatVersion: 2` para novos arquivos. O Editor aceita também arquivos legados da versão 1. `collection` contém `id`, `name` e `description`. Use o identificador de coleção confirmado pelo usuário.
- `cards` contém objetos `{ "status": "...", "card": { ... } }`. Use `draft` ou `published` conforme o pedido e os critérios de publicação. O objeto `card` segue o tipo correspondente do contrato, com `id` no formato `<collectionId>.<slug>` e `collectionId` igual a `collection.id`. Preserve as referências entre cartas, classes e zonas. Use `classes: []` quando não houver classes.
- Para arte, use `artAssetId` de uma imagem já cadastrada ou incluída em `assets`. Sem arte, use `null`. Para empacotar imagens, `assets` usa entradas com `id`, `contentType` e `base64` (sem prefixo `data:`). O ID corresponde ao hash do arquivo e à extensão. Nunca invente um hash, URL ou bytes. Siga o formato de `Card` para `imageUrl`; a URL pública é resolvida pelo backend.
- O limite do corpo é 50 MB. A importação padrão recusa uma coleção com o mesmo ID. Substituir uma coleção é uma opção explícita do Editor.

#### Acrescentar cartas à coleção aberta

Em **Importar lote**, use `formatVersion: 1`, `mode: "cards"`, `collectionId` e `cards` com 1 a 500 objetos `CardInput`. O Editor usa a coleção selecionada como destino. Envie `slug` e os campos do tipo da carta, sem `id` e `collectionId` em cada carta. A importação cria rascunhos com ID `<collectionId>.<slug>`. Para usar arte, informe um `artAssetId` já cadastrado.

Exemplo para uma coleção existente `t155-seed` em que o slug `atributo-exemplo` esteja livre.

```json
{
  "formatVersion": 1,
  "mode": "cards",
  "collectionId": "t155-seed",
  "cards": [
    {
      "slug": "atributo-exemplo",
      "name": "Força",
      "type": "attribute",
      "flavorText": null,
      "rarity": "common",
      "attributeKind": "basic",
      "attributes": ["strength"],
      "effects": []
    }
  ]
}
```

#### Importar várias coleções

Em **Importar lote**, use `formatVersion: 1`, `mode: "collections"` e `collections` com 1 a 20 objetos `CollectionExport` v1 ou v2. Some todas as posições dos arrays internos `cards`, inclusive entradas inválidas e posições de coleções que serão recusadas. O total pode chegar a 500. Cada coleção é uma unidade de importação. Um erro em uma carta, classe ou imagem recusa a coleção inteira. Use export v2 para arte embutida. Uma imagem inédita entra sem apelido. Reutilizar o mesmo hash preserva o apelido cadastrado.

Exemplo com uma coleção nova que contém um rascunho sem arte.

```json
{
  "formatVersion": 1,
  "mode": "collections",
  "collections": [
    {
      "formatVersion": 2,
      "collection": {
        "id": "colecao-exemplo",
        "name": "Coleção de exemplo",
        "description": ""
      },
      "cards": [
        {
          "status": "draft",
          "card": {
            "id": "colecao-exemplo.atributo-exemplo",
            "collectionId": "colecao-exemplo",
            "name": "Força",
            "type": "attribute",
            "flavorText": null,
            "rarity": "common",
            "attributeKind": "basic",
            "attributes": ["strength"],
            "effects": [],
            "artAssetId": null,
            "imageUrl": null
          }
        }
      ],
      "classes": [],
      "assets": []
    }
  ]
}
```

#### Ordem e validação dos lotes

- O corpo pode ter até 50 MiB de JSON, incluindo base64. Cada imagem pode ter até 2 MB e deve ser PNG, JPEG ou WebP.
- O servidor processa as posições na ordem do arquivo. Uma referência precisa apontar para conteúdo existente ou aceito em uma posição anterior que satisfaça a regra da referência, inclusive o estado de publicação quando exigido.
- IDs ocupados são recusados sem sobrescrita. Uma falha recuperável desfaz a unidade afetada e o processamento continua com o estado efetivamente gravado.
- A prévia é informativa e não grava. Ao confirmar, o Editor envia o lote completo para revalidação. Confira o resultado efetivo por posição e use os caminhos retornados para corrigir os itens recusados. Erros no envelope ou nos limites encerram o pedido inteiro.

Entregue o conteúdo como JSON válido, sem comentários ou marcadores de template no arquivo. Valide o tipo de cada carta, os identificadores, as referências e a estrutura do envelope usando o contrato antes de entregar.

### Exemplo de ficha Markdown

**Pedido:** "Equipamento: uma espada rúnica de fogo, rara."

Imagem pendente

| Campo | Valor |
|---|---|
| Tipo de carta | Equipamento |
| Nome | Espada Rúnica (sugerido) |
| Categoria | Arma |
| Tipos | Espada, Rúnica (sugerido) |
| Raridade | Rara |
| Modificadores | +12 Ataque, +5 Precisão (sugerido) |
| Requisito de Pico | Pico 30 (sugerido) |
| Restrição de classe | — |
| Bloqueia escudo | Não (sugerido) |
| Habilidades | Corte Flamejante — Direcionada, Fogo, 20 Vigor, Poder +40, recarga 1, em combate (sugerido) |
| Efeitos | — |
| Refino | Refinável, máx. +10; 1 minério de ferro + 1 gema bruta por tentativa (sugerido) |
| Encantamentos | 1 elemental a partir de +3 (sugerido) |
| Ajuste de preço | ×1,2 (sugerido) |

Prompt usado:

```text
Close-up of a rune-engraved longsword resting on a stone altar. A faint orange glow spills from abstract grooves onto the dark temple floor. Centered subject, simple lower third, 2:3 portrait.
STYLE (mandatory, overrides any theme or reference): a real screenshot from an original Sony PlayStation 1 (PS1/PSX) 3D game, around 1997–1999, running on original hardware.
- Models: extremely low-poly; angular, faceted silhouettes; simple blocky shapes; stiff, primitive characters with few polygons.
- Textures: tiny, blurry, pixelated, crude hand-painted textures; muddy colors; warped affine texture mapping; slight vertex jitter.
- Lighting: simple flat vertex lighting, little shading, basic diffuse materials, hard simple shadows, low color depth with light dithering.
- Image: low internal resolution (about 320x240 look), visible pixels, jagged aliased edges, short draw distance, distance fog when fitting.
- Mood: nostalgic, slightly eerie, imperfect, surreal when fitting.
- NEVER: photorealism, high-poly models, smooth or detailed textures, PBR, ray tracing, cinematic CGI, Unreal Engine look, modern game graphics, anti-aliasing, depth of field, bloom, heavy post-processing, painterly illustration, anime or cartoon 2D drawing, vector art.
- NO card frame, border, UI, HUD, text, letters, numbers, subtitles, icons, logo or watermark.
```
