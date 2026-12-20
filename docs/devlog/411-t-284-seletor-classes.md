# T-284 — Seletor de classes e especializações

2026-12-19 · FEAT-43 · REQ-277 · D-152 · horas: null

ClassSelector em src/ui reúne as consultas das coleções, os nomes e as caixas de seleção antes locais em AbilityRestrictions. CardForm usa o mesmo componente e cardFormValues preserva as restrições separadas. A face lista as classes antes das especializações com a classe entre parênteses. O MSW devolve o equipamento atualizado no salvamento.

## Verificação

Antes da implementação, faltavam Cavaleiro no formulário e a especialização na face. No Chromium passaram os 13 e2e selecionados de card-form e ability-page. Marcar Guerreiro marcou as especializações. Desmarcar Cavaleiro deixou a classe em estado misto e Campeão (Guerreiro) na prévia. Marcar Cavaleiro de novo e salvar manteve as especializações individuais e Guerreiro desmarcado.

O GET do MSW ao reabrir devolve a fixture original. O e2e verifica o formulário após a resposta do salvamento. Vitest cobre a leitura e a conversão de uma carta com classe e especialização distintas. Na rodada inicial passaram 275 de 278 testes. Após ajustar a ajuda e as expectativas do campo novo, passaram os 27 cenários de equipamento e REQ-224 repetidos e os 48 de valores e faces. Com o novo teste de leitura, cardFormValues passou em 10 de 10. Typecheck, ESLint, Prettier e git diff --check passaram.

Após o incidente do registro 410, a configuração temporária usou Vite exclusivo em 127.0.0.1 na porta 5189, com VITE_USE_MOCKS=true e VITE_API_URL na própria origem. Antes dos cenários, a verificação conferiu as variáveis servidas e a Coleção de Teste no editor. Nenhuma consulta ao backend real. Vite encerrado e porta liberada. A validação real continua na T-287. T-285 não iniciada.
