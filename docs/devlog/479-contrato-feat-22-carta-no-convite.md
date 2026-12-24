# 479 — CONTRATO: carta no convite de combate (aditivo FEAT-22)

2026-12-24 · FEAT-22 · CONTRATO · SPEC 2.148 (sem mudança) · CONTRATO 1.149 → 1.151 · ROADMAP 1.115 → 1.117 · status: concluída

## Objetivo

Destravar a T-336 (REQ-311). O palco precisa mostrar a carta de combate ao lado do convite, do elenco ou do desempate, e o contrato não a envia nesse momento.

## Decisões

- **T-336 parada antes dos testes e do código**, como manda o REQ-311. Ela continua `[ ]`.
- **`card` dentro de `roster`, `invite` e `order`** (aprovado pelo autor em 2026-12-24). Vantagem: a carta some junto com a decisão. Desvantagem: o campo aparece em três variantes. Rejeitado: um campo separado em `Party`, que obrigaria a tela a casar dois campos.
- **Mesmo formato de `CombatState.card`**, para a tela usar o mesmo componente. O campo é opcional só por causa de recibos já gravados.

## Passos

1. Leitura de `src/api/combat.ts` e do contrato: `invite` tem só `cardTitle`; `roster` e `order` não identificam a carta; `combat` é `null`.
2. Leitura do backend, sem alterar nada: `combatRecruitment.card` já guarda a carta em `src/domain/campaign/enterprise/entities/party/index.ts`, e o `party-presenter` não a projeta.
3. Aditivo com cinco cenários no fim da seção FEAT-22 (CONTRATO v1.149) e linha no histórico do ROADMAP v1.115.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, a seção FEAT-22 termina com "Aditivo T-336", `implementado (BE)`. Nada muda no produto.

## Problemas

A primeira redação pedia `card` também na apresentação das vezes. A decisão pendente só existe em `Party`; o trecho saiu antes de o arquivo ir ao backend.

## Checks

`npm run format:check`. A suíte não rodou: não houve mudança de código.

## Backend

Aviso de backend dado com CONTRATO v1.149 e ROADMAP v1.115.

**Retorno (2026-12-24):** aceito sem mudanças e implementado no backend (T-238). As cópias v1.151 e v1.117 só mudam a situação do aditivo e os históricos. A T-336 pode seguir com MSW. Na API real, a carta de evento será "Lobos Uivantes" e o chefe, "Guardião"; faltam a URL e os IDs das campanhas.

## Commit sugerido

`docs/t-336 combat card on pending decisions contract`
