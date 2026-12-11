import { elementSchema } from '../../api/catalog'
import {
  abilityTargetLabels,
  abilityTimingLabels,
  elementLabels,
} from '../../ui/labels'

export { abilityTimingLabels }

/**
 * Nomes e explicações das opções do modal de habilidade (REQ-231, D-121).
 * Textos do frontend, redigidos a partir do README 16 (elementos), 17.1 (campos
 * e momento de uso) e 17.4 (formas). Só descrevem; nenhum valor é calculado aqui.
 */

export const abilityFormChoices = [
  ['targeted', 'Direcionada'],
  ['projectile', 'Projétil'],
  ['area', 'Área'],
  ['continuous', 'Contínua'],
  ['channeled', 'Canalizada'],
  ['passive', 'Passiva'],
] as const

export const abilityTargetChoices = [
  ['self', abilityTargetLabels.self],
  ['opponent', abilityTargetLabels.opponent],
  ['ally', abilityTargetLabels.ally],
  ['allOpponents', abilityTargetLabels.allOpponents],
] as const

export const abilityTimingChoices = [
  ['combat', abilityTimingLabels.combat],
  ['outsideCombat', abilityTimingLabels.outsideCombat],
  ['both', abilityTimingLabels.both],
] as const

function labelsOf<T extends string>(
  choices: readonly (readonly [T, string])[],
): Record<T, string> {
  return Object.fromEntries(choices) as Record<T, string>
}

export const abilityFormLabels = labelsOf(abilityFormChoices)
export { abilityTargetLabels }

export const abilityOptionHelp = {
  form: {
    targeted:
      'Escolhe 1 alvo e rola acerto normalmente. Exemplo: um golpe de espada contra um inimigo (README 17.4).',
    projectile:
      'Escolhe 1 alvo e rola acerto com bônus de Precisão, mas um escudo do alvo reduz o dano. Exemplo: uma flecha (README 17.4).',
    area: 'Atinge todos os inimigos, sem rolar acerto, e o dano em cada alvo é reduzido. Exemplo: uma explosão. Costuma ter uma desvantagem ou ser Canalizada (README 17.4).',
    continuous:
      'Paga uma vez e fica ativa por um prazo, definido abaixo em “Duração da habilidade”. Exemplo: uma aura que dá Defesa. Só uma Contínua ativa por equipamento (README 17.4).',
    channeled:
      'Precisa ser carregada algumas vezes antes de disparar com um efeito muito forte; as cargas se perdem em certas situações. Informe as cargas e a forma de liberação abaixo (README 17.4).',
    passive:
      'Sem ativação manual: vale enquanto o equipamento estiver em uso e não conta como usar uma habilidade para gatilhos. Exemplo: um bônus permanente (README 17.4).',
  },
  target: {
    self: 'A habilidade afeta o próprio usuário, como uma cura ou um bônus. Exemplo: “Recupera 5 de vida” (README 17.1).',
    opponent:
      'A habilidade afeta um oponente escolhido. Exemplo: um golpe que causa dano (README 17.1 e 17.4).',
    ally: 'A habilidade afeta um aliado escolhido. Exemplo: uma cura em outro jogador (README 17.1).',
    allOpponents:
      'A habilidade afeta todos os oponentes de uma vez, como as habilidades de Área (README 17.4).',
  },
  timing: {
    combat:
      'Só pode ser usada no próprio turno de combate. A recarga conta em turnos de combate (README 17.1 e 17.2).',
    outsideCombat:
      'Só pode ser usada fora do combate: em Preparar, na antecipação ou no encontro de um evento aleatório. A recarga conta em vezes do usuário (README 17.1 e 17.2).',
    both: 'Pode ser usada no combate e fora dele, com a recarga contada conforme o momento (README 17.1 e 17.2).',
  },
  element: {
    '': 'Sem elemento: o resultado contra qualquer inimigo é sempre neutro (README 16.1).',
    ...Object.fromEntries(
      elementSchema.options.map((element) => [
        element,
        `Habilidade de ${elementLabels[element]}: a efetividade depende da relação entre este elemento e o do inimigo atingido, com vantagem aumentando e desvantagem reduzindo o dano final. Exemplo: Fogo contra Gélido tem vantagem (README 16.1 e 16.2).`,
      ]),
    ),
  } as Record<string, string>,
} as const
