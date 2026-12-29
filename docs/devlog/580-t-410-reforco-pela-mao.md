# 580 — Reforço pelas cartas da mão

2026-12-29 · T-410 · REQ-361, REQ-340 e REQ-339 · D-190 · SPEC-FRONTEND v2.233 · status: aguardando o teste do autor

## O que mudou

- **Menu do inimigo:** "Atacar" ataca direto. "Reforçar ataque" vem logo depois, só quando há carta válida.
- **Mão:** as cartas válidas acendem, e as outras ficam apagadas. Clique, Enter ou Espaço marcam e desmarcam.
- **Faixa:** no rodapé da arena, no lugar de "Ciclo", com "Ataque 6 → 10", "Atacar" e "Cancelar". O bônus e as combinações ficam na dica de "Reforço".
- **Arena:** com quatro ou mais aliados em 1280×720, o nome quebrava letra por letra. Agora fica embaixo do círculo.

## Decisões

- **A carta não amplia sozinha durante a escolha.** Vantagem: a faixa e o alvo ficam sempre à vista. Desvantagem: para ler a carta inteira é preciso o botão direito.
- **A faixa toma o lugar de "Ciclo" enquanto a escolha dura.** Vantagem: não cobre cartas, alvo nem botões. Desvantagem: o ciclo some nesse momento.
- O quadro antigo (`AttackBoost.tsx`) saiu. `CopyChoices` continua em uso pela Técnica.

## Como verificar

1. No combate, clique num inimigo e em "Reforçar ataque".
2. Marque e desmarque cartas e veja o Ataque mudar na faixa. Passe o ponteiro em "Reforço".
3. Use "Cancelar" ou Esc: nada é gasto.
4. Repita e use "Atacar" da faixa: as cartas vão para o descarte.
5. Use "Atacar" no menu: o ataque sai direto, sem gastar cartas.

## Problemas

Nos e2e com quatro processos, os primeiros testes às vezes encontram a tela em branco enquanto o servidor compila. Com dois processos, a arena passou inteira. O preparo só aquece a tela inicial.

## Checks

Tipos, lint, guarda, formatação e build; testes da arena e da partida; e2e da arena, da mão, do evento, da partida e do resumo.

## Falta

O teste do autor e o Reforço pela mão na API real.

## Commit

`feat/t-410 pick boost cards from the hand`
