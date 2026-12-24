import type { zoneActionLabels } from './labels'

export const zoneActionHelp: Record<keyof typeof zoneActionLabels, string> = {
  move: 'Ação universal. Na partida, as travessias disponíveis e a autorização da API determinam quando é possível movimentar.',
  recover: 'Permite recuperar recursos do personagem.',
  prepare: 'Permite organizar e usar os recursos do personagem.',
  adjustDeck: 'Permite alterar a composição do deck.',
  negotiate: 'Permite negociar com outro integrante do grupo.',
  abandonQuest:
    'Disponível em qualquer zona, na própria vez, fora de combate, para quem tem uma missão em aberto.',
  artificerWorkshop:
    'Dá acesso aos serviços da Oficina quando Artífice está ativo.',
  startEvent: 'Revela um evento do deck da zona. Toda zona oferece esta ação.',
  scavenge: 'Permite procurar recursos na zona.',
  useVault: 'Dá acesso ao cofre. Obrigatória em zona Urbana.',
  takeQuest: 'Disponível conforme as missões oferecidas pelo deck da zona.',
  continueQuest:
    'Disponível na zona indicada pela etapa de uma missão em aberto.',
  finishQuest:
    'Disponível ao cumprir os requisitos na zona indicada pela missão. Provação e mentor podem ser finalizadas em qualquer zona Urbana ou Habitada.',
  takeTrialQuest:
    'Disponível em qualquer zona Urbana ou Habitada quando o jogador cumpre os requisitos da provação.',
  completeDimension:
    'Permite concluir a dimensão quando o requisito é cumprido.',
  visitBlacksmith: 'Abre os serviços do Ferreiro configurado na zona.',
  visitMarket: 'Abre o Mercado configurado na zona.',
  trainWithMentor:
    'Dá acesso à missão do mentor. Obrigatória em zonas Urbanas e Habitadas.',
  saveRespawnPoint:
    'Define onde o personagem volta após cair. Exclusiva e obrigatória em zona Urbana.',
}

export const zoneActionExamples: Record<keyof typeof zoneActionLabels, string> =
  {
    move: 'Segue por uma travessia aberta até uma zona vizinha.',
    recover: 'Recupera Vida e Vigor e escolhe comprar cartas.',
    prepare: 'Equipa uma arma que estava no inventário.',
    adjustDeck: 'Troca uma carta da build por uma da pasta de TCG.',
    negotiate: 'Propõe trocar um item com outro integrante na mesma zona.',
    abandonQuest: 'Encerra uma missão em aberto que decidiu deixar.',
    artificerWorkshop: 'Usa a Oficina para consertar um equipamento.',
    startEvent: 'Revela um encontro do deck desta zona.',
    scavenge: 'Usa uma picareta para procurar recursos.',
    useVault: 'Deposita ouro no cofre.',
    takeQuest: 'Aceita uma missão oferecida nesta zona.',
    continueQuest: 'Avança a missão ao chegar à zona da próxima etapa.',
    finishQuest: 'Entrega a missão na zona indicada após cumprir seu objetivo.',
    takeTrialQuest:
      'Aceita a provação em uma zona Habitada ao cumprir os requisitos.',
    completeDimension:
      'Aciona a conclusão após cumprir o objetivo da dimensão.',
    visitBlacksmith: 'Leva um equipamento ao Ferreiro para conserto.',
    visitMarket: 'Compra um item do estoque do Mercado.',
    trainWithMentor: 'Acessa a missão oferecida pelo mentor.',
    saveRespawnPoint:
      'Define esta zona Urbana como local de retorno após cair.',
  }
