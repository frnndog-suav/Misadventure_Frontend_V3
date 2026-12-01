# 182 — FEAT-34 acordada

- **Data** 2026-12-01
- **Status** contrato `acordado` · FEAT-34 · REQ-151, REQ-152
- **Documentos** CONTRATO v1.36 (registra a v1.35 do BE e o aceite do FE). ROADMAP v1.26 (FE e BE `a fazer`). Spec sem mudança.

## O que o backend mudou (v1.35)

- Ordem e rótulos fixos das parcelas: base ("Base da classe" / "Valor padrão"), um por equipamento e depois a montaria, habilidades passivas, status, "Pico", "Percentuais".
- Percentuais numa parcela só (README 7.4 soma os percentuais num único fator).
- `add` também com até 2 casas (refino).
- Galeria lida de `CONTENT_DIR/avatars.json`; sem o arquivo, `[]`.
- `avatarId: null` → `notString`.

## Decisão

Aceito sem pedido de mudança: tudo continua pronto do backend; o frontend só formata o sinal ("+3,15", "×1,10"). O REQ-151 já diz "rótulo e valor recebidos, na ordem recebida".

## Próximo

T-142 com MSW, usando os cenários exatos da seção (fixtures `test-avatar-a`/`test-avatar-b` e as composições de ataque e defesa).

## Commit sugerido

`docs/feat-34 contract agreed`
