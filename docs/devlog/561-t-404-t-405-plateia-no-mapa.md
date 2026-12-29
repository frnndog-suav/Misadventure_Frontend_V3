# 561 — T-404 e T-405 — Assistir à vez dos outros pelo mapa

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.217 · README B.35 · Item 17 da revisão de voz · Tarefas abertas

O autor quer assistir à vez dos outros jogadores pelo mapa, como plateia, em vez da página de texto atual. Os critérios estão na [T-404](../SPEC-FRONTEND.md#critérios-da-t-404) e na [T-405](../SPEC-FRONTEND.md#critérios-da-t-405).

## Decisões aprovadas pelo autor

- Na vez de outro jogador, a tela fica no mapa, com a câmera travada em quem joga.
- Quem assiste não age, mas pode consultar informações, como ampliar uma carta com o botão direito.
- Convites de negociação e de combate são a exceção: podem ser aceitos ou recusados.
- As telas de evento e combate dos outros não aparecem. Cada um gera dois avisos, o começo e o resultado, sem detalhes.
- Mercado, ferreiro e recuperação geram um aviso genérico: "{jogador} entrou no mercado", "{jogador} entrou no ferreiro", "{jogador} recuperou vida". Ficam para uma segunda etapa.
- Os avisos de interação são só para quem assiste. Quem está jogando não os recebe.
- "Pular" e a velocidade (normal ou o dobro) só existem com ajudantes de IA, nunca com outros humanos.
- A regra do README 11.4 mudou para refletir isso (B.35), também para o multiplayer futuro.

Rejeitado: a câmera parar de seguir quando quem assiste arrasta o mapa.

Sobre a própria vez, o autor aceitou as duas recomendações do agente:

- Recusas e erros continuam em toast, porque sem eles o jogador não sabe por que a ação falhou.
- A carta achada em Vasculhar passa a aparecer em outro lugar da tela antes de o aviso sair. O lugar será proposto na execução.

## Achados na leitura do código

- `PartySession.tsx` troca a tela inteira por `HelperPresentation` durante as vezes dos ajudantes. Ela mostra texto, "Passo {i} de {n}" e "Pular apresentação". O mapa só aparece em movimentos, sem o resto do HUD.
- Cada passo dura 1.500 ms.
- `PartyMap` recebe o estado final da partida. Só quem se move no passo é reposicionado, já no destino. Os outros ajudantes aparecem onde terminaram, mesmo que ainda não tenham andado na sequência.
- `domainEvents` cobre início e fim da vez, movimento, evento aleatório, negociação e combate. Não cobre mercado, ferreiro nem recuperação.
- Ao fim, `helperSummaries` gera um resumo por ajudante.

## Backend

- **T-404:** nenhuma dependência.
- **T-405:** exige acontecimentos novos em `domainEvents`, no contrato e no backend.
- O README mudou: o backend precisa da cópia nova.

Somente planejamento e documentação. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-404 and t-405 plan spectator view on other turns`
