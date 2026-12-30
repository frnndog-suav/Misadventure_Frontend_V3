# 609 — T-441 — Ambiente de teste descartável

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.255 · CONTRATO 1.205 · Horas `null`

## Objetivo

Testar o que já está pronto sem parar nem pesar no que roda localmente nos dois repositórios. Decisões do autor na D-211.

## Como funciona

- `npm run test-env:on` (`scripts/test-env.mjs`): confere o Docker e a porta 8090, gera as duas builds a partir do último commit (`git archive` direto para o Docker, sem pasta no PC), sobe banco, backend e jogo, e valida página, laboratório, API, coleção `123-123-123` e imagens. Se algo falha, apaga o que subiu.
- `npm run test-env:off`: apaga contêineres, imagens, rede, volumes e cache, e confere que nada sobrou.
- `npm run test-env:sweep`: apaga a sobra de um ambiente parado. Não toca num ambiente ligado.
- A build usa no máximo metade dos processadores.
- O banco fica na memória. As tabelas saem das migrações do commit do backend, porque a imagem dele não as aplica ao subir.
- As cartas editadas ficam num volume anônimo, apagado com o contêiner do backend.

## Arquivos

`scripts/test-env.mjs`, `test-env/Dockerfile`, `test-env/nginx.conf`, `src/main.tsx` (`VITE_INCLUDE_LAB`), `src/vite-env.d.ts`, `package.json`.

## Como verificar

1. `npm run test-env:on` e abrir http://localhost:8090: sem saves, com "Laboratório" no menu.
2. Criar um grupo com a coleção do autor e editar uma carta no Editor.
3. `npm run test-env:off`: a página não abre mais. Ligar de novo: sem o save e sem a edição.
4. O banco (5432), o backend (3333) e as imagens (8080) locais continuam no ar durante tudo.

## Checks

- Lint verde. `npm run test:build` verde: a build de release continua sem o laboratório.
- Build com `VITE_INCLUDE_LAB=true`: contém o laboratório e não contém o MSW.
- `docker buildx build --check` e `nginx -t`: sem erros. `sweep` sem ambiente: não faz nada.
- **Ainda não rodado:** ligar, desligar e reiniciar o PC de verdade. O autor pediu que o ambiente só ligue a pedido dele, então a T-441 fica aberta até a primeira vez.

## Backend

Nenhuma dependência. O repositório do backend não muda; só o último commit é lido.

## Commit sugerido

`feat/t-441 disposable docker test environment`
