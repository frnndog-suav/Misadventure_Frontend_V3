# 504 — Ativação e pagamento

2026-12-27 · T-356 · REQ-329 · D-180 (revisão solo) · horas: null

Retomada de 494 e 503. Em FIXES/ponto8.mp4, o formulário visível no início dá lugar à carta aos 3,6 s e volta aos 5,5 s. Mantida a disposição simultânea da T-355.

EffectsPanel.tsx confirma a escolha do efeito no menu e na ficha com nome, custo e Sim/Não. PartySession.tsx e RandomEventPanel.tsx usam os IDs das cópias autorizadas pelo servidor. Soltar uma cópia elegível envia o pagamento individual. Em lote o arraste seleciona e o botão envia. O sorteio e os controles de teclado permanecem disponíveis. Os recibos e o saldo determinam os contadores. interaction.css respeita movimento reduzido.

Os testes iniciais falharam por ausência de confirmação e de cópia arrastável. A carta ampliada interceptou o alvo no Chromium e passou a encolher durante o gesto. Inspeção visual com MSW a 1280×720 em Força Aprimorada (Vigor 1, Sim/Não) e Carroça na estrada (h2 paga, h1 na mão, uma restante). Uma recusa por mínimo de Vigor mantém a cópia disponível.

Passaram 39 testes Vitest em EffectsPanel e PartySession e 13 cenários Chromium em effects, interaction e random-event. TypeScript, ESLint e git diff --check sem erros. Vite encerrado e porta 5173 liberada. Persiste o aviso de chave duplicada fixture.gray-harbor. Sem mudança de contrato.

FIXES preservado. Validação integral dos oito pontos pendente. Nenhuma outra etapa iniciada.
