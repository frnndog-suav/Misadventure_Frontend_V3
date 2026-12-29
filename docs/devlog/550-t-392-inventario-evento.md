# 550 — T-392, T-388 e T-390 — Mapa e painéis laterais

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.207 · Item 7 da revisão de voz · Tarefa aberta

O autor revisou os itens 3, 5 e 7. Esta decisão atualiza o planejamento dos registros [546](546-revisao-de-voz.md) e [548](548-t-390-painel-equipamentos.md). As três tarefas seguem abertas. O mapa sempre terá equipamentos à esquerda um pouco mais estreitos, os três controles sobre o mapa central e inventário mais compacto à direita. Sai o botão Inventário do mapa. Apenas Pasta TCG ocupa a faixa acima dos equipamentos.

Nas demais telas atuais e futuras, exibir cada lateral conforme a interação e liberar ao centro a coluna ausente. Manter posição e dimensões de referência dos painéis visíveis na mesma resolução, reservando a faixa quando houver equipamentos sem atalho. O inventário segue o mesmo padrão em modais pertinentes e eventos futuros como o desafio. Sete slots, incluindo vazios, ocupam quatro linhas de duas colunas, com uma única vaga na última.

## Base da proposta de medidas

- Em `src/index.css`, o mapa divide o espaço em 1fr e 3,2fr com mínimo esquerdo de 16rem. O evento usa laterais de 16vw e 14vw limitadas a 11–16rem e 10–15rem. A silhueta de equipamentos tem três colunas e quatro linhas, intervalos de 0,5rem e altura de slot limitada pela linha e por 1,4 vez a largura da coluna. A arte usa `cover`.
- Em `src/features/party/InventorySlots.css`, os nichos são quadrados, com colunas automáticas de no mínimo 8,5rem na grade geral e 3,75rem no evento. A arte usa `cover` e o ícone usa `contain`. Em `src/ui/CardFrame.css`, a carta inteira tem proporção 848:1264 e a arte de item usa `contain`. A proporção da moldura não determina a da imagem interna.
- Como ponto de partida em 1280 px, experimentar 240 / 792 / 192 px para esquerda, centro e direita, com margens de 16 px e dois intervalos de 12 px. Com raiz de 16 px, a esquerda fica 16 px (6,25%) abaixo do mínimo atual de 256 px. O centro ganha 16 px em relação à proposta inicial de 776 px.
- Nos equipamentos, três slots de 66 × 80 px com bordas incluídas ocupam 198 px de largura. Dois intervalos de 8 px, dois respiros de 12 px e duas bordas externas de 1 px completam os 240 px. No inventário, manter slots de 72 × 72 px. Com 1 px de borda e 4 px de respiro interno por lado, a arte dispõe de 56 × 70 px nos equipamentos e 62 × 62 px no inventário. Preservar a proporção de cada imagem, sem cortes. Avaliar as alturas de quatro linhas (344 e 312 px com intervalos), descontando do espaço disponível os títulos, controles, bordas e respiros. A avaliação visual fica para a execução.

Os [critérios da T-392](../SPEC-FRONTEND.md#critérios-da-t-392) definem a mesma largura e altura máxima de referência por resolução de tela. O inventário cresce naturalmente até perto da borda inferior do painel de resolução. Onde esse painel estiver ausente, inclusive no modal, usar as dimensões da tela de evento respeitando o espaço disponível. Somente o excesso gera rolagem vertical interna, sem deslocar o restante da tela.

Na execução, retomar a T-207 e o REQ-210, identificar os estilos compartilhados da grade e comparar o encaixe exato com uma linha excedente nas resoluções suportadas. Coordenar com a [T-390](548-t-390-painel-equipamentos.md) a avaliação de espaçamento e alinhamento entre equipamentos, resolução e inventário para facilitar o uso sem sobreposições nem saltos.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.
