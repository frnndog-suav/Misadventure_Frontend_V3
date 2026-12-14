# T-240 — Texto repetido nos desfechos

- Data 2026-12-14
- Horas da sessão `null`

RandomEventFace.tsx mantém a descrição quando o único efeito repete seu texto, ignorando espaços nas extremidades. A regra vale para os dois desfechos. Sequências permanecem completas.

RandomEventFace.test.tsx reproduziu a duplicação de “Perca 6 de vida.” e cobre também a descrição distinta. Passaram os 17 testes de RandomEventFace e RandomEventCard e a verificação de tipos. Sem revisão no navegador.
