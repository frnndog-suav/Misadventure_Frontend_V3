---
name: design-system
description: Tokens e componentes compartilhados do Misadventures (referência, não fluxo) - onde está o catálogo, como reaproveitar e o que fazer ao criar componente ou token. Use antes de criar tela, componente, função, estilo ou fixture, ou quando o autor perguntar o que já existe em src/ui.
---

# /design-system

1. Leia `docs/DESIGN-SYSTEM.md`: tokens, componentes, variantes e quando usar cada um.
2. Procure também no código, com Grep, por nome, papel ou texto parecido em `src/ui/`, na área da tarefa e nas áreas vizinhas. Vale para componente, função, hook, estilo, tipo, rótulo e fixture.
3. Siga esta ordem e pare na primeira que servir:
   1. **Usar** o que existe, como está.
   2. **Ampliar** o que existe com uma variante ou propriedade pequena, sem mudar quem já o usa.
   3. **Mover** para um lugar compartilhado o que está preso numa área e passou a servir a duas. Componente vai para `src/ui/`.
   4. **Criar**, só se nada servir. Diga qual chegou mais perto e por que não serve.
4. **Reutilizar não é forçar.** Se o componente precisar de várias exceções para servir, criar outro sai mais barato. Também não crie abstração para um uso só.
5. Achou uma duplicata fora da tarefa? Não a conserte agora: relate ao autor.
6. Componente novo em `src/ui/`: acrescente em `src/lab/designSystem/catalog.tsx` (com demonstração, ou `shownIn`) e na tabela do documento.
7. Token novo em `src/ui/tokens.css`: acrescente na tabela do documento; cor nova precisa passar em `src/ui/tokens.test.ts`.
8. Se mudou `src/ui/`, tokens ou o catálogo, confira com `npx vitest run src/lab/designSystem` e, no `npm run dev`, em `/lab/componentes`.
