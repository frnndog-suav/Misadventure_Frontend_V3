# 234 — T-186 — Atributos, equipamento e fluxo de efeitos

- **Data** 2026-12-04 · **Spec** v1.75, REQ-189 · **Contrato de referência** v1.58.
- **Retomada** Devlog 233 e planejamento 230.
- **Horas da sessão** `null`.

## Implementação

- `CardForm.tsx` explica como acrescentar e remover atributos e como o Ajuste de preço participa da compra avulsa e da venda no Mercado. Ao trocar para Básica com vários atributos, as escolhas permanecem visíveis e a gravação exige retirar os excedentes.
- `GuidedList.tsx` desabilita os controles de Efeitos para cartas de atributo dos demais tipos. Voltar para Aprimorada durante a edição recupera a configuração. `cardFormValues.ts` envia a lista vazia ao salvar uma carta de atributo de outro tipo.
- `CardForm.tsx` orienta a inclusão e edição de etiquetas e associa a ajuda sobre refino ao campo de valor do primeiro modificador. Reordenar a lista muda o modificador principal e o valor associado.
- `GuidedList.tsx`, `ruleControls.tsx` e `EditorPage.css` dão destaque às etapas, agrupam as ações e associam a ajuda aos seletores de gatilho, custo, ativação, duração, modificador condicional, marcação e polaridade. A descrição usa um campo multilinha.

## Verificação

- Quatro testes do REQ-189 em `CardForm.test.tsx` falharam antes da implementação pela disponibilidade de Efeitos, pela falta de orientação de etiquetas e pela falta de hierarquia na descrição do efeito. O teste de alternância também reproduziu a perda de um atributo excedente antes da correção.
- Passaram 172 testes em três suítes do editor e 20 cenários em Chromium com MSW. A primeira execução no navegador foi interrompida após falhas de configuração com MSW desligado. A repetição com MSW ligado passou e as duas instâncias de Vite foram encerradas. A porta 5173 foi liberada.
- TypeScript, ESLint, Prettier e `git diff --check` passaram. A verificação desta etapa usou MSW.
- Caso de borda coberto em MSW. Abra Força, altere para Aprimorada, acrescente um atributo e configure um efeito. Ao voltar para Básica, os dois atributos devem continuar visíveis, a gravação deve ficar indisponível e os controles de Efeitos devem ficar desabilitados. Voltar para Aprimorada deve restaurar o acesso ao efeito. Salvar como Sinérgica deve enviar a lista de efeitos vazia.
