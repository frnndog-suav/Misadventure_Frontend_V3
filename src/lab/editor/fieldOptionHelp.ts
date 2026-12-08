import type {
  EnemyBehavior,
  EnemyCategory,
  EquipmentSlot,
  ItemCategory,
  Rarity,
} from '../../api/vocabulary'

/**
 * Explicação da opção escolhida nos seletores dos formulários de carta
 * (REQ-205, D-98). Textos do frontend, redigidos a partir do README 24.3 e
 * 24.4 (raridade), 5.1 (slot), 5.2 (categoria do item), 18.3 (categoria do
 * inimigo) e 19.6 (comportamento). Não calculam nada.
 */
export const rarityHelp = {
  common:
    'A mais frequente nos boosters e a de menor preço base. Cada carta tem uma única raridade, definida aqui (README 24.3).',
  uncommon:
    'Um nível acima da Comum no preço base. Cada booster garante pelo menos uma carta Incomum ou melhor (README 24.3).',
  rare: 'Aparece menos nos boosters que as anteriores e custa mais no Mercado (README 24.3 e 24.4).',
  epic: 'Rara de achar nos boosters e de preço base alto (README 24.3 e 24.4).',
  legendary:
    'A mais rara nos boosters e a de maior preço base (README 24.3 e 24.4).',
} satisfies Record<Rarity, string>

export const itemCategoryHelp = {
  consumable:
    'Recupera vida, remove debuffs ou dá buffs. Usar um consumível é sempre uma ativação do jogador, e a carta usada vai para o limbo (README 5.2).',
  material:
    'Serve para fabricação, aprimoramento e outras atividades, como minérios, ervas e couros (README 5.2).',
  relic:
    'Objetos raros, mágicos ou extraordinários. Não se equipam: ficam no inventário (README 5.2).',
  tool: 'Executa atividades específicas, interage com o ambiente ou supera obstáculos, como picaretas e instrumentos (README 5.2).',
  treasure:
    'Representa valor econômico ou serve de recompensa. É vendido pelo valor impresso e nunca aparece em boosters, singles ou estoque (README 5.2 e 24.2).',
  document:
    'Carrega informações, registros ou conhecimento, como mapas, livros e contratos (README 5.2).',
  booster:
    'Pacote fechado de cartas novas, comprado no mercado ou recebido como recompensa. Escolha a coleção do booster abaixo (README 5.2 e 24.3).',
  special:
    'Relacionado a eventos, progressão ou situações específicas do jogo; pode ser qualquer coisa (README 5.2).',
} satisfies Record<ItemCategory, string>

export const slotHelp = {
  head: 'Cabeça: capacetes, tiaras mágicas, capuzes e coroas. O jogador usa 1 equipamento de cada categoria (README 5.1).',
  torso:
    'Tronco: peitorais de metal, cotas de malha, túnicas e corpetes de couro. O jogador usa 1 por categoria (README 5.1).',
  legs: 'Inferior: calças, grevas e saias de combate. O jogador usa 1 por categoria (README 5.1).',
  feet: 'Calçado: botas de ferro, sapatos leves e sandálias encantadas. O jogador usa 1 por categoria (README 5.1).',
  cape: 'Capa: capas e mantos. O jogador usa 1 por categoria (README 5.1).',
  weapon:
    'Arma: espadas, arcos, cajados, garras e focos mágicos. Quem usa manoplas ou garras não está sem arma. Algumas armas bloqueiam o escudo (README 5.1).',
  shield:
    'Escudo: leves, pesados, de corpo e especiais. Uma arma que bloqueia escudo deixa o jogador com um slot a menos (README 5.1).',
  accessory:
    'Acessório: cintos, anéis, colares e talismãs com efeito passivo (README 5.1).',
} satisfies Record<EquipmentSlot, string>

export const enemyCategoryHelp = {
  common:
    'Aparece no deck de eventos das zonas e é a maioria dos combates (README 18.3).',
  elite:
    'Aparece raro no deck de eventos; é mais forte e dá recompensa melhor (README 18.3).',
  boss: 'Aparece em missões ou como carta de Chefe no deck de eventos. Chefe de evento tem aparição única; o de missão é por jogador (README 18.3).',
} satisfies Record<EnemyCategory, string>

export const behaviorHelp = {
  aggressive:
    'Ataca o jogador de menor Defesa e usa a habilidade de maior Poder disponível (README 19.6).',
  defensive:
    'Ataca quem o atacou por último, senão o de menor Defesa, e prioriza buffs e habilidades contínuas (README 19.6).',
  support:
    'Prioriza curar ou dar buff num aliado ferido; sem aliado ferido ou habilidade de suporte, age como o Agressivo (README 19.6).',
  hunter:
    'Ataca o jogador com menor vida atual e usa a habilidade de maior Poder disponível (README 19.6).',
} satisfies Record<EnemyBehavior, string>
