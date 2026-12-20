# 414 — T-289 · FEAT-43 · 2026-12-20

CONTRATO v1.115 sincronizado integralmente e conferido por SHA-256. EditorAbilitySummary segue sem efeitos.

REQ-279 e D-153 implementados em effects.ts e ruleControls.tsx. O editor grava cardId nulo na nova opção e mantém o valor de efeitos existentes, inclusive quando a forma muda para Contínua. A fixture fixture.sword-only em abilityHandlers.ts cobre o ID explícito.

Após a falha inicial pela ausência da opção, passaram o typecheck e 10 e2e Chromium com MSW em ability-page.spec.ts e card-rules.spec.ts. Cobertura de ordem pelo teclado, ajuda, prévia, gravação e troca de duração em Contínua. Vite encerrado e porta 5173 liberada.

## Validação integrada parcial do aditivo T-211 em 2026-12-20

API localhost:3333, health 1.114, CONTRATO 1.115 documental. Chromium com MSW desligado e service workers bloqueados.

- GET de fixture.relative, catálogo e exportação das duas armas preservaram cardId nulo. Lista sem efeitos. A opção veio selecionada e a ajuda correspondeu ao REQ-279.
- Cópia temporária criada via POST 201, editada pelo navegador com PUT 200, reaberta e publicada com 200. GET publicado manteve null. Importação de coleção isolada com uma arma e habilidade 201, exportação 200 com null. ID nao-existe recusado com 400 CONTENT_INVALID em effects.0.duration.cardId.
- Divergência no frontend. Ao escolher a duração, a frase completa apareceu na seção de efeitos. A prévia lateral mostrou apenas o texto autoral “Teste T289”. O e2e anterior buscou a frase na página inteira e não verificou o painel lateral.
- Em Porto Cinzento, Guerreiros com fixture.blade-of-dusk (ataque 9) e fixture.short-sword (8) revelaram apenas fixture.wounded-traveler em 7 e 3 encontros respectivamente. fixture.howling-wolves tem desfechos só em texto. Uma dimensão temporária com evento executável e releaseOrder 1 não foi selecionada na criação do grupo. Nenhuma alteração na fixture original.
- Retomar com combate executável na dimensão inicial. Verificar ID da arma, remaining nulo, ataque +2 mantido no ciclo 2 e removido ao fim da Contínua, ou removido na primeira troca sem Contínua. FEAT-43 permanece implementada no backend, sem validação integral.

As duas partidas, duas coleções e duas habilidades temporárias foram removidas pela API com 204. Vite encerrado. Horas sem medição.

## Reteste integrado do aditivo em 2026-12-20

Dois Guerreiros novos em Porto Cinzento, arma equipada antes de revelar fixture.howling-wolves (500 PV). API 1.114, CONTRATO 1.115. Em ambos, fixture.relative aplicou modifierFlat de ataque +2 antes do Pico 10 (×1,1 com truncamento, CONTRATO FEAT-11 e modifierBreakdown). O status whileAbilityActive trouxe remaining nulo e o ID da arma. GET da habilidade continuou com cardId nulo.

| Arma | Ataque efetivo e duração |
| --- | --- |
| fixture.blade-of-dusk | 9 após ativar fixture.continuous contra o lobo, 12 com o bônus, 12 no ciclo 2 e 9 no ciclo 3, com a Contínua inativa e sem status. |
| fixture.short-sword | 8 antes, 11 com o bônus e 8 sem status na primeira troca (ciclo 2). |

O teste de ability-page.spec.ts restrito ao painel Prévia falhou antes da correção. AbilityEditorPage.tsx e ruleControls.tsx agora mostram a frase calculada sem regravar a descrição autoral. Chromium sem MSW confirmou o texto na fixture.relative e na criação, e sua remoção ao trocar a duração. Passaram os quatro e2e da página com MSW, typecheck e ESLint dos arquivos afetados.

Ambas as partidas temporárias foram removidas com 204. Aditivo T-211 / T-289 validado no recorte solicitado. A validação completa da FEAT-43 permanece na T-287.
