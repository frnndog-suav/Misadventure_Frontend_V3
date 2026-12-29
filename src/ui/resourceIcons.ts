// Catálogo fechado dos ícones de recurso (REQ-249, D-126). Imagens do autor
// em src/assets/resources/ (originais em assets-src/resources/).
import actionPoints from '../assets/resources/action-points.webp'
import attributeDeck from '../assets/resources/attribute-deck.webp'
import gold from '../assets/resources/gold.webp'
import health from '../assets/resources/health.webp'
import moveBonus from '../assets/resources/move-bonus.webp'
import negative from '../assets/resources/negative.webp'
import peak from '../assets/resources/peak.webp'
import positive from '../assets/resources/positive.webp'
import vigor from '../assets/resources/vigor.webp'
import { termCatalog } from './terms'

export const resourceIds = [
  'gold',
  'health',
  'peak',
  'vigor',
  'actionPoints',
  'moveDistanceBonus',
  'attributeDeck',
] as const
export type ResourceId = (typeof resourceIds)[number]

/** As quatro partes do tooltip, escritas pelo autor (REQ-249, D-130). */
export type ResourceHelp = {
  whatIs: string
  whatItDoes: string
  example: string
  inGame: string
}

export type ResourceEntry = {
  name: string
  icon: string
  help: ResourceHelp
}

export const resourceCatalog = {
  gold: {
    name: 'Ouro',
    icon: gold,
    help: {
      whatIs:
        'O dinheiro do jogo. São moedas de ouro que ficam na bolsa e não ocupam slot.',
      whatItDoes:
        'Paga compras, serviços, expansões e custos de efeitos. Todo pagamento sai da bolsa, nunca do cofre.',
      example:
        'Você vende um tesouro no mercado e recebe ouro. Se a bolsa já estiver cheia, o que passar do limite é perdido.',
      inGame:
        'A bolsa comporta 300 moedas e o cofre 2.000. As duas capacidades podem ser expandidas no mercado.',
    },
  },
  health: {
    name: 'Vida',
    icon: health,
    help: {
      whatIs: 'Quanto dano você aguenta antes de cair.',
      whatItDoes:
        'Diminui com o dano de ataques e efeitos. Se chegar a 0, você é nocauteado.',
      example:
        'Com Defesa 4, um ataque de 10 tira 6 de vida. A ação Recuperar cura parte da vida máxima.',
      inGame:
        'A vida máxima cresce com o Pico. Quando o Pico cai, a vida atual pode cair junto. Quando o Pico sobe, a vida atual não sobe sozinha.',
    },
  },
  peak: {
    name: 'Pico',
    icon: peak,
    help: {
      whatIs:
        'A sua energia máxima. Ocupa o lugar do nível, que não existe neste jogo.',
      whatItDoes:
        'É o que mais pesa no cálculo de todos os modificadores e da vida máxima, e também é o teto do Vigor.',
      example: 'Vencer um combate aumenta o Pico. Fugir de um combate diminui.',
      inGame:
        'Muda com quase tudo o que acontece, como missões, eventos, combates, itens e efeitos.',
    },
  },
  vigor: {
    name: termCatalog.vigor.name,
    icon: vigor,
    help: {
      whatIs: 'A sua energia atual, que nunca passa do Pico.',
      whatItDoes:
        'É o custo padrão das habilidades e também pode pagar efeitos, recursos e a Técnica de classe.',
      example:
        'Com 55 de Vigor, uma habilidade que custa 20 deixa você com 35.',
      inGame:
        'O Vigor não volta sozinho, nem no começo de um combate. Ele só é restaurado por recursos, efeitos, habilidades e pela ação Recuperar.',
    },
  },
  actionPoints: {
    name: termCatalog.actionPoints.name,
    icon: actionPoints,
    help: {
      whatIs: 'O que você gasta para agir durante a sua vez.',
      whatItDoes:
        'Cada ação de zona custa pontos, inclusive Movimentar. As ações gratuitas não custam nada.',
      example:
        'Com 3 pontos, você pode ir ao Mercado, se Movimentar e iniciar um evento, em qualquer ordem.',
      inGame:
        'Você tem 3 por vez, e eles se renovam a cada vez. Você pode encerrar a vez sem gastar todos.',
    },
  },
  moveDistanceBonus: {
    name: 'Movimento extra',
    icon: moveBonus,
    help: {
      whatIs: 'Um aumento na distância que um único Movimentar alcança.',
      whatItDoes:
        'Permite avançar mais de uma zona conectada pagando só 1 ponto de ação.',
      example:
        'Com "ande até 2 zonas", você passa pela zona do meio e para na seguinte. Os efeitos "ao entrar nesta zona" da zona do meio são ativados.',
      inGame:
        'Vem de montarias e efeitos. Esses bônus não se somam: vale sempre o maior.',
    },
  },
  attributeDeck: {
    name: 'Baralho de atributos',
    icon: attributeDeck,
    help: {
      whatIs:
        'O seu deck pessoal de cartas de atributo, montado a partir da sua build.',
      whatItDoes:
        'É com ele que você compra cartas para a mão, resolve desafios, paga custos e reforça ataques.',
      example: 'Você começa a aventura com 7 cartas compradas do deck.',
      inGame:
        'Precisa ter pelo menos 60 cartas. Se acabar, você não perde a partida, mas fica difícil continuar sem recuperá-lo.',
    },
  },
} satisfies Record<ResourceId, ResourceEntry>

export const trendIcons = { positive, negative } as const
export type Trend = keyof typeof trendIcons

/**
 * Recurso de um requisito de evento (REQ-248): pagar ouro, gastar Vigor e os
 * mínimos de Pico ou Vigor. Os demais ficam sem ícone.
 */
export function requirementResource(requirement: object): ResourceId | null {
  if (!('kind' in requirement)) return null
  switch (requirement.kind) {
    case 'payGold':
      return 'gold'
    case 'spendVigor':
      return 'vigor'
    case 'minimum':
      return 'stat' in requirement &&
        (requirement.stat === 'peak' || requirement.stat === 'vigor')
        ? requirement.stat
        : null
    default:
      return null
  }
}
