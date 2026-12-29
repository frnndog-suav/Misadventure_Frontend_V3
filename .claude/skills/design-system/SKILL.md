---
name: design-system
description: Tokens e componentes compartilhados do Misadventures (referência, não fluxo) - onde está o catálogo, como reaproveitar e o que fazer ao criar componente ou token. Use antes de criar uma tela ou um componente, ou quando o autor perguntar o que já existe em src/ui.
---

# /design-system

1. Leia `docs/DESIGN-SYSTEM.md`: tokens, componentes, variantes e quando usar cada um.
2. Numa tela nova, use o componente que já existe. Se nenhum servir, diga qual chegou mais perto e por que não serve.
3. Componente novo em `src/ui/`: acrescente em `src/lab/designSystem/catalog.tsx` (com demonstração, ou `shownIn`) e na tabela do documento.
4. Token novo em `src/ui/tokens.css`: acrescente na tabela do documento; cor nova precisa passar em `src/ui/tokens.test.ts`.
5. Confira com `npx vitest run src/lab/designSystem` e, no `npm run dev`, em `/lab/componentes`.
