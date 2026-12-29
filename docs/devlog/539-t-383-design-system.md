# 539 — Design system (T-383)

2026-12-29 · REQ-363, REQ-07 · D-187 · SPEC-FRONTEND v2.198 · CONTRATO v1.175

## Objetivo

Ter um lugar só que diga quais tokens e componentes existem, com que variantes e quando usar cada um, e um teste que não deixe a lista envelhecer.

## O que mudou

- **Documento:** `docs/DESIGN-SYSTEM.md`, com os tokens de `src/ui/tokens.css` e todos os componentes de `src/ui`.
- **Vitrine:** `/lab/componentes` (`src/lab/ComponentsPage.tsx`), no item "Componentes" do menu do laboratório. As demonstrações ficam em `src/lab/designSystem/catalog.tsx`, e as que têm estado, em `demos.tsx`. Usam as fixtures do MSW.
- **Teste do catálogo:** `src/lab/designSystem/catalog.test.tsx` importa todo `src/ui/**/*.tsx` e falha quando um componente falta no catálogo, quando o catálogo cita um que não existe, ou quando falta a linha dele, ou a de um token, no documento.
- **Skill:** `/design-system`, com o passo a passo para reaproveitar e para acrescentar.
- **Ponteiros:** `CLAUDE.md` ganhou a linha do documento. `/guia-visual` aponta para ele na tipografia e nas cores: citava a fonte Lora e tamanhos que já não valiam.

## Decisões

As cinco escolhas estão na D-187. Os textos de "quando usar" são do agente, escritos a partir dos comentários do código, sujeitos à revisão do autor.

## Problemas

- `RulesText` com seção rola a página até ela ao montar. Por isso as regras aparecem num modal, não soltas na vitrine.
- O navegador mostrou o que os unitários não viam: `HelpIcon` ocupando a tela, `DetailCard` sem largura e `CardStage` sem o `Modal` em volta. O e2e agora abre todas as sobreposições.
- O `spec-reviewer` achou 15 componentes com variantes no documento e fora da vitrine, e o `Marquee` parado. Corrigidos; o e2e confere que o `Marquee` desliza.
- Um servidor do Vite aberto em outra porta impediu o Playwright de subir o dele. Feche o extra antes dos e2e.
- `REQ-56: saves a weighted gold and card reserve…` (`LabPage.test.tsx`) estourou os 40 s em paralelo e passou sozinho (34 s). É a lentidão já descrita no 536.

## Limites

- O teste não confere se cada variante do documento tem demonstração, nem se o "quando usar" está certo. Isso é da revisão.
- Os componentes de `src/features` ficam fora do catálogo.

## Como verificar

`npx vitest run src/lab/designSystem` e, com `npm run dev`, `/lab` → "Menu do laboratório" → "Componentes".

## Checks

Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok. Unitários de `src/lab`: 582, dos quais 581 passaram em paralelo e o `REQ-56` acima passou sozinho. E2e com MSW: `lab` e `editor`, 197 passaram; depois das correções, os de `lab.spec.ts` e o da vitrine passaram de novo.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-383 design system catalog and showcase`
