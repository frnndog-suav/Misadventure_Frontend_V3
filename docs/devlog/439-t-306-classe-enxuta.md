# 439 — T-306 — Classe enxuta no Novo jogo e modal do avatar mais largo

2026-12-21 · FEAT-39 · REQ-288 · D-159 · concluída com MSW

Pedido do autor sobre a etapa Classe e o modal "Avatar". Respostas do autor: o parágrafo de mecânicas é a `description` existente; a afinidade da especialização mostra reforçados e adicionais com rótulo; especialização como parágrafo sem cartão e sem ambientação; modal com 4 colunas e até 56rem.

Em `NewGameClass.tsx`, "Introdução" e "Outras afinidades" saíram. A `description` fica logo abaixo do nome, sem título. "Atributos principais" ganhou o `HelpBadge` com o tooltip da D-159 (README 8.5). Cada especialização virou `SpecializationEntry`: nome, descrição e as linhas "Reforça:" e "Adiciona:" (grupos de ícones com nome acessível; o rótulo sem atributos não aparece). Saíram `otherLevels`, o cartão de especialização e os estilos de `.new-game__affinities`. `affinity.ts` continua em uso pela Build e pelo Editor.

O modal do avatar recebe `backdropClassName="new-game__avatar-backdrop"`, e o CSS dá `inline-size: min(56rem, 92vw)` e 4 colunas (2 abaixo de 40rem).

Os testes novos falharam pelo motivo certo (sem o "?" e com o texto de ambientação ainda na tela). Depois passaram os 982 testes de `src/features/party` e `src/ui`, typecheck, ESLint, guarda de `src/` e Prettier, e os 18 e2e de `new-game.spec.ts` (Chromium, MSW), incluindo o modal com largura acima de 700 px e 4 colunas.

Sem mudança de contrato nem do MSW. A tela só mostra o parágrafo de mecânicas e os das especializações quando esses textos estão preenchidos no Editor (no print do autor, o Alquimista não tinha).

Commit sugerido: `feat/t-306 lean class step and wider avatar modal`
