# 572 — FEAT-55 — Modelos 3D pontuais

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.228 · ROADMAP v1.153 · README B.36 · D-198 · Item 28 da revisão de voz · Planejamento, implementação não autorizada

O autor quer objetos 3D selecionados sem converter o jogo. A discussão fechou o escopo da primeira entrega; os detalhes técnicos serão retomados na [T-427](../SPEC-FRONTEND.md#critérios-da-t-427). As decisões estão na D-198 e as regras dos arquivos, no [guia de modelos 3D](../GUIA-MODELOS-3D.md).

## Evidências por leitura

- O README (II.2 e II.5), o `CLAUDE.md` e o guia visual proibiam renderização 3D. Os quatro trechos foram alinhados à B.36.
- `Asset` (CONTRATO, FEAT-35) já usa o hash do conteúdo como id, URL pronta e cache imutável. O tipo aceita só imagens; modelos precisam de contrato próprio.
- O carregador de GLB baixa por `fetch`, que exige CORS no servidor de arquivos. A constituição só permite rede em `src/api/`.
- As rotas `/lab` não existem no release. A partida precisará de uma rota de catálogo própria quando usar modelos.
- `Playmat.tsx` é só a faixa de Deck e Descarte, não a mesa inteira. Definir a área 3D com a primeira mecânica.
- `AssetsSection.tsx` é uma lista simples, sem paginação. A tabela de modelos é nova.

## Limites deste registro

O repositório do backend não foi lido. Sem instalação, protótipo, medição ou teste visual. O contrato não mudou: será proposto na T-427.

## Backend

Aviso de backend dado para copiar README, ROADMAP e o guia. Sem implementação pedida.

**Retorno (2026-12-29):** o backend informou as três cópias idênticas (commit `3cc97b9` de lá), sem conflitos, com README B.36, ROADMAP v1.153 e CONTRATO v1.181, as mesmas versões daqui. FEAT-55 adiada nos dois lados. A cópia do README estava na B.34, então a B.35 chegou junto. A T-405 segue bloqueada até haver contrato para os avisos de mercado, ferreiro e recuperação.
