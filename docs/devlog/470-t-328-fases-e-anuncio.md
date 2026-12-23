# 470 — T-328 — Fases e ataque anunciado no cliente (FEAT-47)

2026-12-23 · REQ-302 e REQ-303 · D-170 · CONTRATO 1.147

## Implementação

Os schemas em `src/api` preservam as fases e o anúncio. O Editor aceita as fases em JSON, aponta erros da API no campo e limpa a marca de anúncio ao trocar o portador para Jogador ou Ambos. As cartas mostram as fases e a indicação da habilidade anunciada.

O painel de combate, o relatório e a apresentação dos ajudantes usam os nomes da carta e dos participantes. A fixture de combate do MSW cobre a mudança de fase, o anúncio e o cancelamento por silêncio.

## Verificação

No Chromium com MSW, o cenário de `enemy-phases.spec.ts` abre o combate sem fase visível. Atacar revela a fase 1. Encerrar o turno mostra a Mordida e o alvo. Recarregar preserva os dois. Usar a habilidade remove o anúncio e registra o silêncio. Como caso de borda, um save antigo sem os dois campos deve carregar com fase zero e anúncio nulo.

O MSW perde o estado em memória ao recarregar. Por isso o teste de recarga usa outro grupo cujo GET já traz fase e anúncio.

TypeScript, ESLint e Prettier passaram. Vitest teve 1.828 aprovações e um teste condicional da FEAT-43 ignorado. No Playwright, 294 de 303 passaram de início. Na repetição dos nove em série, oito passaram, incluindo o REQ-303 com a fixture corrigida. O teste de abas em `tests/e2e/editor/collections.spec.ts:135` omite Habilidades (REQ-273) e continua falhando fora da FEAT-47.

## Retomada

A T-329 depende da URL da API v1.147 e dos IDs das seis campanhas do preparador. Faltam os oito cenários da seção FEAT-47 do contrato com MSW desligado, incluindo a remoção da coleção de teste ao terminar.
