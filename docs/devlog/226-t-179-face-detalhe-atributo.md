# 226 — T-179 — Face e detalhe das cartas de atributo

- **Data** 2026-12-03
- **Horas da sessão** `null`
- **Referências** FEAT-38, REQ-182 e D-83 da SPEC-FRONTEND v1.72, CONTRATO v1.56 §3.38 e devlog 225.

A face mostra a arte e o título do tipo: Atributo Básico, Atributo Sinérgico ou Atributo Aprimorado. As básicas padrão usam o fundo e o ícone centralizado de `ICONS_ATTRIBUTE`. As exclusivas usam a URL da arte vinculada e recorrem à arte genérica “?” em caso de URL ausente ou com falha. A ampliação mostra os atributos e efeitos e permite consultar raridade, texto de ambientação e ajuste de preço.

- `src/ui/cards/` reúne a face compartilhada, a composição do fundo com o ícone, a ampliação e os testes com classificação local explícita. Para cartas legadas e a prévia do formulário atual, básicas sem vínculo usam a apresentação padrão.
- `src/features/party/` usa a face na mão, no mercado, no cofre, na build, nas pastas de TCG, no deck inicial e no resultado de booster. Nomes, quantidades e controles continuam disponíveis nas linhas das operações.
- `src/lab/editor/` usa a mesma face na mesa, no visualizador e na prévia do formulário. A ampliação dá acesso aos atributos e efeitos. A prévia acompanha a arte selecionada.

Passaram 796 testes em 33 arquivos de `src/ui/cards`, `src/lab/editor` e `src/features/party`. A cobertura inclui a correspondência dos nove ícones, os três títulos, a arte vinculada, a ausência ou falha de URL e os pontos de integração. O build de produção incluiu os dez WebP locais e emitiu o aviso de tamanho do bundle JavaScript. O ESLint dos arquivos TypeScript alterados e o `git diff --check` passaram.

**Roteiro com fixtures.** No Editor, abra uma básica padrão e confira o fundo com o ícone centralizado e o título “Atributo Básico”. Vincule uma imagem e confira a troca de arte na prévia. Bloqueie o carregamento dessa URL para conferir o “?”. Use o menu de contexto da prévia para consultar atributos e efeitos. Na partida com fixtures, confira a mesma face na mão e nas listas de mercado, cofre e build, com os controles fora da carta.

A integração da classificação pela API e a validação de publicação pertencem à T-180. A edição de build e posse segue na T-181. A validação com a API real fica na T-182.
