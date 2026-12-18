# T-277 — Leitura das cartas

2026-12-17 · horas: null · REQ-272 · D-149 · frontend verificado, conteúdo pendente

Referências de disposição enviadas pelo autor — [título e alvo](assets/399/ponto1.png), [habilidade](assets/399/ponto2.png) e [seções](assets/399/ponto3.png).

O CardFrame neutraliza a margem de h3 do editor, centraliza a faixa do nome e separa os títulos entre colchetes. O cardFace omite o rótulo de alvo e usa as marcas unânimes de effects e effectsPerUnit separadamente. A habilidade e Amplificar usam os termos e valores dos efeitos. Marcas ausentes ou conflitantes mantêm valores neutros. Atualizado o guia de geração de cartas § de redação do alvo.

Antes da mudança, 11 falhas unitárias e falha do cenário do editor. Após os ajustes, 122 testes passaram em CardFrame, cardFace, BlacksmithFields e TermText. TypeScript passou. No Chromium com MSW, a prévia do editor passou após corrigir o desvio de 3,6 px da montaria. Nos nove tipos isolados, os centros do título longo e do ícone coincidiram em repouso e durante a rolagem.

Na coleção local 123-123-123, Aura Glacial tem duas marcas buff. Golpe Rápido ainda diz “O alvo”. Retomar após a revisão de conteúdo do backend, conferindo o sujeito nas descrições e os destaques na prévia com os dados atualizados. Contrato 1.106 sem alteração.

## Validação integrada em 2026-12-17 · horas: null

Chromium, Editor em localhost:5173, VITE_USE_MOCKS=false, zero service workers, API localhost:3333. A API anunciou 1.105 em /health, enquanto o contrato local e o retorno da equipe indicam 1.106.

- Na coleção 123-123-123, Golpe Rápido identifica o oponente, Aura Glacial destaca “15% menos” como benefício e Onda de Freezer separa o dano coletivo da resistência de quem usa. A Alabarda mostra −10% como penalidade.
- Uivo de Caça em A Capa Uiva e Golpe Rápido no popover não exibem alvo no cabeçalho. A tabela técnica mantém o campo. As quatro montarias da coleção não têm habilidades. Conferidas sete habilidades nas seis montarias de t192-healing, sem alvo no cabeçalho. Efeitos imediatos sem marca permanecem neutros.
- Nos 12 Amplificar, Poder tem destaque e tooltip. Os 12 textos começam com “Você pode descartar”, sem o termo Amplificar exigido pelo REQ-269. Os bônus +4 a +10 ficam neutros porque effectsPerUnit está vazio. Revisar a redação no backend e decidir o destaque exclusivo do ganho direto por powerPerUnit, sem atribuir marca a efeitos imediatos.
- Observação independente na abertura das informações da Adaga. GET /catalog/cards/123-123-123.lingote-de-latao retornou 404. A habilidade abriu normalmente.
- T-277 aberta. Instâncias temporárias do Vite encerradas e portas 5173 e 5197 liberadas.

## Revalidação integrada em 2026-12-17 · horas: null

Backend 220. GET /health confirmou 1.106 em localhost:3333. Chromium em localhost:5173 com VITE_USE_MOCKS=false e zero service workers. A origem alternativa 5197 foi recusada por CORS. Ambas as portas foram liberadas.

- Nas 12 cartas da coleção 123-123-123, a prévia e o popover reproduziram amplify.text com Amplificar destacado e a dica de custo opcional ao passar o mouse.
- Os 12 ganhos de +4 a +10 têm powerPerUnit positivo e effectsPerUnit vazio. Pela D-149, mantivemos os números neutros. Colorir o parágrafo inteiro também poderia destacar o limite de descartes. Se houver revisão visual futura, restringir o destaque ao bônus explícito de Poder. Na Besta, o dano imediato de 6 com mark null permaneceu neutro.
- O Editor agora resolve materiais pelo Lab em parts.tsx. Na Adaga, GET /lab/content/cards/123-123-123.lingote-de-latao retornou 200 e draft. A lista exibiu “1× Lingote de Latão” sem consultar o catálogo público para o material. Fora do Editor continua a consulta pública.
- BlacksmithFields.test.tsx reproduziu a falha antes da correção (ID em vez do nome). Depois passaram 99 testes em BlacksmithFields, CardFrame e cardFace, além do TypeScript. T-277 concluída.
