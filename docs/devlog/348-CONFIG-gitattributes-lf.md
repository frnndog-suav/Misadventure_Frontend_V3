# CONFIG — `.gitattributes` com LF no disco

- ID: CONFIG (fora das tarefas; pendência da [347](347-SEGURANCA-dependencias-e-e2e-instaveis.md))
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (revisão do autor em 2026-12-15)
- Spec e contrato: sem mudança

## Objetivo

O `format:check` acusava 6 arquivos da T-241 à T-244. O único problema era a quebra de linha: com `core.autocrlf=true`, o git grava CRLF no disco no Windows, e o Prettier espera LF. O conteúdo já estava formatado, e o `prettier --write` não gerou diferença no git. O mesmo voltaria a acontecer a cada checkout, pull ou merge.

## Decisão

Criar `.gitattributes` com `* text=auto eol=lf`, que vale para o repositório inteiro e passa por cima do `core.autocrlf` de cada máquina. Imagens e fontes ficam marcadas como `binary`. Foi autorizado pelo autor.

- Vantagem: LF no disco em qualquer máquina, de acordo com o Prettier.
- Desvantagem: editores do Windows muito antigos (o Bloco de Notas anterior a 2018) mostrariam os arquivos numa linha só. O VS Code não tem esse problema.

## Passos

```
git add --renormalize .     # nada mudou: os arquivos já estavam com LF dentro do git
# os 78 arquivos com CRLF no disco foram apagados e restaurados com git checkout
git ls-files --eol | grep -c "w/crlf"   # 0
npm run format:check                    # passou
```

## Arquivos

- `.gitattributes` (novo).
- Devlog: esta entrada.

## Como verificar

- `git ls-files --eol | grep "w/crlf"` não lista nada.
- `npm run format:check` passa.

## Backend

Nenhuma dependência. O backend pode adotar o mesmo arquivo se tiver o mesmo problema.

## Commit sugerido

`chore/add gitattributes with lf line endings`
