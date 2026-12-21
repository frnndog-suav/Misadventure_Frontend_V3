# 434 — T-299 — Classe e arte dos atributos

2026-12-21 · FEAT-39 · REQ-285 (dois primeiros critérios) · D-157 · concluída com MSW

NewGameClass e NewGame.css separam os atributos principais (64 px, nome abaixo) das outras afinidades (32 px por nível), exibem a introdução e as listas recebidas do catálogo e mantêm a rolagem sem barra. AttributeIcon usa o mapa attributeIcons e preserva o rótulo e o tooltip.

Os dois testes novos falharam antes da implementação. Depois passaram os 60 testes de NewGame e AttributeIcon, o typecheck, o ESLint e os dois cenários da etapa Classe em new-game.spec.ts no Chromium com MSW. Prettier aplicado.

Com Guerreiro, o teste confere as frases, os três atributos principais, a arte carregada, o tooltip de Força e as quatro especializações. Em janela baixa, Voltar ao topo restaura a coluna. Para Ladino sem conteúdo opcional, o teste de componente confirma que nenhum subtítulo aparece.

O Editor fica para T-300 e a validação real para T-302. Sem alteração de contrato.
