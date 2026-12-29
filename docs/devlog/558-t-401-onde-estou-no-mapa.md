# 558 — T-401 — Onde estou e para onde posso ir no mapa

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.214 · Item 14 da revisão de voz · Tarefa aberta

O autor achou "Você está aqui" pequeno e pouco visível, e depois disse o mesmo de "Destino disponível". Os critérios estão na [T-401](../SPEC-FRONTEND.md#critérios-da-t-401).

## Decisões aprovadas pelo autor

- Estandarte flutuante acima da zona atual, com o texto sempre visível e uma seta.
- Zona atual elevada e com luz dourada, sem o contorno dos destinos. Destinos com brilho mais discreto.
- Sem seta na borda da tela quando a zona sai da vista: "Centralizar em mim" já atende.
- "Destino disponível" também precisa melhorar. A forma não foi definida: a etiqueta com ícone e "Pode ir" é proposta do agente, para avaliação.

Rejeitadas: só aumentar o selo atual (cobre a arte), escurecer as outras zonas (atrapalha planejar o caminho) e marcar só a moeda (confuso com vários jogadores).

## Achados na leitura do código

- As duas indicações usam a letra pequena (`--text-sm`) dentro da peça, junto das moedas.
- A zona atual com ações recebe também o contorno de interação, igual ao dos destinos.
- O intervalo entre as peças já abriga as setas de direção. A posição do estandarte precisa ser testada na tela.

## Backend

Nenhuma dependência.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-400 and t-401 plan map token summary and location markers`
