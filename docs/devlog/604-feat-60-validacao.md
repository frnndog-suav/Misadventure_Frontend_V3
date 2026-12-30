# 604 — T-436 — Validação dos lotes 0 e 1 da FEAT-60

2026-12-30 · aguardando revisão · CONTRATO 1.198 · ROADMAP 1.170 · Horas `null`

SPEC-FRONTEND 2.250, REQ-369 e REQ-370. Chromium em 1280 × 720, Vite em localhost:5173, MSW desligado, API em localhost:3333 (health 1.197), WebP em localhost:8080 com HTTP 200. Os 18 saves passaram pelo cliente real. A porta alternativa 5196 foi recusada pelo CORS. A validação usou a origem permitida.

## Como reproduzir e resultados

Usar as campanhas FEAT-60 em estado inicial. As ações alteram os saves. Conferir no Novo jogo, na ficha do Cavaleiro, no resumo do Gladiador e nas composições de Defesa e Ataque. Para as ações abaixo, foram usados os módulos do cliente no navegador.

1. Consultar /catalog/classes. Textos idênticos à tabela do contrato, com 1, 2, 2 e 1 efeitos em knight, barbarian, swordsman e gladiator. Necromancer com lista vazia e descrição nula.
2. Comparar knight e knight-combat. Defesa 6 e 9. Em knight-group e two-knights, Defesa 9 e uma parcela Cavaleiro +2 por membro, inclusive o ajudante.
3. Em barbarian-14, -13 e -6, Ataque 7, 11 e 14. Em barbarian-heal, usar Poção Rubra. Vida 9 → 14 e Ataque 11 → 7.
4. Atacar uma vez por turno durante três turnos. Em swordsman, Precisão 71 e compras 1/1/0. Em swordsman-unarmed, 58 e 0/0/0.
5. Encerrar turnos em gladiator. Ataque 7/9/10/11/13/13. Um status nos ciclos 2 a 6 com mesmo statusId, sourceCardId nulo, warrior/gladiator e bônus 1/2/3/4/4. Em gladiator-next, vencer e revelar outro combate. Ciclo 1 com Ataque 7 e sem status.
6. Nas quatro campanhas locked do Guerreiro, Defesa 6, Ataque 7 com vida 6, Precisão 58 com espada e Ataque 7 sem status no ciclo 2, respectivamente.
7. Em arcane-smith, quatro opções extras na Espada Longa do Escudeiro (reposição 0098008a-5dd6-45cf-b722-3e0f83b83276). Aplicar fio-de-fiscal com extra. D20 14 ≥ 13, slot nulo, 6 → 4 lingotes, 300 → 200 ouro, 3 → 0 PA. Em locked-arcane-smith, zero opções extras e HTTP 409 ACTION_NOT_ALLOWED, enchantSlotUnavailable.
8. Enviar criações inválidas pelo cliente do Editor com slug próprio. Equipamento com extraEnchantment e item com combatAuraFlat retornaram 400 CONTENT_INVALID em effects.0.activation.0, “Variação de efeito desconhecida.” A Poção Rubra sem consumeSelf também apontou effects.0.cost. O primeiro envio sem slug só validou esse campo. As cartas originais permaneceram iguais. Conversão no formulário preservou os quatro conjuntos de efeitos, inclusive limit.

## Alcance

Sem correção de produto. A escolha é de quem reagiu mesmo fora da vez, e o backend resolve a do ajudante. Sem reprodução específica de reações simultâneas, provação ou tentativas após falha do D20. Sem suíte geral. Documentos compartilhados sincronizados, com os dois registros 1.169 preservados. Lotes 2 a 9 pendentes.
