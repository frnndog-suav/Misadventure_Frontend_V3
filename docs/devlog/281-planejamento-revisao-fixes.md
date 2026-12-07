# 281 — Planejamento da revisão do autor (pasta FIXES)

- **Data** 2026-12-07 · **Spec** v1.83, REQ-196 a REQ-217, D-84 a D-90, T-195 a T-212 · **Contrato** v1.76 (FEAT-39 e FEAT-40 `proposto (FE)`) · **Roadmap** v1.51.
- **Horas da sessão** `null`.

## Por quê

O autor entregou 22 pontos de revisão (o ponto 4 não existe: numeração do autor) com protótipos na pasta `FIXES/`, que valem só pelo arranjo. Antes de implementar, as dúvidas foram respondidas.

## Decisões do autor (2026-12-07)

- Avatar escolhido vai ao backend (FEAT-34). Avatares e fundos enviados pelo jogador ficam no backend; só o dono os usa, conferido a partir da FEAT-25 (`ownerId` reservado, `null` até lá).
- Builds do Novo jogo ficam no navegador; a build escolhida vai no `POST /parties`. Uma unidade de atributo = uma cópia da básica padrão.
- Textos das classes, afinidades em 4 níveis (essencial, alta, média, baixa), textos das especializações e capa de coleção vêm do backend e são editados no Editor.
- Textos de ajuda dos modificadores ficam no frontend.
- Animação: React Spring. Arrastar e soltar: dnd-kit (instalação aprovada).
- Membros viram acordeão no cabeçalho. Evento em sobreposição, fases pelo README. Tela de configurações nova (não existe rota hoje). Espaços de equipamento pelo README.
- Imagens: o melhor nos dois lados (FEAT-40 + carregamento sob demanda no frontend).
- Os 12 avatares do autor são conteúdo da galeria: vão para `assets-src/avatars/` e entram pelo Editor de avatares.

## Arquivos

`docs/SPEC-FRONTEND.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `CLAUDE.md` (stack), `.claude/skills/guia-visual/SKILL.md` e `.claude/agents/motion-dev.md` (React Spring por padrão).

## Dependência do backend

FEAT-39 e FEAT-40 precisam de confirmação do backend. As tarefas T-195 a T-208 seguem sem backend; T-209 a T-211 seguem com MSW; T-212 valida contra a API real.

## Commit sugerido

`docs/planning author review fixes`
