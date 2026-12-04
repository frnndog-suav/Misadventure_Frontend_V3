# 231 — T-183 — Guia autossuficiente de geração de cartas

- **Data** 2026-12-04 · **Spec** v1.74, REQ-185 · **Contrato de referência** v1.58.
- **Retomada** Critérios do plano 230 aprovados pelo autor.
- **Horas da sessão** `null`.

## Entrega

- `docs/PROMPT-GERACAO-DE-CARTAS.md` reúne instruções de autoria, exemplos para os três fluxos de importação, tipos e enums das cartas e estruturas aninhadas de efeitos, habilidades, eventos, missões, classes e imagens. A seção de arte de eventos explicita que toda a imagem deve ficar livre de texto e interface. Os textos vêm separados para o jogo renderizar.
- `docs/SPEC-FRONTEND.md` registra a aprovação e a conclusão da T-183. O índice do devlog aponta para esta entrada.

## Verificação

- A checagem do REQ-185 falhou inicialmente porque o lote do guia cobria apenas Atributo. Depois, o teste temporário leu os três blocos JSON, verificou os nove tipos no lote de cartas, passou as cartas pelos schemas do catálogo, conferiu a forma executável do evento aleatório e validou os envelopes de coleção. A conversão das nove cartas do lote para uma coleção também passou pelo schema de exportação.
- A checagem do guia e os testes existentes de `CollectionTools.test.tsx` somaram 29 testes aprovados. A API real não foi consultada nesta etapa documental. A dimensão de exemplo é um rascunho parcial, com decks vazios.
- A T-184 é a próxima etapa do plano aprovado.
