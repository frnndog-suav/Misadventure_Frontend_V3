# T-285 — Lista suspensa de habilidades com "Ver" e "Editar"

2026-12-19 · FEAT-43 · REQ-275 · horas: null

A seção "Habilidades" do equipamento e dos inimigos do evento de combate e o campo "Habilidade" do encantamento `ability` do ferreiro passam a usar `AbilityReferences`. O componente tem uma lista pesquisável e paginada de `GET /lab/content/abilities`, com os `fit*` do formulário: categoria, etiquetas, raridade, classes e especializações no equipamento, `fitHolder=enemy` no inimigo e `fitHolder=player` no ferreiro. As já escolhidas ficam fora da lista. Cada item mostra a forma, o elemento, a situação e os botões "Ver habilidade" (popover com `AbilityDetails`) e "Editar habilidade" (nova aba). A tabela da carta mostra o nome e a situação, com "Ver", "Editar" e "Remover". O usuário reordena as linhas arrastando. O erro em `abilityIds.N` aparece na linha.

`useReferencedPreview` (arquivo próprio, exigido pelo fast refresh) busca as habilidades referenciadas para a prévia. Ao voltar o foco para a aba, ele busca de novo a lista e as habilidades escolhidas. `src/api/editor.ts` envia `abilityIds` e tira `abilities` do equipamento, dos inimigos e dos encantamentos de efeito (CONTRATO FEAT-43). Montaria, etapa de missão e chefe final continuam com a edição na carta até a T-288.

## Decisões

- **e2e de criação de habilidade (autor, 2026-12-19).** Os oito e2e que criavam habilidade dentro da Espada Curta ou dos Lobos Uivantes passaram a usar `/lab/editor/habilidades/nova`. São seis do REQ-194, um do REQ-243 e o do REQ-271, que agora edita `fixture.flame-cut`. A reabertura é o redirecionamento para `/habilidades/:id` depois do POST no MSW.
- **Lacuna: «Enquanto esta habilidade contínua estiver ativa».** A opção dependia do id da carta em edição (`sourceCardId`, só no equipamento), e o contrato a mantém como `{ kind: 'whileAbilityActive'; cardId }`. Uma habilidade global não tem carta de origem, então a opção não aparece em nenhum lugar. O e2e que a oferecia foi removido, junto com o código que ficou sem uso (`equipment`, `sourceCardId` e `hasOtherContinuous` em `AbilityFields`). Nenhuma regra foi inventada. A decisão fica com o autor: `/mudar-spec` e `/contrato`.

## Verificação

Typecheck, ESLint, Prettier, client-guard e `test:build` (REQ-05) passaram. Vitest related: 1804 testes passaram e 1 foi pulado. Na mesma rodada foram corrigidos dois testes: o mock do PUT do REQ-194 agora preserva os inimigos, e o REQ-231 usa os campos da página. Os e2e do editor (card-rules, card-form, ability-references e ability-page) passaram, 82 de 82, contra o MSW num Vite exclusivo em 127.0.0.1:5189 com VITE_USE_MOCKS=true. Antes da rodada, as variáveis servidas e a Coleção de Teste foram conferidas. Nenhuma consulta ao backend real. A configuração temporária foi apagada.

Commit sugerido: `feat/t-285 feat-43 ability dropdown with view and edit`
