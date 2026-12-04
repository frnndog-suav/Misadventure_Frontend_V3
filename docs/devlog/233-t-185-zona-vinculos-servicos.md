# 233 — T-185 — Zona, vínculos e serviços

- **Data** 2026-12-04 · **Spec** v1.75, REQ-188 · **Contrato de referência** v1.58.
- **Retomada** Devlog 232 e planejamento 230.
- **Horas da sessão** `null`.

## Implementação

- `CardForm.tsx`, `ZoneReference.tsx`, `cardFormValues.ts` e `EditorPage.css` mostram os nomes dos vínculos, permitem filtrar por nome ou ID, remover e reordenar e oferecem cadastro em um diálogo sobre a zona. O formulário da zona conserva os dados quando o diálogo fecha ou o cadastro falha. Os controles explicam os serviços, a ordem das listas e as ações da zona. A forma das setas aparece apenas para duas setas e o corpo envia `null` com as demais contagens.
- `api/editor.ts` reutiliza as consultas da FEAT-36 para obter as cartas das coleções e aproveitar o cache do Editor. A criação e a publicação em contexto usam as rotas da FEAT-31 e a atualização das consultas após a mutação. `mocks/handlers.ts` devolve os itens e montarias cadastrados nas consultas seguintes do Editor em MSW.
- A FEAT-15 limita missões à própria coleção. Para salvar uma zona publicada, a consulta filtra também missões em rascunho e as que já pertencem a outra zona publicada. As validações de Mercado, Estábulo e materiais no backend aceitam referências de outras coleções. O filtro usa os campos de tipo, categoria e preço retornados pelo Editor, além do tipo da zona para o Estábulo.
- As validações de zona do backend exigem Iniciar evento em todos os tipos e Usar cofre e Salvar ponto de respawn em zonas Urbanas. O Editor também bloqueia Treinar com mentor marcado em zonas Urbanas ou Habitadas, como definido no README §8.4.

## Pendência de contrato

A FEAT-15 exige que o destino da etapa de uma missão já exista ao criar o rascunho da missão. Para uma zona nova ou um título alterado ainda sem gravação, o cadastro em contexto funciona quando a etapa aponta a outra zona já cadastrada. Se a etapa aponta ao título que só existe no formulário principal, o POST da FEAT-31 é recusado com `400 CONTENT_INVALID` no caminho `stages.0.location.title`. O texto esperado pela leitura da implementação do backend é “Não há uma zona com esse título na coleção.” O mesmo pré-requisito se aplica a um tipo de destino ainda ausente.

O primeiro envio ao backend pediu a confirmação desse cenário conforme ROADMAP §2.

## Retorno do backend e validação integrada de missões

O backend confirmou o fluxo da v1.58. Grave primeiro a zona, mesmo em rascunho, depois cadastre a missão e salve o vínculo. Cadastrar a missão antes de gravar a zona exigiria mudança nas FEAT-15 e FEAT-31.

- A primeira execução no Chromium com MSW desligado encontrou uma divergência do frontend. O serializador incluía `imageUrl: null` no POST da missão e a API devolvia `400 CONTENT_INVALID` em `imageUrl`, com “Campo desconhecido.” O teste em `CardForm.test.tsx` reproduziu o envio indevido antes de `cardFormValues.ts` passar a omitir o campo, conforme a FEAT-35.
- Na repetição contra `http://localhost:3334`, com `/health` anunciando v1.57, o destino inédito devolveu `400 CONTENT_INVALID` em `stages.0.location.title`, com “Não há uma zona com esse título na coleção.” A mensagem ficou associada ao campo. Cancelar preservou identificador, título, tipo, local e setas da zona, com o vínculo vazio.
- Depois de gravar a zona como rascunho, cadastrar a missão em contexto devolveu `201` e `status: draft`. O seletor passou a oferecer a missão pelo nome e ID. Salvar o vínculo devolveu `200` com o ID em `questDeck`, e reabrir a página mostrou o nome da missão vinculada.
- A coleção temporária foi removida com `204`. A instância local de Vite foi encerrada e a porta 5173 foi liberada.
- Passaram 133 testes em três suítes afetadas, além de TypeScript, ESLint, Prettier e `git diff --check`.

## Verificação

- Os três primeiros testes do REQ-188 falharam pelos motivos esperados antes da implementação. Os testes do formulário e de serialização cobrem elegibilidade, vínculos em ordem, alteração de setas, ações obrigatórias, erro, cancelamento e criação de referência. O cenário de Chromium cadastra e vincula uma missão com destino já existente, conferindo a preservação do título da zona em edição.
- Passaram 352 testes em 13 suítes afetadas e cinco cenários no Chromium com MSW. TypeScript, ESLint, Prettier nos arquivos pertinentes e `git diff --check` passaram. A instância de Vite usada para os cenários foi encerrada e a porta 5173 foi liberada.
- Caso de borda para validação integrada em Chromium com a API real e MSW desligado. Comece uma zona com título inédito e, no seletor de Missões, cadastre uma etapa que aponta para esse título. A recusa atual deve identificar o destino e o cancelamento deve preservar o título e os demais dados da zona. O mesmo cadastro com destino existente deve retornar 201 e disponibilizar o vínculo.
