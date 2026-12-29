# Pacote de pedidos ao backend — revisão de voz de 2026-12-29

> **Situação:** rascunho para revisão do autor. Nada aqui está acordado, e nenhum documento oficial mudou.
> Depois da aprovação, a regra vai para o README, os formatos para o CONTRATO, as FEATs para o ROADMAP e os textos para o CONTEUDO-CLASSES. Os números de FEAT são sugestões.

## 1. Resumo

| Pedido | Tarefa do frontend | O que muda | Falta o autor aprovar |
| --- | --- | --- | --- |
| A. Recusa do Reforço | T-409 | Diagnóstico, sem formato novo | — |
| B. Técnica no combate (FEAT-56) | T-386 | Regra 8.9 e formato | Texto da regra (§3) |
| C. Cartas do descarte (FEAT-57) | T-394 | Um campo novo | — |
| D. Grupo sem a trava cumprida (aditivo FEAT-39) | T-396 | Uma recusa deixa de existir | — |
| E. Avisos da vez dos outros (FEAT-58) | T-405 | Três acontecimentos novos | Texto de Recuperar sem cura |
| F. Inimigo que impede o Reforço (FEAT-59) | T-412 | Regra, formato e conteúdo | Regra, nome e inimigos (§7) |
| G. Travas e textos das classes (aditivo FEAT-39) | T-413 | Um campo novo e conteúdo | Os 60 textos (§9) |

**Ordem sugerida no backend:** A, D, C, B, G, F, E.

**Ordem de entrega que não pode ser trocada:** nos pedidos B e E, o frontend precisa estar pronto antes de o backend atualizado entrar em uso. Em E, um cliente antigo recusa a resposta inteira ao receber um tipo desconhecido. Em B, a retirada de campos pode ter o mesmo resultado. Nos demais, os campos novos podem chegar antes.

## 2. Pedido A — Recusa do Reforço de ataque

**Relato:** numa partida comum, qualquer carta oferecida para o Reforço é recusada com "Esta ação não é permitida agora.".

**O que se sabe pela leitura do frontend:**

- A tela só oferece cartas de `boostableCards`, e envia `combatId`, `turnId` e as cópias do estado mais recente do grupo.
- Durante a apresentação dos golpes, o menu não abre. Quando o estado do combate muda, o menu aberto fecha. Um pedido com turno antigo é, portanto, pouco provável.
- A tela mostra só `message` e descarta `details.reason`, na prévia e no ataque. Por isso o motivo não apareceu. Esse defeito é do frontend e será corrigido na T-409.

**O que não se sabe:** o motivo recebido. A falha não foi reproduzida.

**Pedido:** reproduzir numa partida comum, com a coleção `base` e ajudantes de IA, e devolver o corpo do pedido, a resposta com `details.reason` e o estado do combate. A validação da FEAT-52 usou só grupos solo com conteúdo de teste. Diferenças a comparar: ajudantes no combate, classe diferente do Guerreiro, primeiro turno e efeito usado antes do ataque.

**Pronto quando:** toda carta de `boostableCards` é aceita na prévia e no ataque enquanto o turno não muda, nas 12 classes, com e sem ajudantes.

## 3. Pedido B — Técnica de classe no combate (FEAT-56)

### Regra proposta (README 8.9, itens 3 e 5)

> 3. **Quando:** na própria vez, fora de combate ou durante o encontro de um evento aleatório, e, em combate, no próprio turno, antes do primeiro ataque. Cada classe ativa pode usar a sua Técnica **uma vez** até a próxima vez do jogador. Entrar em evento ou combate e mudar de ciclo não renovam o uso. Não gasta ponto de ação nem ataque. As cartas descartadas são custo e não são repostas ([14.4](../README.md#144-reposição-de-cartas)).
> 5. *(só a última frase muda)* O limite é de cada classe, não do jogador: duas classes com o mesmo atributo têm usos separados.

### Formato

```ts
type CombatAction =
  // … atuais …
  | { type: 'useClassTechnique'; combatId: string; turnId: string
      playerClass: PlayerClass; discardCopyIds: string[] }
```

- `classTechniques[]` não muda de forma. `available` e `unavailableReason` passam a valer por classe e também no combate.
- Fora do combate, continua a operação `useClassTechnique` do Preparar.
- Saem `techniqueUsesPerTurn` da configuração do laboratório e `usesPerTurn` de `ClassDefinition.techniques`: o limite é fixo. O frontend passa a aceitar a ausência antes da troca.
- Depois do uso, a resposta traz mão, Vigor e `boostableCards` atualizados. O turno e a fase de preparação continuam. `combatUpdates` vem vazio.
- **Recusas:** as da FEAT-53, precedidas por `staleCombat` e `staleCombatTurn`. Depois do primeiro ataque, `techniqueUnavailable` com o motivo "A preparação deste turno já acabou.".
- **Saves antigos:** o contador atual não diz qual classe usou a Técnica. Se ele indicar uso, todas as classes ficam usadas até a próxima vez do jogador.

### Cenários

1. Duas classes ativas com o mesmo atributo: usar a primeira → ela fica com `available: false`, e a segunda continua `true`.
2. Usar no mapa e entrar em combate → a mesma classe continua indisponível no combate.
3. Turno do jogador, Pico 10, Vigor 10, mão de 7: usar → mão com 6, descarte +2, Vigor 9, mesmo `turnId`, e o ataque continua disponível.
4. Se a carta buscada servir para o Reforço, ela aparece em `boostableCards` na mesma resposta.
5. Depois do primeiro ataque → `409` `techniqueUnavailable`, sem gastar nada.
6. Mudar de ciclo não renova. Na próxima vez do jogador, volta a `true`.
7. Combate na vez de outro participante: vale o uso que restou desde a última vez do jogador.

## 4. Pedido C — Cartas do descarte (FEAT-57)

```ts
interface PlayerState {
  // … campos atuais …
  /** Da carta que entrou primeiro à que entrou por último. `null` nos demais membros. */
  attributeDiscardPile: { copyId: string; cardId: string }[] | null
}
```

- Só o jogador local recebe a lista. Ajudantes de IA recebem `null`. O conteúdo e a ordem do **deck** continuam sem trafegar.
- O tamanho da lista é sempre igual a `attributeDiscardPileCount`.
- Cartas descartadas juntas entram na ordem em que foram gastas.
- Cópias iguais aparecem uma vez por cópia, com `copyId` distinto.
- Se o save não guarda a ordem de entrada, usar a ordem gravada, sem inventar outra.

**Cenários**

1. Descartar Força e depois Destreza → a lista termina em Destreza.
2. Duas Forças iguais → duas entradas com `copyId` diferentes.
3. Recuperar com `shuffleDiscard` → lista `[]` e contagem 0.
4. Um efeito que tira uma carta do meio → as outras mantêm a ordem.
5. Encerrar e reabrir a sessão → mesma lista, na mesma ordem.

## 5. Pedido D — Grupo sem a trava cumprida (aditivo FEAT-39)

O README 8.2 já permite. A recusa atual contradiz a regra.

- `deckLockNotMet` sai de `BuildCheck.issues` e das recusas de `build` no `POST /parties`.
- `BuildCheck.deckLockMet` e `lockMinimums` continuam iguais.
- O grupo começa com a classe inativa: sem os efeitos, os modificadores base, a Técnica e as habilidades restritas a ela.

**Cenários**

1. Guerreiro com 60 cartas e nenhuma Força nem Resistência: `build-check` → `issues: []`, `deckLockMet: false`.
2. `POST /parties` com essa build → `201`, `playerClasses[0].deckLockMet: false`, `boostableCards: []` em combate e Técnica com `available: false`.
3. Fechar e reabrir a sessão → igual.
4. Com 59 cartas → continua `deckTooSmall`.

## 6. Pedido E — Avisos da vez dos outros (FEAT-58)

```ts
type DomainEvent = /* cabeçalho atual */ & (
  // … atuais …
  | { type: 'marketVisited'; payload: { zoneId: string } }
  | { type: 'blacksmithVisited'; payload: { zoneId: string } }
  | { type: 'recovered'; payload: { zoneId: string; healed: boolean } }
)
```

- Um acontecimento por ação concluída, na ordem em que ela ocorreu na vez. Ação recusada não gera nenhum.
- Sem compras, vendas, refinos, quantidades nem preços.
- `healed` diz se a vida aumentou.
- **A confirmar pelo backend:** quais dessas três ações os ajudantes de IA fazem hoje.

**Textos na tela:** "{jogador} entrou no mercado", "{jogador} entrou no ferreiro" e "{jogador} recuperou vida". Com `healed: false`, a proposta é "{jogador} usou Recuperar".

**Cenários**

1. Ajudante compra duas cartas numa ida ao mercado → um `marketVisited`.
2. Ajudante ferido usa Recuperar → `recovered` com `healed: true`. Com a vida cheia → `false`.
3. Reenviar o pedido com a mesma chave → os mesmos acontecimentos, com os mesmos `id`.

## 7. Pedido F — Inimigo que impede o Reforço (FEAT-59)

### Regra proposta

- **README 13.3, Interação de regra:** "impeça que os ataques contra este inimigo recebam Reforço (só inimigos, [17.5](../README.md#175-habilidades-exclusivas-de-inimigos))".
- **README 17.5:** a pool exclusiva também traz habilidades passivas que impedem o Reforço contra quem as tem.
- **README 19.3:** "Alguns inimigos impedem o Reforço nos ataques contra eles. O ataque básico comum continua possível, e os outros inimigos do combate não são afetados."

**Nome sugerido:** **Presença Opressora**. Alternativas: "Couraça de Pavor" e "Olhar Paralisante". A última sugere perda de turno, que não é o efeito.

**Texto sugerido:** "Enquanto este inimigo estiver vivo, os ataques contra ele não podem receber Reforço."

### Formato

```ts
// Activation ganha. Só em habilidade passiva com `holder: 'enemy'`.
  | { kind: 'forbidAttackBoost' }

interface CombatState {
  // … atuais …
  /** Alvos de `attackTargetIds` que aceitam Reforço agora. */
  boostTargetIds: string[]
}

interface AttackBoostPreviewRequest {
  // … atuais …
  /** Ausente = como hoje. */
  targetId?: string
}
```

- Recusa nova: `409` `ACTION_NOT_ALLOWED` com `boostForbidden`, no ataque e na prévia, sem gastar carta nem ataque.
- O efeito é oculto como as outras habilidades, até ser revelado (README 18.1). `unavailableOptions` **não** cita a restrição: descobri-la faz parte do desafio.
- Usar o efeito fora de uma habilidade passiva de inimigo → `400` `CONTENT_INVALID`.

### Conteúdo

Só chefes e alguns inimigos da categoria Elite. **Nenhum Comum.** O frontend não tem acesso ao catálogo real agora, então o backend propõe uma lista de quatro a seis inimigos, com nome, categoria e motivo, conferida com a calibragem da FEAT-54. O autor aprova antes da gravação.

### Cenários

1. `E1` com o efeito e `E2` sem → `boostTargetIds: [E2]`.
2. Atacar `E1` sem Reforço → `200`.
3. Atacar `E1` com `boostCopyIds` → `409` `boostForbidden`; mão, ataque e turno iguais.
4. Só `E1` vivo → `boostTargetIds: []`.
5. Revelar as habilidades de `E1` → `revealedInfo` traz `abilities`, e a carta mostra o efeito.
6. Pôr o efeito numa habilidade de jogador ou num equipamento → `400` `CONTENT_INVALID`.

## 8. Pedido G — Travas e textos das classes (aditivo FEAT-39)

### Formato

```ts
interface ClassDefinition {
  // … atuais …
  /** Trava da classe, com os valores da configuração em vigor. */
  lockMinimums: Partial<Record<Attribute, number>>
}
interface SpecializationDefinition {
  // … atuais …
  /** Trava completa: a da classe, o reforço e os adicionais, já somados. */
  lockMinimums: Partial<Record<Attribute, number>>
}
```

**Cenários**, com os valores padrão:

1. Guerreiro → `{ strength: 10, endurance: 10 }`. Ladino → `{ dexterity: 18 }`.
2. Bárbaro → `{ strength: 14, endurance: 14, spirit: 6 }`.
3. Assassino → `{ dexterity: 22, intelligence: 6, luck: 6 }`.
4. Mudar no laboratório o mínimo de dois essenciais para 12 → Guerreiro com 12 e 12, e Bárbaro com 16 e 16.

### Conteúdo

1. **Levantamento primeiro:** o backend informa quais efeitos de classe e das 48 especializações funcionam hoje. No último registro do contrato, todas as especializações de fábrica têm `effects: []`.
2. Especialização sem efeito em funcionamento fica com `description: null`. A tela mostra só o nome, a trava e os ícones. O texto da §9 fica guardado para quando o efeito existir.
3. **Banco existente:** trocar a `description` só quando ela for idêntica ao texto de fábrica anterior. Texto editado pelo autor fica como está.

**Cenário:** `mage` editada no Editor e `warrior` com o texto de fábrica → depois da atualização, só `warrior` muda.

## 9. Textos para aprovação do autor

### Classes

Partem dos modificadores base do README 8.7. A Oficina do Artífice já funciona. Nenhum texto promete efeito de classe ainda não confirmado.

| Classe | Texto proposto |
| --- | --- |
| Guerreiro | Tem a maior Defesa e um dos maiores Ataques, mas é a classe mais lenta. |
| Mago | Tem a maior Perfuração e boa Precisão, mas o Ataque e a Defesa são baixos. |
| Ladino | É uma das classes mais rápidas e desvia bem, mas aguenta poucos golpes. |
| Clérigo | Tem boa Defesa e devolve parte do dano, mas ataca fraco e é um pouco lento. |
| Patrulheiro | É a classe que menos erra ataques, mas tem pouca Defesa. |
| Druida | Tem boa Defesa e Esquiva equilibrada, mas é a classe que mais erra ataques. |
| Monge | É quem mais desvia e está entre os mais rápidos, mas tem Ataque e Defesa baixos. |
| Bardo | É rápido e desvia bem, mas ataca fraco. |
| Alquimista | Não tem grandes fraquezas e perfura um pouco a Defesa, mas ataca fraco. |
| Artífice | Tem boa Defesa e conserta, refina e cria equipamentos fora do ferreiro, mas erra mais ataques. |
| Bruxo | É quem mais devolve dano ao inimigo, mas desvia pouco e tem pouca Defesa. |
| Feiticeiro | Tem um dos maiores Ataques, mas é frágil. |

### Especializações

Partem do README 8.8. **Cada texto só entra no jogo quando o efeito funcionar.**

| Classe | Especialização | Texto proposto |
| --- | --- | --- |
| Guerreiro | Cavaleiro | Dá Defesa extra a você e aos aliados no mesmo combate. |
| Guerreiro | Bárbaro | Quanto menos vida, maior o Ataque. |
| Guerreiro | Espadachim | Com espada, ganha Precisão e compra cartas ao atacar. |
| Guerreiro | Gladiador | Ganha Ataque a cada ciclo de combate. |
| Mago | Necromante | Restaura Vigor ao derrotar inimigos e é mais forte contra Mortos-vivos. |
| Mago | Ilusionista | Reduz a Precisão dos inimigos e facilita a fuga. |
| Mago | Invocador | Habilidades Canalizadas precisam de uma carga a menos. |
| Mago | Elementalista | Ganha um bônus maior ao explorar a fraqueza elemental do inimigo. |
| Ladino | Ladrão | Paga menos no mercado e pode ganhar uma recompensa extra ao vencer combates. |
| Ladino | Assassino | Causa dano extra no primeiro ataque do combate, se agir antes do alvo. |
| Ladino | Espião | Vê a próxima carta de evento e pode mandá-la para o fundo do deck. |
| Ladino | Trapaceiro | Algumas vezes, rola o D20 duas vezes e escolhe o resultado. |
| Clérigo | Sacerdote | Cura mais, tanto a si quanto os aliados na mesma zona. |
| Clérigo | Exorcista | Causa dano extra a Espíritos, Demônios e Mortos-vivos. |
| Clérigo | Inquisidor | Anula efeitos e buffs dos inimigos. |
| Clérigo | Oráculo | Vê e reordena as próximas cartas do próprio deck. |
| Patrulheiro | Caçador | É mais forte contra Feras e inimigos com pouca vida. |
| Patrulheiro | Arqueiro | Habilidades de Projétil são mais fortes e gastam menos munição. |
| Patrulheiro | Explorador | Ignora efeitos negativos ao entrar numa zona. |
| Patrulheiro | Rastreador | Ganha Precisão e Celeridade no primeiro combate depois de se mover. |
| Druida | Metamorfo | Ganha um bônus diferente conforme o tipo de zona. |
| Druida | Guardião | Dá Defesa extra a você e aos aliados fora de zonas Urbanas, Fortificadas e Industriais. |
| Druida | Xamã | Restaura Vigor ao entrar em certas zonas, como as Religiosas, e fortalece habilidades Espirituais. |
| Druida | Naturalista | Vasculha melhor e fortalece consumíveis de ervas. |
| Monge | Mestre Marcial | Ganha Ataque ao lutar sem arma. |
| Monge | Asceta | Ganha um bônus com a mão vazia ou o inventário quase vazio. |
| Monge | Mestre das Sombras | Desvia mais e foge com mais facilidade. |
| Monge | Punho Elemental | Habilidades elementais de manoplas e garras custam menos e causam mais dano. |
| Bardo | Menestrel | Aumenta o Ataque e a Celeridade dos aliados no combate. |
| Bardo | Trovador | Quando usa Recuperar, os aliados na mesma zona também restauram Vigor. |
| Bardo | Diplomata | Paga menos no mercado, negocia melhor e usa Carisma em alguns requisitos de evento. |
| Bardo | Artista | Rola um D20 para receber um bônus forte e aleatório. |
| Alquimista | Transmutador | Transforma materiais em outros materiais. |
| Alquimista | Toxicologista | Envenena inimigos, que perdem vida ao longo do combate. |
| Alquimista | Bombardeiro | Bombas e outros consumíveis de dano em Área são mais fortes. |
| Alquimista | Farmacêutico | Poções curam mais e podem ser usadas em aliados. |
| Artífice | Engenhoqueiro | Ferramentas duram mais. |
| Artífice | Inventor | Gasta menos materiais ao criar. |
| Artífice | Construtor | Armaduras e escudos refinados dão mais Defesa. |
| Artífice | Ferreiro Arcano | Pode pôr um encantamento além do limite nos próprios equipamentos. |
| Bruxo | Demonologista | Ganha Ataque ao pagar custos com vida. |
| Bruxo | Ocultista | Maldições nos inimigos são mais fortes e duram mais. |
| Bruxo | Pactário | Recebe um bônus grande agora e paga depois com vida ou Pico. |
| Bruxo | Abissalista | Usa Sanidade no lugar de qualquer atributo em custos e fortalece habilidades Cósmicas. |
| Feiticeiro | Dracônico | Tem mais vida e fortalece habilidades Dracônicas. |
| Feiticeiro | Elemental | Uma vez por combate, troca o elemento de uma habilidade. |
| Feiticeiro | Celestial | Habilidades Celestiais também curam você ao causar dano. |
| Feiticeiro | Trevoso | Com pouca vida, causa mais dano com habilidades Obscuras. |

## 10. O que o autor precisa responder

1. A regra do pedido B (§3) está certa?
2. A regra e o nome do pedido F (§7) estão aprovados?
3. Os 60 textos (§9) estão aprovados? Quais mudam?
4. "{jogador} usou Recuperar" serve quando a vida já estava cheia?

A lista de inimigos do pedido F vem do backend e será aprovada depois.
