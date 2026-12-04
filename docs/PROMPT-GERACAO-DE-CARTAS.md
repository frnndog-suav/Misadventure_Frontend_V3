# Prompt de referência: geração de cartas do Misadventures

> Use este guia para gerar fichas, arte e JSON importável de cartas do Misadventures. Leia as regras gerais, a ficha de cada tipo solicitado e o formato de saída. A seção 7 inclui os formatos de importação e a referência dos campos JSON.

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

- **Mapa e decks.** Zonas do mesmo tipo compartilham os decks de eventos e recompensas na dimensão. Um evento pode estar associado a vários tipos de zona. O deck de recompensas aceita atributos, equipamentos, itens, inclusive boosters, e montarias. O deck de missões pertence à zona que contém os IDs das missões.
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
- **Campos:** Título (nome próprio, **único na dimensão**) · Tipo de zona · Local · Setas de conexão (1 a 4; com 2, indique se são opostas ou vizinhas) · Ações locais · Efeitos (com marca positivo/negativo) · Ofertas dos serviços (se houver) · Tem missões? (sim/não)
- **Regras:**
  - Toda zona tem **Iniciar evento** (universal, não precisa listar). Ações locais só as da seção 4.
  - **Urbana:** sempre **4 setas** e sempre **Usar cofre**, **Salvar ponto de respawn** e **Treinar com mentor**; costuma ter Mercado e/ou Ferreiro.
  - **Habitada:** tem Treinar com mentor. Todo Mercado de zona Rural ou Habitada inclui **Estábulo**, exclusivo desses dois tipos.
  - **Vasculhar** precisa de ferramenta coerente (picareta: Subterrânea/Montanhosa; vara de pesca: Fluvial/Lacustre/Costeira; foice: Florestal/Rural).
  - Ofertas: Mercado lista consumíveis, materiais básicos e ferramentas do estoque e indica se tem vitrine de singles. Estábulo lista montarias à venda. Ferreiro lista encantamentos (tipo e custo em materiais/relíquias).
  - Maioria com **2 setas**; poucas com 1 ("beco") ou 3 ("encruzilhada").

Para eventos aleatórios e de combate, gere apenas a ilustração. A imagem deve vir sem texto de qualquer tipo, inclusive em placas, objetos ou no fundo. Exclua título, descrição, legenda, letras, números, moldura e interface. Entregue a descrição e os demais campos da carta separadamente. O jogo adiciona esses textos à carta via código.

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
- **Campos:** Nome · Tipo (Básico / Sinérgico / Aprimorado) · Classificação da arte (Padrão / Exclusiva) · Raridade · Atributo(s) · Ajuste de preço · Efeito (só Aprimorado, com o próprio gatilho)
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
- **Campos:** Título · Zona de origem (título) · Objetivo · Etapas (cada uma num tipo de zona ou numa zona pelo título) · Recompensa (ouro, recursos ou cartas do deck de recompensas) · Inimigo/chefe (bloco de inimigo, se houver)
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

Use as regras das seções 2, 4, 5 e 6, a referência de tipos da seção 7.2 e o envelope abaixo correspondente ao destino. Campos em português nas fichas viram as chaves e os valores técnicos da seção 7.2. Peça apenas os dados do pedido que estiverem faltando, como o ID da coleção de destino, as referências existentes ou o ID real da arte. Use IDs e slugs em kebab-case, sem hífens nas pontas nem repetidos.

#### Importar uma coleção

Entregue um objeto `CollectionExport` por arquivo. Para novos arquivos, use a versão 2. A versão 1 continua válida, sem `assets`. O ID de cada carta deve ser `<collectionId>.<slug>` e seu `collectionId` deve ser igual a `collection.id`. Use `draft` para rascunhos e `published` só quando solicitado e quando a carta cumprir as regras de publicação. Publicações ficam disponíveis no catálogo e no jogo. Use `classes: []` e `assets: []` quando uma coleção v2 não incluir classes ou imagens.

O Editor recusa um ID de coleção ocupado por padrão. A substituição é uma opção explícita do fluxo individual e segue as proteções de conteúdo em uso. Um erro invalida a coleção inteira.

```json
{
  "formatVersion": 2,
  "collection": {
    "id": "vale-exemplo",
    "name": "Vale das Lanternas",
    "description": ""
  },
  "cards": [
    {
      "status": "draft",
      "card": {
        "id": "vale-exemplo.forca",
        "collectionId": "vale-exemplo",
        "artAssetId": null,
        "imageUrl": null,
        "type": "attribute",
        "name": "Força",
        "flavorText": null,
        "rarity": "common",
        "attributeKind": "basic",
        "attributeArt": "standard",
        "attributes": ["strength"],
        "effects": [],
        "priceMultiplier": 1
      }
    }
  ],
  "classes": [],
  "assets": []
}
```

#### Acrescentar cartas à coleção aberta

Em **Importar lote**, use `formatVersion: 1`, `mode: "cards"`, o `collectionId` da coleção selecionada e 1 a 500 objetos `CardInput` em `cards`. Cada carta usa os campos de seu tipo, mais `slug`. Omita `id`, `collectionId` e `imageUrl` de cada carta. A API cria rascunhos com ID `<collectionId>.<slug>`. A arte, se usada, já deve estar cadastrada.

Este lote exemplifica os nove tipos em rascunho. A coleção `vale-exemplo` precisa existir e os slugs precisam estar livres. São exemplos de autoria parcial. A Dimensão não configura uma campanha completa.

```json
{
  "formatVersion": 1,
  "mode": "cards",
  "collectionId": "vale-exemplo",
  "cards": [
    {
      "slug": "forca",
      "type": "attribute",
      "name": "Força",
      "flavorText": null,
      "rarity": "common",
      "attributeKind": "basic",
      "attributeArt": "standard",
      "attributes": ["strength"],
      "effects": [],
      "priceMultiplier": 1
    },
    {
      "slug": "lanterna",
      "type": "item",
      "name": "Lanterna",
      "flavorText": null,
      "rarity": "common",
      "itemCategory": "tool",
      "tags": [],
      "effects": [],
      "toolKind": "lanterna",
      "scavengeZoneTypes": ["rural"],
      "scavengeTool": null,
      "stockPrice": 10,
      "stockQuantity": 1,
      "priceMultiplier": 1,
      "boosterCollectionId": null,
      "recipe": null,
      "completionItem": false
    },
    {
      "slug": "faca",
      "type": "equipment",
      "name": "Faca de Campo",
      "flavorText": null,
      "rarity": "common",
      "slot": "weapon",
      "tags": ["Faca"],
      "modifiers": [{ "modifier": "attack", "value": 4 }],
      "peakRequirement": null,
      "classRestriction": [],
      "blocksShield": false,
      "abilities": [],
      "effects": [],
      "refinement": null,
      "enchantment": null,
      "priceMultiplier": 1,
      "scavengeTool": null
    },
    {
      "slug": "poni",
      "type": "mount",
      "name": "Pônei da Serra",
      "flavorText": null,
      "rarity": "common",
      "mountTypes": ["beast"],
      "creature": "Pônei",
      "effects": [],
      "abilities": []
    },
    {
      "slug": "vila",
      "type": "zone",
      "title": "Vila das Lanternas",
      "zoneType": "urban",
      "location": "Vila",
      "connectionArrows": 4,
      "arrowLayout": null,
      "zoneActions": [
        "startEvent",
        "useVault",
        "saveRespawnPoint",
        "trainWithMentor"
      ],
      "questDeck": [],
      "effects": [],
      "market": null,
      "blacksmith": null
    },
    {
      "slug": "percurso",
      "type": "randomEvent",
      "title": "A Ponte Bamba",
      "flavorText": "As cordas rangem.",
      "noEscape": false,
      "escapeThreshold": null,
      "requirements": [
        {
          "id": "equilibrio",
          "text": "Pague 1 de Destreza.",
          "kind": "attributes",
          "specific": { "dexterity": 1 },
          "any": 0
        }
      ],
      "goodOutcome": {
        "text": "Ganhe 5 de ouro.",
        "steps": [
          {
            "type": "effect",
            "effect": {
              "text": "Ganhe 5 de ouro.",
              "activation": [{ "kind": "gainGold", "amount": 5 }],
              "duration": { "kind": "immediate" },
              "mark": null
            }
          }
        ]
      },
      "badOutcome": { "text": "Nada acontece.", "steps": [] }
    },
    {
      "slug": "lobos",
      "type": "combatEvent",
      "title": "Lobo na Trilha",
      "flavorText": null,
      "noEscape": false,
      "escapeThreshold": null,
      "enemies": [
        {
          "name": "Lobo",
          "flavorText": null,
          "count": 1,
          "enemyTypes": ["beast"],
          "creature": "Lobo",
          "enemyCategory": "common",
          "element": null,
          "health": 20,
          "modifiers": {
            "attack": 6,
            "defense": 2,
            "accuracy": 1,
            "evasion": 1,
            "celerity": 1,
            "piercing": 0,
            "reflection": 0
          },
          "vigor": null,
          "abilities": [],
          "behavior": "aggressive"
        }
      ],
      "goodOutcome": {
        "text": "Ganhe 5 de ouro.",
        "steps": [
          {
            "type": "effect",
            "effect": {
              "text": "Ganhe 5 de ouro.",
              "activation": [{ "kind": "gainGold", "amount": 5 }],
              "duration": { "kind": "immediate" },
              "mark": null
            }
          }
        ]
      },
      "badOutcome": { "text": "Nada acontece.", "steps": [] }
    },
    {
      "slug": "recado",
      "type": "zoneQuest",
      "title": "Recado na Vila",
      "summary": "Leve um recado à zeladora.",
      "stages": [
        {
          "type": "interaction",
          "text": "Entregue o recado.",
          "location": { "type": "zoneTitle", "title": "Vila das Lanternas" }
        }
      ],
      "rewards": [
        {
          "type": "effect",
          "effect": {
            "text": "Ganhe 5 de ouro.",
            "activation": [{ "kind": "gainGold", "amount": 5 }],
            "duration": { "kind": "immediate" },
            "mark": null
          }
        }
      ]
    },
    {
      "slug": "vale",
      "type": "dimension",
      "name": "Vale das Lanternas",
      "flavorText": null,
      "releaseOrder": 1,
      "arrivalZoneTitle": "Vila das Lanternas",
      "extendedCollectionIds": [],
      "reprintCollectionIds": [],
      "completion": null,
      "effects": [],
      "rewardDecks": [],
      "eventDecks": []
    }
  ]
}
```

#### Importar várias coleções

Em **Importar lote**, use `formatVersion: 1`, `mode: "collections"` e 1 a 20 objetos `CollectionExport` v1 ou v2 em `collections`. Para incluir os nove tipos neste formato, use as mesmas cartas do lote acima e faça a conversão descrita após o exemplo.

```json
{
  "formatVersion": 1,
  "mode": "collections",
  "collections": [
    {
      "formatVersion": 2,
      "collection": {
        "id": "vale-exemplo",
        "name": "Vale das Lanternas",
        "description": ""
      },
      "cards": [
        {
          "status": "draft",
          "card": {
            "id": "vale-exemplo.forca",
            "collectionId": "vale-exemplo",
            "artAssetId": null,
            "imageUrl": null,
            "type": "attribute",
            "name": "Força",
            "flavorText": null,
            "rarity": "common",
            "attributeKind": "basic",
            "attributeArt": "standard",
            "attributes": ["strength"],
            "effects": [],
            "priceMultiplier": 1
          }
        }
      ],
      "classes": [],
      "assets": []
    }
  ]
}
```

Para converter qualquer exemplo do lote de cartas em uma entrada de `CollectionExport.cards`, retire `slug`, preencha `id`, `collectionId`, `artAssetId` e `imageUrl`, e envolva a carta em `{ "status": "draft", "card": ... }`. Use `null` nos campos de arte sem imagem. Se trocar o ID da coleção, ajuste também as referências afetadas. O exemplo individual e o exemplo do lote de coleções são alternativas para importar a mesma coleção nova.

#### Arte, ordem e validação

- Use `artAssetId` para ligar arte existente ou, em coleção v2, incluída em `assets`. Uma entrada de `assets` tem `id`, `contentType` e os bytes em `base64` sem o prefixo `data:`. O ID é o SHA-256 em hexadecimal minúsculo dos bytes, seguido de `.png`, `.jpg` ou `.webp`, conforme o tipo. Use os valores reais do arquivo. A URL pública é resolvida pelo backend. Preserve uma URL conhecida de uma exportação ou use `null`.
- Um asset existente é reutilizado pelo hash e mantém seu apelido. Um asset novo entra sem apelido. Cada imagem pode ter até 2 MB e deve ser PNG, JPEG ou WebP. O limite dos lotes é 50 MiB de JSON, incluindo base64. No lote de coleções, some até 500 posições internas de `cards`, incluindo entradas inválidas e coleções recusadas.
- As referências precisam respeitar tipo, coleção e estado exigidos para o campo. No lote, ordene as dependências antes dos itens que as usam. Uma coleção resolve também as referências entre seus itens internos; um erro em uma carta, classe ou imagem recusa aquela coleção inteira.
- IDs ocupados são recusados no lote. Uma falha recuperável desfaz a unidade afetada. Itens seguintes podem usar apenas conteúdo existente ou aceito em posições anteriores. A prévia simula os aceites sem gravar. Ao confirmar, o Editor revalida o lote completo e mostra o resultado por posição. Corrija os caminhos apontados no recibo efetivo.
- Entregue JSON válido, sem comentários nem marcadores de template. Confira os tipos da seção 7.2, as regras de autoria e a presença de todas as dependências antes de entregar.

### 7.2 Referência dos campos e valores JSON

Esta referência corresponde aos formatos do Editor até o contrato v1.58. A notação abaixo descreve os dados. Entregue objetos e listas em JSON. `?` indica campo que pode ser omitido, `null` é um valor explícito, `|` indica alternativas, `&` exige os campos dos dois lados e `Int` é um inteiro. `T['campo']` significa usar o tipo desse campo. Os comentários de mínimo e máximo valem para o número ou para o tamanho da lista que precedem.

- As formas `Card` incluem o ID completo e a coleção. Para `CardInput`, aplique a conversão da seção 7.1. Campos da ficha que descrevem arte, tema ou contexto só entram no JSON se tiverem chave definida.
- Prefira requisitos, resultados e habilidades executáveis em conteúdo novo. A forma somente textual existe para conteúdo legado. Para um resultado executável sem ação, use `steps: []`. Para efeitos de resultado e de missão, use o formato de `EventOutcome.steps`, sem gatilho nem custo no efeito.
- Cada requisito executável tem ID único na carta e texto em pt-BR. Em `specific`, as chaves são atributos e os valores são quantidades positivas. `any` conta os atributos livres adicionais. O requisito de atributos pede ao menos um símbolo. `minimum` verifica o valor sem consumir recurso. Use `null` para o limiar de fuga padrão. Em combate, um limiar explícito é inteiro de 0 a 20.
- Use `attributeArt: "standard"` somente para Básica sem arte vinculada. Básicas com arte, Sinérgicas e Aprimoradas são `exclusive`, e precisam de arte para publicação. Ajuste de preço padrão `1`. Básicas e Sinérgicas têm `effects: []`; Aprimoradas têm ao menos um efeito.
- Em Zona, use `arrowLayout: "straight"` para setas opostas e `"corner"` para vizinhas quando houver duas. Use `null` com 1, 3 ou 4. Inclua `startEvent` em `zoneActions`. `market` e `blacksmith` devem existir quando suas ações locais estiverem presentes e ficar `null` nos demais casos. Estoque usa IDs de consumíveis, materiais ou ferramentas com `stockPrice`; Estábulo usa IDs de montarias. Encantamentos têm IDs únicos na zona. Encantamento de efeito exige pelo menos um efeito ou habilidade.
- A missão é ligada pela zona em `questDeck`, em ordem inicial. Evite repetir o ID da missão no mapa. Use títulos de zona únicos nas referências de chegada, etapas ou conclusão. Etapa de evento aleatório exige uma carta executável da mesma coleção. Para publicar ou editar conteúdo publicado, use dependências publicadas quando a regra exigir.
- A associação de eventos aos tipos de zona fica em `DimensionCard.eventDecks`. Use as listas da Dimensão para compor os decks por tipo e os IDs completos para suas cartas. Itens de conclusão usam `completionItem: true` e referências com quantidades em `completion.requirement`. `completion.finalBoss` tem o bloco de inimigos, sem desfechos próprios da carta de evento.
- Habilidades canalizadas exigem `channel` e as demais usam `null`. IDs de habilidades preferidas em `combatRules` devem existir naquele inimigo. Campos legados opcionais da referência podem ser omitidos quando se deseja o padrão vigente.

#### Vocabulário do JSON

```ts
type CardType =
  | 'zone'
  | 'attribute'
  | 'equipment'
  | 'item'
  | 'randomEvent'
  | 'combatEvent'
  | 'zoneQuest'
  | 'dimension'
  | 'mount'

type ReceiveSpace = 'inventory' | 'tcgFolder' | 'mountInventory' | 'mountTcgFolder'

type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

type ZoneType =
  | 'mountainous'
  | 'forest'
  | 'coastal'
  | 'lacustrine'
  | 'swamp'
  | 'grassland'
  | 'desert'
  | 'volcanic'
  | 'fluvial'
  | 'underground'
  | 'urban'
  | 'rural'
  | 'inhabited'
  | 'fortified'
  | 'religious'
  | 'industrial'

type EquipmentSlot = 'head' | 'torso' | 'legs' | 'feet' | 'cape' | 'weapon' | 'shield' | 'accessory'

type ItemCategory =
  'consumable' | 'material' | 'relic' | 'tool' | 'treasure' | 'document' | 'booster' | 'special'

type Element =
  | 'earth'
  | 'water'
  | 'fire'
  | 'air'
  | 'frost'
  | 'electric'
  | 'organic'
  | 'toxic'
  | 'arcane'
  | 'dark'
  | 'celestial'
  | 'draconic'
  | 'cosmic'
  | 'sonic'
  | 'psychic'
  | 'blood'
  | 'spiritual'

type EnemyType =
  | 'beast'
  | 'humanoid'
  | 'undead'
  | 'spirit'
  | 'demon'
  | 'celestial'
  | 'elemental'
  | 'construct'
  | 'draconic'
  | 'aberration'
  | 'plant'

type EnemyCategory = 'common' | 'elite' | 'boss'

type EnemyBehavior = 'aggressive' | 'defensive' | 'support' | 'hunter'

type PlayerClass =
  | 'warrior'
  | 'mage'
  | 'rogue'
  | 'cleric'
  | 'ranger'
  | 'druid'
  | 'monk'
  | 'bard'
  | 'alchemist'
  | 'artificer'
  | 'warlock'
  | 'sorcerer'

type Attribute =
  | 'strength'
  | 'dexterity'
  | 'endurance'
  | 'intelligence'
  | 'wisdom'
  | 'charisma'
  | 'spirit'
  | 'sanity'
  | 'luck'

type Modifier = 'attack' | 'defense' | 'accuracy' | 'evasion' | 'celerity' | 'piercing' | 'reflection'

type ZoneAction =
  | 'move'
  | 'recover'
  | 'prepare'
  | 'adjustDeck'
  | 'negotiate'
  | 'abandonQuest'
  | 'artificerWorkshop'
  | 'startEvent'
  | 'scavenge'
  | 'useVault'
  | 'takeQuest'
  | 'continueQuest'
  | 'finishQuest'
  | 'takeTrialQuest'
  | 'completeDimension'
  | 'visitBlacksmith'
  | 'visitMarket'
  | 'trainWithMentor'
  | 'saveRespawnPoint'
```

#### Efeitos, requisitos e resultados

```ts
type EventPhase = 'anticipation' | 'encounter' | 'success' | 'setback'

type Comparison = 'eq' | 'lt' | 'lte' | 'gt' | 'gte'

type ModifierComparison = {
  left: Array<Modifier>
  op: Comparison
  right: Array<Modifier> | null
  value: number | null
}

type Trigger =
  | { kind: 'onEnterThisZone' }
  | { kind: 'onEnterZoneTitle'; zoneTitle: string }
  | {
      kind: 'onEnterZoneFilter'
      zoneTypes: Array<ZoneType>
      excludeZoneTypes: Array<ZoneType>
      locations: Array<string>
      excludeLocations: Array<string>
    }
  | { kind: 'onZoneActionUsed'; action: ZoneAction; times: number; consecutive: boolean }
  | { kind: 'onZoneActionSkipped'; action: ZoneAction; zones: number }
  | { kind: 'whileZoneActionCountBelow'; action: ZoneAction; max: number }
  | { kind: 'onQuestCompleted' }
  | { kind: 'onZoneQuestsCompleted' }
  | { kind: 'onQuestCountReached'; count: number; perZone: boolean }
  | { kind: 'onQuestAbandoned' }
  | { kind: 'onEventPhase'; phases: Array<EventPhase>; exclude: boolean }
  | { kind: 'onEnemyDefeated'; count: number; distinct: boolean }
  | { kind: 'onCombatFleeAttempt' }
  | {
      kind: 'onAbilityUsed'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      tags: Array<string>
      cardId: string | null
    }
  | {
      kind: 'onResourceEffectActivated'
      source: 'any' | 'inventory' | 'equipment'
      count: number
      distinct: boolean
    }
  | { kind: 'whileResourceActivationCountBelow'; max: number; distinct: boolean }
  | { kind: 'whileInventoryResourceCount'; count: number; op: Comparison; distinct: boolean }
  | {
      kind: 'whileEffectUseCount'
      source: 'any' | 'inventory' | 'equipment'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      itemCategories: Array<ItemCategory>
      count: number
      op: Comparison
      distinct: boolean
    }
  | { kind: 'whileClassIs'; classes: Array<PlayerClass>; mode: 'anyOf' | 'allOf' }
  | { kind: 'whileSpecializationOf'; classes: Array<PlayerClass> }
  | { kind: 'whilePrimaryClassCount'; min: number; max: number | null }
  | { kind: 'whileSpecializationCount'; min: number; max: number | null }
  | { kind: 'whileHighestModifier'; modifiers: Array<Modifier> }
  | { kind: 'whileLowestModifier'; modifiers: Array<Modifier> }
  | {
      kind: 'whileModifierComparison'
      left: Array<Modifier>
      op: Comparison
      right: Array<Modifier> | null
      value: number | null
    }
  | {
      kind: 'whileHandAttributeCount'
      attributes: Array<Attribute>
      mode: 'each' | 'any'
      count: number
      op: Comparison
    }
  | { kind: 'whileHandDistinctAttributes'; count: number; op: Comparison }
  | { kind: 'whileHandCount'; count: number; op: Comparison }
  | { kind: 'whileAttributeDiscardCount'; count: number; op: Comparison }
  | { kind: 'whileAttributeDeckCount'; count: number; op: Comparison }
  | { kind: 'whileHealth'; value: number; op: Comparison }
  | { kind: 'whileGold'; value: number; op: Comparison }
  | { kind: 'whileVigorRatio'; percent: number; op: Comparison }
  | { kind: 'onVigorReached'; value: number }
  | { kind: 'whilePeak'; value: number; op: Comparison }
  | { kind: 'onVigorSpent'; amount: number }
  | { kind: 'onPeakLost' }
  | { kind: 'onElementAbilityUsed'; element: Element }
  | { kind: 'onElementalAdvantageHit' }
  | { kind: 'onElementDamageTaken'; element: Element | null }
  | { kind: 'whileUsedAbilitiesSameElement' }
  | { kind: 'onEngageEnemyElement'; element: Element }
  | { kind: 'onEngageEnemyType'; enemyTypes: Array<EnemyType> }
  | { kind: 'onEnemyCategoryDefeated'; category: EnemyCategory }
  | { kind: 'whileEnemyCount'; count: number; op: Comparison }
  | { kind: 'onAttackedByEnemyBehavior'; behavior: EnemyBehavior }

type HandRequirement = {
  requirements: Array<{ attribute: Attribute | 'any'; count: number }>
  excludeAttributes: Array<Attribute>
  constraint: 'none' | 'distinct' | 'same'
  random: boolean
}

type Quantity =
  | number
  | {
      base:
        | 'equipmentInUseCount'
        | 'equipmentInInventoryCount'
        | 'resourcesInInventoryCount'
        | 'relicsAndDocumentsInInventoryCount'
        | 'attributeDiscardCount'
        | 'halfHealth'
        | 'halfGold'
        | 'halfVigor'
        | 'allVigor'
        | 'highestModifier'
        | 'lowestModifier'
        | 'perEnemy'
      multiplier: number
      minimum: number
    }

type EquipmentSelection = {
  slots: Array<EquipmentSlot>
  excludeSlots: Array<EquipmentSlot>
  count: number
  random: boolean
}

type ResourceOffer = {
  requirements: Array<{ resource: string; count: number }>
  constraint: 'none' | 'distinct' | 'same'
  exclude: Array<string>
}

type Cost =
  | { kind: 'consumeSelf' }
  | {
      kind: 'discardFromHand'
      requirements: Array<{ attribute: Attribute | 'any'; count: number }>
      excludeAttributes: Array<Attribute>
      constraint: 'none' | 'distinct' | 'same'
      random: boolean
    }
  | { kind: 'discardHandDownTo'; leave: number; minimum: number }
  | { kind: 'discardWholeHand'; minimum: number }
  | { kind: 'donateLife'; amount: Quantity }
  | { kind: 'payGold'; amount: Quantity }
  | {
      kind: 'abandonEquipment'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      count: number
      random: boolean
    }
  | {
      kind: 'offerResources'
      requirements: Array<{ resource: string; count: number }>
      constraint: 'none' | 'distinct' | 'same'
      exclude: Array<string>
    }
  | {
      kind: 'manipulateAttributeCards'
      mode: 'millTop' | 'millBottom' | 'reshuffleDiscard' | 'reshuffleHand' | 'handToTop' | 'handToBottom'
      count: number
      minimum: number | null
    }
  | { kind: 'spendVigor'; amount: Quantity }
  | { kind: 'reducePeak'; amount: number | null; percent: number | null }

type Activation =
  | { kind: 'gainGold'; amount: number }
  | { kind: 'loseGold'; amount: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'loseLife'; amount: number | 'halfHealth' }
  | { kind: 'gainPeak'; amount: number }
  | { kind: 'restoreVigor'; amount: number }
  | { kind: 'modifierFlat'; changes: Array<{ modifier: Modifier; amount: number }> }
  | { kind: 'modifierPercent'; changes: Array<{ modifier: Modifier; percent: number }> }
  | { kind: 'zeroModifiers'; modifiers: Array<Modifier> }
  | { kind: 'attributeValueMultiplier'; attribute: Attribute; factor: number }
  | { kind: 'effectDamage'; amount: number }
  | { kind: 'enemyModifierFlat'; changes: Array<{ modifier: Modifier; amount: number }> }
  | { kind: 'gainBaseHealth'; amount: number }
  | { kind: 'drawCards'; count: number }
  | {
      kind: 'discardHandCards'
      requirements: Array<{ attribute: Attribute | 'any'; count: number }>
      excludeAttributes: Array<Attribute>
      constraint: 'none' | 'distinct' | 'same'
      random: boolean
    }
  | { kind: 'returnDiscardToDeckTop'; count: number }
  | { kind: 'millDeck'; count: number; from: 'top' | 'bottom' }
  | {
      kind: 'searchAttribute'
      attribute: Attribute
      count: number
      source: 'deck' | 'discardPile'
      shuffle: boolean
    }
  | { kind: 'handToDeckTop'; count: number }
  | {
      kind: 'nullifyEffects'
      target: 'equipment' | 'item' | 'attributeCard'
      slots: Array<EquipmentSlot>
      itemCategories: Array<ItemCategory>
    }
  | { kind: 'nullifyAbilities'; slots: Array<EquipmentSlot>; tags: Array<string> }
  | { kind: 'keepPeakOnKnockout' }
  | { kind: 'actionPointsOverride'; value: number }
  | { kind: 'actionPointsBonus'; amount: number }
  | { kind: 'moveDistanceBonus'; zones: number }
  | { kind: 'recoverHealPercentOverride'; percent: number }
  | { kind: 'skipEventBackfire' }
  | { kind: 'handLimit'; max: number }
  | { kind: 'fleeTargetOverride'; value: number }
  | { kind: 'fleeTargetModifier'; amount: number | 'minusHandCount' }
  | { kind: 'marketShowcaseModifier'; mode: 'add' | 'set'; value: number }
  | { kind: 'diceChooseResult' }
  | { kind: 'diceResultModifier'; amount: number | 'minusHandCount' }
  | { kind: 'breakEquipment'; slots: Array<EquipmentSlot> }
  | {
      kind: 'abandonOwnEquipment'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      count: number
      random: boolean
    }
  | { kind: 'repairEquipment'; target: 'self' | 'allyInZone' }
  | {
      kind: 'offerResourcesAsEffect'
      requirements: Array<{ resource: string; count: number }>
      constraint: 'none' | 'distinct' | 'same'
      exclude: Array<string>
    }
  | { kind: 'changeNextAbilityElement'; element: Element }
  | { kind: 'grantElementToAbility'; element: Element }
  | { kind: 'removeEnemyElement' }
  | { kind: 'ignoreElementalDisadvantage' }
  | { kind: 'elementalAdvantageOverride'; percent: number }
  | { kind: 'invertElementalRelations' }
  | { kind: 'elementResistance'; element: Element }
  | { kind: 'elementImmunity'; element: Element }
  | { kind: 'elementVulnerability'; element: Element }
  | { kind: 'elementVigorCostModifier'; element: Element; percent: number }
  | { kind: 'defeatEnemy' }
  | { kind: 'extraAttack'; count: number }
  | { kind: 'skipEnemyTurn'; count: number }
  | { kind: 'swapCombatOrder' }
  | { kind: 'reviveAlly'; healthPercent: number }
  | { kind: 'teleportToRespawn' }
  | { kind: 'moveToZoneOfType'; zoneType: ZoneType | 'sameAsCurrent' }
  | { kind: 'removeDebuffs'; target: 'self' | 'allyInZone' | 'enemy' }
  | { kind: 'removeBuffs'; target: 'self' | 'allyInZone' | 'enemy' }
  | { kind: 'loseMount' }

type Duration =
  | { kind: 'immediate' }
  | { kind: 'whileSourceActive' }
  | { kind: 'infinite' }
  | { kind: 'untilThisCardDiscarded' }
  | { kind: 'untilCardDiscarded'; cardId: string }
  | { kind: 'untilHandCount'; count: number; op: Comparison }
  | { kind: 'untilResourcesInLimbo'; count: number }
  | { kind: 'untilEndOfTurn' }
  | { kind: 'untilStartOfNextTurn' }
  | { kind: 'forOwnTurns'; turns: number }
  | { kind: 'untilEndOfNextPlayerTurn' }
  | { kind: 'untilEndOfRound' }
  | { kind: 'forRounds'; rounds: number }
  | { kind: 'untilStartOfNextRound' }
  | { kind: 'whileInThisZone' }
  | { kind: 'untilLeaveZone' }
  | { kind: 'untilEnterZoneType'; zoneTypes: Array<ZoneType> }
  | { kind: 'forZonesPassed'; count: number }
  | { kind: 'untilEventEnd' }
  | { kind: 'forEvents'; count: number }
  | { kind: 'untilEventSuccess' }
  | { kind: 'untilEventFailure' }
  | { kind: 'untilNextCombatEnd' }
  | { kind: 'forCombats'; count: number }
  | { kind: 'untilCombatWon' }
  | { kind: 'untilEventPhaseEnd'; phase: EventPhase }
  | { kind: 'duringEventPhases'; phases: Array<EventPhase> }
  | { kind: 'untilZoneActionUsed'; action: ZoneAction; count: number }
  | { kind: 'forZoneActions'; count: number }
  | { kind: 'untilOwnCombatTurnEnd' }
  | { kind: 'forOwnCombatTurns'; turns: number }
  | { kind: 'forCombatCycles'; cycles: number }
  | { kind: 'untilDamageTaken' }
  | { kind: 'untilAttackMade' }
  | { kind: 'untilAttackMissed' }
  | { kind: 'untilAbilityUsed'; element: Element | null }
  | { kind: 'forAbilitiesUsed'; count: number }
  | { kind: 'whileAbilityActive'; cardId: string }
  | { kind: 'untilOtherResourceEffectActivated' }
  | { kind: 'untilAnyEffectNullified' }
  | { kind: 'whileEffectActive'; cardId: string; effectIndex: number }
  | { kind: 'whileAttributeInHand'; attribute: Attribute; count: number }
  | { kind: 'untilAttributeDiscarded'; attribute: Attribute }
  | { kind: 'untilAttributeInDiscard'; attribute: Attribute; count: number }
  | { kind: 'untilKnockout' }
  | { kind: 'whileHealthThreshold'; value: number; op: Comparison }
  | { kind: 'untilHandEmpty' }
  | { kind: 'untilGoldSpent'; amount: number }
  | { kind: 'whileResourceInInventory'; cardId: string }
  | { kind: 'untilInventoryFull' }
  | { kind: 'untilResourceOffered' }
  | { kind: 'whileHighestModifierIs'; modifiers: Array<Modifier> }
  | { kind: 'untilVigorBelow'; value: number }
  | {
      kind: 'whileModifierComparison'
      left: Array<Modifier>
      op: Comparison
      right: Array<Modifier> | null
      value: number | null
    }
  | { kind: 'whileHasClass'; classes: Array<PlayerClass> }
  | { kind: 'untilSpecializationGained' }
  | { kind: 'whileSinglePrimaryClass' }
  | { kind: 'untilPartyEnd' }
  | { kind: 'untilLeaveDimension' }

type Effect = {
  text: string
  trigger: Trigger | null
  cost: Array<Cost>
  activation: Array<Activation>
  duration: Duration
  mark: 'buff' | 'debuff' | null
}

type ZoneEffect = {
  text: string
  trigger: Trigger | null
  cost: Array<Cost>
  activation: Array<Activation | { kind: 'forbidTrade' }>
  duration: Duration
  polarity: 'positive' | 'negative'
}

type EventOutcome = {
  text: string
  steps: Array<
    | {
        type: 'effect'
        effect: {
          text: string
          activation: Array<Activation>
          duration: Duration
          mark: 'buff' | 'debuff' | null
        }
      }
    | { type: 'drawRewards'; count: Int /* mín 1 */ }
    | { type: 'searchReward'; cardId: string }
    | { cardId: string; copies: Int /* mín 1 */; type: 'grantReward' }
  >
}

type RandomEventRules = {
  requirements: Array<
    { id: string; text: string } & (
      | { specific: Partial<Record<Attribute, Int /* mín 1 */>>; any: Int /* mín 0 */; kind: 'attributes' }
      | { kind: 'minimum'; stat: 'peak' | 'vigor' | Modifier; value: number }
      | {
          kind: 'discardFromHand'
          requirements: Array<{ attribute: Attribute | 'any'; count: number }>
          excludeAttributes: Array<Attribute>
          constraint: 'none' | 'distinct' | 'same'
          random: boolean
        }
      | { kind: 'discardHandDownTo'; leave: number; minimum: number }
      | { kind: 'discardWholeHand'; minimum: number }
      | { kind: 'donateLife'; amount: Quantity }
      | { kind: 'payGold'; amount: Quantity }
      | {
          kind: 'abandonEquipment'
          slots: Array<EquipmentSlot>
          excludeSlots: Array<EquipmentSlot>
          count: number
          random: boolean
        }
      | {
          kind: 'offerResources'
          requirements: Array<{ resource: string; count: number }>
          constraint: 'none' | 'distinct' | 'same'
          exclude: Array<string>
        }
      | {
          kind: 'manipulateAttributeCards'
          mode: 'millTop' | 'millBottom' | 'reshuffleDiscard' | 'reshuffleHand' | 'handToTop' | 'handToBottom'
          count: number
          minimum: number | null
        }
      | { kind: 'spendVigor'; amount: Quantity }
    )
  > /* mín 1 */
  goodOutcome: EventOutcome
  badOutcome: EventOutcome
  escapeThreshold: number | null
}
```

#### Cartas, classes e coleção

```ts
type RuleText = { text: string }

type ExecutableAbility = {
  name: string
  text: string
  id: string /* mínimo 1 caracteres */
  form: 'targeted' | 'projectile' | 'area' | 'continuous' | 'channeled' | 'passive'
  element: Element | null
  cost: Array<Cost>
  power: Int /* mín 0 */ | null
  effects: Array<Effect>
  cooldown: Int /* mín 0 */
  timing: 'combat' | 'outsideCombat' | 'both'
  classRestriction: Array<PlayerClass>
  usesPerTurn: Int
  target: 'self' | 'opponent' | 'ally' | 'allOpponents'
  duration: Duration | null
  channel: { chargesRequired: Int; releaseForm: 'targeted' | 'projectile' | 'area' } | null
}

type Ability = ExecutableAbility | { name: string; text: string }

type EnemyAbilityPriority =
  'selfBuff' | 'continuous' | 'selfBuffOrContinuous' | 'supportWoundedAlly' | 'highestPower'

type EnemyAbilityPriorities = Array<EnemyAbilityPriority> /* mín 1 */

type MaterialRequirement = { cardId: string /* mínimo 1 caracteres */; quantity: Int /* mín 1 */ }

type BlacksmithEnchantment =
  | {
      id: string /* mínimo 1 caracteres */
      name: string
      kind: 'element'
      element: Element
      bonusPercent: Int /* mín 1, máx 100 */
      materials: Array<MaterialRequirement>
    }
  | {
      id: string /* mínimo 1 caracteres */
      name: string
      kind: 'effect'
      effects: Array<Effect>
      abilities: Array<Ability>
      materials: Array<MaterialRequirement>
    }

type ModifierValues = {
  attack: Int /* mín 0 */
  defense: Int /* mín 0 */
  accuracy: Int /* mín 0 */
  evasion: Int /* mín 0 */
  celerity: Int /* mín 0 */
  piercing: Int /* mín 0 */
  reflection: Int /* mín 0 */
}

type ZoneCard = {
  type: 'zone'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  zoneType: ZoneType
  location: string
  connectionArrows: Int /* mín 1, máx 4 */
  arrowLayout: 'straight' | 'corner' | null
  zoneActions: Array<ZoneAction>
  questDeck?: Array<string>
  effects: Array<ZoneEffect>
  market?: { stock: Array<string>; singles: boolean; mounts?: Array<string> } | null
  blacksmith?: { enchantments: Array<BlacksmithEnchantment> } | null
}

type AttributeCard = {
  type: 'attribute'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  attributeKind: 'basic' | 'synergy' | 'enhanced'
  attributeArt?: 'standard' | 'exclusive'
  attributes: Array<Attribute> /* mín 1 */
  effects: Array<Effect>
  priceMultiplier?: number /* mín 0.8, máx 1.5 */
}

type EquipmentCard = {
  type: 'equipment'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  slot: EquipmentSlot
  tags: Array<string>
  modifiers: Array<{ modifier: Modifier; value: number }>
  peakRequirement: number | null
  classRestriction: Array<PlayerClass>
  blocksShield: boolean
  abilities: Array<Ability>
  effects: Array<Effect>
  refinement: { maxLevel: Int /* mín 1, máx 10 */; materials: Array<MaterialRequirement> } | null
  enchantment: {
    slots: Array<{ kind: 'element' | 'effect'; minRefinement: Int /* mín 0, máx 10 */ }> /* mín 1 */
  } | null
  priceMultiplier: number /* mín 0.8, máx 1.5 */
  scavengeTool: string | null
}

type ItemCard = {
  type: 'item'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  completionItem?: boolean
  itemCategory: ItemCategory
  tags: Array<string>
  effects: Array<Effect>
  toolKind: string | null
  scavengeZoneTypes: Array<ZoneType>
  scavengeTool: string | null
  priceMultiplier?: number /* mín 0.8, máx 1.5 */
  stockPrice?: Int /* mín 1 */ | null
  stockQuantity?: Int /* mín 1 */
  boosterCollectionId?: string | null
  recipe?: {
    equipmentId: string /* mínimo 1 caracteres */
    materials: Array<MaterialRequirement>
    gold: Int /* mín 0 */
    consumed: boolean
  } | null
}

type ExecutableRandomEventCard = {
  type: 'randomEvent'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  flavorText: string | null
  noEscape: boolean
} & RandomEventRules

type RandomEventCard =
  | ExecutableRandomEventCard
  | {
      type: 'randomEvent'
      id: string
      collectionId: string
      artAssetId?: string | null
      imageUrl?: string | null
      title: string
      flavorText: string | null
      requirements: Array<RuleText> /* mín 1 */
      goodOutcome: RuleText
      badOutcome: RuleText
      noEscape: boolean
      escapeThreshold?: never
    }

type Enemy = {
  name: string
  flavorText: string | null
  count: Int /* mín 1 */
  enemyTypes: Array<EnemyType> /* mín 1 */
  creature: string
  enemyCategory: EnemyCategory
  element: Element | null
  health: Int /* mín 1 */
  modifiers: ModifierValues
  vigor: number | null
  abilities: Array<Ability>
  behavior: EnemyBehavior
  combatRules?: {
    abilityUsesPerTurn?: Int
    abilityPriority?: EnemyAbilityPriorities
    preferredAbilityIds?: Array<string>
  }
}

type CombatEventCard = {
  type: 'combatEvent'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  flavorText: string | null
  enemies: Array<Enemy> /* mín 1 */
  goodOutcome: EventOutcome | { text: string }
  badOutcome: EventOutcome | { text: string }
  escapeThreshold?: Int /* mín 0, máx 20 */ | null
  noEscape: boolean
}

type FinalBoss = {
  enemies: Array<Enemy> /* mín 1 */
  escapeThreshold?: Int /* mín 0, máx 20 */ | null
  title: string
  flavorText: string | null
  noEscape: boolean
}

type DimensionCompletion = {
  zoneTitle: string
  requirement: Array<{ cardId: string; count: Int /* mín 1 */ }> /* mín 1 */
  grandPrize: { cards: Array<{ cardId: string; copies: Int /* mín 1 */ }>; gold: Int /* mín 0 */ }
  finalBoss: FinalBoss | null
}

type DimensionCard = {
  type: 'dimension'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  releaseOrder: Int /* mín 1 */
  extendedCollectionIds?: Array<string>
  reprintCollectionIds?: Array<string>
  completion?: DimensionCompletion | null
  arrivalZoneTitle: string | null
  effects: Array<ZoneEffect>
  rewardDecks: Array<{
    zoneType: ZoneType
    cards: Array<{ cardId: string; copies: Int /* mín 1 */ }> /* mín 1 */
  }>
  eventDecks?: Array<{
    zoneType: ZoneType
    cards: Array<{ cardId: string; copies: Int /* mín 1 */ }> /* mín 1 */
  }>
}

type ZoneQuestCard = {
  type: 'zoneQuest'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  summary: string
  stages: Array<
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'interaction'
      }
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'objectives'
        randomEventSuccesses: Int /* mín 0 */
        combatVictories: Int /* mín 0 */
      }
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'randomEvent'
        eventCardId: string
      }
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'combatEvent'
        combat: {
          enemies: Array<Enemy> /* mín 1 */
          goodOutcome: EventOutcome | { text: string }
          badOutcome: EventOutcome | { text: string }
          noEscape: boolean
          escapeThreshold?: Int /* mín 0, máx 20 */ | null
        }
      }
  > /* mín 1 */
  rewards: Array<
    | {
        type: 'effect'
        effect: {
          text: string
          activation: Array<Activation>
          duration: Duration
          mark: 'buff' | 'debuff' | null
        }
      }
    | { type: 'drawRewards'; count: Int /* mín 1 */ }
    | { type: 'searchReward'; cardId: string }
    | { cardId: string; copies: Int /* mín 1 */; type: 'grantReward' }
  >
}

type MountCard = {
  type: 'mount'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  mountTypes: Array<EnemyType> /* mín 1 */
  creature: string
  effects: Array<Effect>
  abilities: Array<Ability>
}

type Card =
  | ZoneCard
  | AttributeCard
  | EquipmentCard
  | ItemCard
  | RandomEventCard
  | CombatEventCard
  | DimensionCard
  | ZoneQuestCard
  | MountCard

type ClassDefinition = {
  specializations?: Array<{
    id: string
    name: string
    additionalAttributes: Array<Attribute> /* máx 2 */
    reinforcedAttributes: Array<Attribute>
    effects: Array<Effect>
  }>
  playerClass: PlayerClass
  collectionId: string
  name: string
  essentialAttributes: Array<Attribute> /* mín 1, máx 2 */
  baseModifiers: ModifierValues
  starterDeck: Array<{ cardId: string; copies: Int /* mín 1 */ }>
}

type ContentStatus = 'draft' | 'published'

type EditorCard = { status: ContentStatus; card: Card }

type EditorClass = { status: ContentStatus; classDefinition: ClassDefinition }

type AssetFile = { id: string; contentType: 'image/png' | 'image/jpeg' | 'image/webp'; base64: string }

type CollectionExport = {
  formatVersion: 1 | 2
  collection: { id: string; name: string; description: string }
  cards: Array<EditorCard>
  classes?: Array<EditorClass>
  assets?: Array<AssetFile>
}
```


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
