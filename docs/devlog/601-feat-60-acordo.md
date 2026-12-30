# 601 — FEAT-60: acordo dos lotes 0 e 1

**Data:** 2026-12-30 · CONTRATO v1.196 · ROADMAP v1.167 · README B.39 · Horas `null` · aguardando revisão

## Objetivo

Registrar o aceite do autor à proposta do backend (CONTRATO v1.194) para os efeitos das especializações: base e Guerreiro. Só documentos; nenhum código mudou.

## Decisões

- Seção `acordado`, sem mudança de formato nem de cenários.
- Os quatro esclarecimentos foram respondidos no CONTRATO v1.196: status único do Gladiador; `combatEffectActivated` nos efeitos automáticos do Espadachim e do Gladiador; Cavaleiro, Bárbaro e a Precisão do Espadachim só em `modifierBreakdown`; textos do Guerreiro em CONTEUDO-CLASSES v1.3.

## O que falta para o cliente aceitar os formatos

- **`src/api/effects.ts`:** os quatro gatilhos, as duas ativações, `limit`, `sourceCardId` nulo e `sourceSpecialization`. Um gatilho desconhecido em `GET /catalog/classes` invalida a lista inteira.
- **`src/api/combat.ts`:** a origem `specialization` em `effects`, `unavailableOptions` e `triggeredEffectChoice`.
- **`src/lab/editor/cardFormValues.ts`:** `EffectForm` não guarda `limit`; salvar a carta o apagaria.
- **`EffectsPanel.tsx`, `CombatArena.tsx` e `PartySession.tsx` (`src/features/party/`):** supõem que todo efeito ou status vem de uma carta.

## Onde a `description` precisa aparecer

- **Falta:** escolha da provação (`QuestPanel`), resumo do host (`HostSummary`), ficha completa do host (`MemberState`, em `PartySession`) e ficha do ajudante (`HelperSheet`). Nas fichas, junto da situação da trava.
- **Já aparece:** etapa Classe do Novo jogo e formulário de classes do Editor.
- **Não precisa:** composição dos modificadores (o rótulo vem pronto) e status (usa o `text` dele).

## Backend

Nada pendente do backend para o cliente começar. O backend não publica os formatos novos antes do aviso de alinhamento do frontend.

## Próximo passo

Planejar na spec a aceitação dos formatos e os textos nas telas, com autorização do autor.
