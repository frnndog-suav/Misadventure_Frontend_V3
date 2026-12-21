# 439 — T-306 — Classe enxuta no Novo jogo e modal do avatar mais largo

2026-12-21 · FEAT-39 · REQ-288 · D-159 · concluída com MSW

Pedido do autor sobre a etapa Classe e o modal "Avatar". Respostas do autor: o parágrafo de mecânicas é a `description` existente; a afinidade da especialização mostra reforçados e adicionais com rótulo; especialização como parágrafo sem cartão e sem ambientação; modal com 4 colunas e até 56rem.

Em `NewGameClass.tsx`, "Introdução" e "Outras afinidades" saíram. A `description` fica logo abaixo do nome, sem título. "Atributos principais" ganhou o `HelpBadge` com o tooltip da D-159 (README 8.5). Cada especialização virou `SpecializationEntry`: nome, descrição e as linhas "Reforça:" e "Adiciona:" (grupos de ícones com nome acessível; o rótulo sem atributos não aparece). Saíram `otherLevels`, o cartão de especialização e os estilos de `.new-game__affinities`. `affinity.ts` continua em uso pela Build e pelo Editor.

O modal do avatar recebe `backdropClassName="new-game__avatar-backdrop"`, e o CSS dá `inline-size: min(56rem, 92vw)` e 4 colunas (2 abaixo de 40rem).

Os testes novos falharam pelo motivo certo (sem o "?" e com o texto de ambientação ainda na tela). Depois passaram os 982 testes de `src/features/party` e `src/ui`, typecheck, ESLint, guarda de `src/` e Prettier, e os 18 e2e de `new-game.spec.ts` (Chromium, MSW), incluindo o modal com largura acima de 700 px e 4 colunas.

Sem mudança de contrato nem do MSW. A tela só mostra o parágrafo de mecânicas e os das especializações quando esses textos estão preenchidos no Editor (no print do autor, o Alquimista não tinha).

## Validação com o backend real (2026-12-21)

Backend em `http://localhost:3333` (o `http://localhost:3000` informado não respondeu; o CORS só aceita `http://localhost:5173`). App em 5173 com `VITE_USE_MOCKS=false`, verificado com Playwright fora da suíte.

- Modal "Avatar": 896 px de largura e 4 colunas em 1600×900; 2 colunas em 600 px, sem rolagem horizontal; 18 retratos carregados.
- Classe Alquimista (sem `description`, pontos ou especializações no backend): só "Atributos principais"; nenhum parágrafo vazio; sem "Introdução" e "Outras afinidades". Tooltip com o texto da D-159.
- **Defeito encontrado e corrigido:** o "?" aparecia como um círculo escuro vazio. `.campaign button` (`src/index.css`) dava padding, borda e fundo ao botão, e a imagem ficava com 0 px. O MSW não pegou porque o e2e só conferia o tooltip. Correção em `NewGame.css` (`.new-game button.help-badge`), como o Editor já faz em `EditorPage.css`. O e2e agora confere a largura da imagem (> 16 px). Não rodei o e2e novo antes da correção para vê-lo falhar.
- Depois da correção: o "?" aparece com 24 px no backend real; os 18 e2e de `new-game.spec.ts`, ESLint e Prettier passam.

Pendente de conteúdo, não de código: o backend não tem textos nem especializações em nenhuma classe, então o parágrafo de mecânicas e as linhas "Reforça:"/"Adiciona:" só foram vistos com MSW.

Commit sugerido: `feat/t-306 lean class step and wider avatar modal`
