# 454 — T-318: desfecho no encontro

2026-12-22 · T-318 · concluída · REQ-299 (REQ-210, REQ-245) · D-164 · SPEC 2.121 · CONTRATO 1.132 · horas: null

## Objetivo

Manter a carta e o resultado do evento aleatório no palco do encontro até "Voltar ao mapa" e tirar o resultado da lateral do mapa.

## Causa

O mapa mostrava `lastRandomEvent` sempre que o campo existia. O backend mantém esse registro até o próximo evento, então o resultado ficava na lateral e voltava a cada carregamento.

## Decisões

- A tela guarda o `id` do último encontro visto. O desfecho só aparece quando `lastRandomEvent.encounterId` é esse `id` e não há encontro ativo. "Voltar ao mapa" esquece o `id`, sem requisição.
- Vantagem: eventos seguidos da mesma carta não se confundem e um registro antigo não reabre. Desvantagem: recarregar ou sair da tela antes de clicar em "Voltar ao mapa" leva direto ao mapa. Alternativa não adotada: guardar o `id` no `sessionStorage`.
- Com recompensa pendente, o backend mantém o encontro. O desfecho aparece depois da última escolha.
- A primeira captura em 1280×720 mostrou o botão escondido pela rolagem e a carta estreita, sem a "Coisa boa". O painel ganhou largura própria e o botão fica preso à base da coluna. Em 1280×720 ele cobre um trecho da carta, que se vê ao rolar.
- Removida a regra de CSS que alargava a lateral do mapa para a carta do resultado, sem uso depois da mudança.

## Arquivos

- `src/features/party/PartySession.tsx`, `src/features/party/RandomEventPanel.tsx`, `src/index.css`
- `src/features/party/PartySession.test.tsx`, `tests/e2e/party/random-event.spec.ts`

## Verificação

- Guarda, tipos, lint, formatação e build de release: ok.
- Unitários afetados: 570 passaram.
- E2E de `party`: 140 passaram e 2 falharam. As 2 são `solo-layout.spec.ts` (REQ-115 e REQ-116, foco por teclado, nas duas resoluções) e falham igual sem esta mudança.
- `table.spec.ts` REQ-138 é intermitente: também falhou 2 vezes em 30 sem esta mudança.
- Não validado contra o backend real. O contrato não mudou.

## Pendências

- Corrigir `solo-layout.spec.ts` e a intermitência do REQ-138, fora do escopo desta tarefa.
- Próxima tarefa: T-319, com autorização do autor.

Commit sugerido: `feat/t-318 event outcome stays in encounter`
