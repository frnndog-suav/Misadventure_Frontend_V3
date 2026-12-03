# 225 — FEAT-38 — Cartas de atributo e edição de build

- **Data** 2026-12-03
- **Horas da sessão** `null`
- **Referências** SPEC-FRONTEND v1.72, ROADMAP v1.46, CONTRATO v1.54 (§3.38, proposta FE) e README §4.3.

O autor confirmou face com arte e título do tipo em todas as superfícies, inclusive na prévia do Editor. A ampliação permite consultar atributos e efeitos. Básicas padrão usam fundo e ícones locais. Básicas exclusivas, sinérgicas e aprimoradas usam arte vinculada. A arte genérica “?” cobre arte exclusiva indisponível.

A build oferece básicas padrão ilimitadas na montagem ou edição. Básicas exclusivas contam por unidade e podem ser usadas até o estoque possuído. Sinérgicas e aprimoradas são adquiridas durante o jogo, contam por unidade e respeitam o teto vigente de seu tipo. Boosters só podem oferecer cartas de atributo exclusivas.

Arquivos atualizados: README, SPEC-FRONTEND, ROADMAP, CONTRATO e índice do devlog. Conferidos a implementação atual de `AttributeCard`, o formulário do Editor e os campos de catálogo e arte. A etapa é documental.

A retomada visual é a T-179 com fixtures locais. T-180 e T-181 aguardam a definição de classificação, publicação, posse e compatibilidade com dados existentes. T-182 valida os fluxos com API real. Casos de borda previstos: URL de arte quebrada e tentativa de usar 8 cópias de uma básica exclusiva com 7 possuídas.

O autor aprovou a revisão do backend. O CONTRATO v1.55 detalha os formatos e cenários aprovados. O README §4.4 registra o pré-pronto como composição de básicas padrão no cofre e o tratamento de estoque ao guardar ou desmontar decks. ROADMAP v1.47 acompanha o retorno. T-180 e T-181 aguardam a confirmação da §3.38 pelo backend. Horas desta etapa: `null`.

O backend confirmou a FEAT-38 como acordada no CONTRATO v1.56 (§3.38). As cópias integrais de CONTRATO v1.56 e ROADMAP v1.48 foram sincronizadas e conferidas por SHA-256. O README permanece na revisão B.23. T-179 segue com fixtures locais. T-180 e T-181 estão liberadas pelo acordo. T-182 aguarda a implementação e os dados de teste do backend para validação com a API real e MSW desligado. Horas desta etapa: `null`.
