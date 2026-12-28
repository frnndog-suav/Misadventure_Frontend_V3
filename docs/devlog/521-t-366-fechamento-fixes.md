# 521 — Conferência dos pontos e arquivo da FIXES

2026-12-28 · T-366 · REQ-330 a REQ-343 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## Conferência

| Ponto | Situação |
| --- | --- |
| 1, 2 | feitos (515) |
| 3, 8 | feitos (517, 519) |
| 4 | feito no frontend (518); revelar informações depende da FEAT-50 |
| 5 | feito no frontend (519, 520); alvos, textos e motivos de opção bloqueada dependem da FEAT-50 |
| 6 | dica flutuante feita (518); o texto próprio de cada item depende da FEAT-50 |
| 7, 10 | feitos (514) |
| 9 | feito (516); avatar dos ajudantes depende da FEAT-50 |
| 11 | limite de 40 ciclos é valor do backend (FEAT-50) |

As dez imagens foram movidas, sem alteração, para `docs/visual-references/correcoes-2026-12-28/`, e a pasta `FIXES/` foi apagada.

## Checks

- Tipos, ESLint, Prettier, guarda de `src/` e build de release (sem laboratório): limpos.
- Vitest completo: 2405 passaram, 1 pulado, 1 falhou na rodada completa (`EditorPage`, REQ-19) e passou ao ser repetido sozinho.
- e2e completo com MSW: 426 passaram e 12 falharam. Dessas:
  - 2 vinham desta mudança, no teste, e foram corrigidas: REQ-257 (ícones do inimigo agora abaixo do nome, REQ-338) e REQ-193 (ponteiro parado sobre outro termo).
  - 8 falham também no commit `ad1cf53`, sem este trabalho: REQ-158, REQ-49, REQ-167, REQ-164/170, REQ-257 (rolagem), REQ-259 e as duas de REQ-155. **Não foram corrigidas aqui.**
  - 2 oscilam: REQ-138 (detalhe da carta, também no commit `ad1cf53`) e REQ-284 (entrada da etapa, passou nas repetições).
- Ajustes finais de tamanho (carta e linha do tempo) vieram depois da rodada completa; os e2e da partida afetados foram repetidos: 121 de 123 passaram, e os 2 que falharam (REQ-210/299 e REQ-193, estoque) passaram nas 8 repetições de cada um. Os testes de unidade da sessão, da arena e de `src/ui` também foram repetidos e passaram. A suíte e2e inteira não foi rodada outra vez depois desses ajustes.

A API real não foi usada nesta etapa: tudo foi verificado com MSW.

## Backend

Aviso da FEAT-50 dado ao autor. T-364 e T-365 esperam o acordo.

Commit sugerido: `docs/record author review and archive fixes images`
