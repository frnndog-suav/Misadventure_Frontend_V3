# 471 — T-329 — Fases e ataque anunciado na API real

2026-12-23 · FEAT-47 · REQ-302 e REQ-303 · D-170 · SPEC 2.141

Validação HTTP com Vitest avulso em Node, schemas do frontend e takePartyAction, sem MSW nem navegador. GET /health em localhost:3347 confirmou 1.147. Campanhas selecionadas pelos IDs do autor. Os oito cenários passaram.

1. Leitura e exportação mantiveram fases 70 e 30, valores e ordem. A carta sem fases permaneceu sem a chave.
2. As 17 variações inválidas retornaram 400 CONTENT_INVALID com caminhos e mensagens previstos. A leitura após cada recusa confirmou a carta intacta.
3. Habilidade Direcionada de inimigo retornou telegraphed true quando marcado e false quando omitido. Com both e true, 400 CONTENT_INVALID em telegraphed.
4. limite-exato manteve fase 0 em 100 e 70. Em 69 entrou na fase 1 após o dano. Ataque 6 → 8 e defesa 3 → 2.
5. duas-fases entrou nas fases 1 e 2 em ordem ao cair para 25. A cura até 75 manteve a fase 2.
6. anuncio conservou o anúncio de fixture.t47-slam no GET após o ataque básico, com Vigor 10. A execução atingiu o alvo anunciado por 9 e o ataque básico por 1. Vigor 7 e anúncio nulo.
7. silencio e perde-turno cancelaram na mesma resposta com silenced e turnSkipped, respectivamente. Vigor 10 e anúncio nulo nos dois casos.
8. alvo-fugiu exigiu Idempotency-Key conforme o contrato de ajudantes. Com a chave, a fuga cancelou o anúncio pendente por noTarget. Só o ataque básico atingiu o ajudante (4). Ele também fugiu e o combate terminou. O script tentou ler o combate já nulo após guardar as transições. A verificação separada dessas transições passou.

As coleções e habilidades temporárias foram excluídas e os GETs retornaram 404. As campanhas avançaram. Uma repetição requer novos estados iniciais.

CONTRATO 1.148 e ROADMAP 1.114 registram a validação. Falta o autor repassar o resultado ao backend para fechar a T-236.
