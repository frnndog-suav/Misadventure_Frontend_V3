# 595 — FEAT-59 — Presença Opressora revelada na API real

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.242 · CONTRATO 1.193 · Horas `null`

## Ambiente

API local em http://localhost:3333, health 1.191. Vite em http://localhost:5173 com `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:3333`. Chromium via Playwright, 1600 × 900, service workers bloqueados. Campanha "FEAT-59 Laudo em Branco", id `c03dc71d-1c71-48d3-9d18-5326ae66b1c5`, em combate contra o Rei das Catacumbas.

## Cenário 5

| Passo | Observado |
|---|---|
| Antes de revelar | A carta diz "Outras informações deste inimigo estão ocultas.". Nenhuma habilidade nem modificador na página. |
| Usar o Laudo em Branco pelo menu do inimigo | 200, com `combatEffectActivated` e `combatEnemyInfoRevealed`. `revealedInfo: ["modifiers", "abilities"]`, 1 Laudo, mesmo turno, ainda na preparação e com o ataque disponível. |
| Carta depois | Modificadores, Sentença do Abismo e Presença Opressora com o texto do efeito. Vigor e fases continuam ocultos. Em 1600 × 900, as habilidades aparecem ao rolar o texto da carta. |
| Recarregar a página | Mesma revelação. |
| Reforço | `boostTargetIds: []` antes e depois. O menu oferece "Atacar", sem "Reforçar ataque". |

## Outros cenários

- **3:** ataque e prévia com Reforço responderam 409 `boostForbidden`, antes e depois da revelação. O GET inteiro ficou igual.
- **6:** a habilidade com `holder: "player"` foi recusada em `holder`, e o efeito num equipamento, em `effects.0.activation.0`. Os dois com 400 `CONTENT_INVALID`, sem gravar nada.
- **1 e 4:** conferidos no devlog 590.
- **2:** o ataque sem Reforço não foi enviado, para manter a campanha no estado preparado. Fica com os testes do backend.

## Commit sugerido

`docs/validate enemies that block attack boost (feat-59)`
