# 283 — T-196 — Frame de carta PSX

- **Data** 2026-12-07 · **Spec** v1.85, REQ-196, D-84, D-92 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Um frame único de carta (README II.5), com adaptador por tipo, aplicado no visualizador do Editor e na mão.

## Decisões

Em D-92: sem raridade no contrato → sem losangos; campos da tabela que o backend não manda ficam fora; setas da zona em orientação sem giro; carrossel só quando o texto não cabe; partículas determinísticas; área de rolagem sem `tabindex` (roubava o foco do modal no clique direito a 2560×1440); visualizador do Editor = frame + "Dados completos" recolhido (resposta do autor).

## Passos

1. Testes primeiro: `src/ui/cards/cardFace.test.ts` e `src/ui/CardFrame.test.tsx` (falharam por falta dos módulos).
2. `cardFace.ts` (switch exaustivo), `CardFrame.tsx` + `CardFrame.css` (CSS da especificação, classes `ma-`), `FramedCard.tsx`.
3. `framed` em `FullCard`, `DetailCard` e `useCardDetail`; `CardViewer` e `MemberHand` passam a usar.
4. `src/testSetup.ts`: `getContext` nulo (jsdom não desenha em canvas).
5. `docs/referencias/frame-de-carta-psx.md` (cópia da especificação de `FIXES/`, que some na T-212).
6. Testes antigos ajustados à face nova: `CardViewer.test.tsx`, `PartySession.test.tsx` (nomes da mão), e2e `lab.spec.ts` (abre "Dados completos"), `images.spec.ts`, `table.spec.ts`, `card-viewer.spec.ts` (classes `ma-art-image`, `ma-card-root`).

## Arquivos

`src/ui/CardFrame.{tsx,css,test.tsx}`, `src/ui/cards/{cardFace.ts,cardFace.test.ts,FramedCard.tsx,FullCard.tsx,DetailCard.tsx,cardDetail.tsx}`, `src/lab/editor/{CardViewer.tsx,EditorPage.css}`, `src/features/party/PartySession.tsx`, `src/testSetup.ts`, testes e e2e citados, `docs/referencias/frame-de-carta-psx.md`.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`: `/lab/editor?colecao=fixture`, passar o cursor numa carta (frame no visualizador; "Dados completos" abre a face detalhada); `/grupo/party-os-teimosos` (mão com frame; botão direito amplia).

## Problemas

- `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; o Playwright reaproveita o servidor na 5173 e os e2e com MSW falham ("Servidor indisponível"). Os e2e desta etapa rodaram num servidor temporário com mocks ligados.
- e2e que falham por causa anterior: `party-session.spec.ts` REQ-30 (build da pasta; confirmado falhando sem as minhas mudanças, com `git stash`) e os dois de booster (REQ-75 e REQ-118; mesmo sintoma, não conferidos separadamente) esperam texto sem o rótulo "Atributo Básico" da pré-visualização. Não mexido (fora do escopo).
- `npm run format` reformata `FIXES/` e `vitest.setup.ts` (já era assim); revertidos.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-196 psx card frame in editor and hand`
