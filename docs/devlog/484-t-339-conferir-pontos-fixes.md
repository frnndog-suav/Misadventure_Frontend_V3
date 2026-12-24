# 484 — T-339 — Conferir os pontos e apagar `FIXES/`

**Data:** 2026-12-24 · **Etapa:** T-339 (REQ-304 a REQ-312; D-171) · SPEC 2.154 · **Status:** aguardando revisão

## Objetivo

Comparar cada print do autor com o produto em 1280×720 e 2560×1440 e apagar a pasta `FIXES/`.

## Conferência (MSW)

| Print | Ponto | Resultado |
|---|---|---|
| ponto1 | Popover da zona e setas | popover horizontal; setas do autor nas peças |
| ponto2 | Registro do combate na lateral | saiu; o resultado fica no palco |
| ponto3 | Detalhe da carta de atributo | carta grande, um ícone só |
| ponto4 | Mão | carta ampliada acima do leque; a gradação é coberta pelos testes, não por foto |
| ponto5 | Dimensão sem conclusão | fora, por decisão do autor (D-171) |
| ponto6 | Evento com equipamentos duplicados | equipamentos só na lateral |
| ponto7 | "2×" e palco do combate | "#1" a "#3", carta à esquerda, convite no palco |
| ponto8 | Avatar e ícones | maiores (medidos no e2e do REQ-304) |
| ponto9 | Equipamentos pequenos e fundo | espaços com nomes inteiros; o fundo ficou fora (D-171) |
| ponto10 | Detalhe da zona | carta grande com "Fechar" e interrogação |
| ponto11 | Inventário | só o inventário, em grade, em modal largo |
| ponto12 | Modais estreitos | modais largos |
| ponto13 (sem print) | Pasta TCG | duas páginas 3×3 com divisórias |

Os prints foram vistos com as fixtures do MSW, não com as partidas do autor na API real.

## Vistos e não corrigidos (fora da tarefa)

- Nomes longos aparecem cortados no título da carta ("Resistência" na mão e na Pasta, "Lobo Cinzento" no palco em 1280×720, "Porto Cinzento" no detalhe).
- No evento aleatório em 1280×720, os botões "Resolver evento", "Desistir" e "Fugir" só aparecem rolando o palco.
- O e2e da partida mostra no console o aviso do React de chave repetida `fixture.gray-harbor`; não investigado.

## Passos e comandos

1. `VITE_USE_MOCKS=true npx playwright test tests/e2e/party`: 180 passaram.
2. Capturas com um script temporário (fora do repositório) sobre o servidor de dev com MSW.
3. `FIXES/` apagada (12 prints, recuperáveis pelo git).

## Como verificar

`git status` mostra os 12 arquivos de `FIXES/` removidos.

## Checks

E2e da partida: 180 passaram. Nenhum código em `src/` mudou.

## Backend

Sem dependência.

## Commit sugerido

`docs/t-339 check review points and remove fixes folder`
