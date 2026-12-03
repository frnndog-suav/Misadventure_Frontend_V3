# 216 — T-176 — Revisão da proposta de contrato da FEAT-37

- **Data** 2026-12-03 · **Spec** v1.69, REQ-177 e REQ-180 · **Retomada** registro 215

- A cópia integral da v1.49 do backend serviu de base. A v1.50 preserva as rotas, envelopes e valores de limite propostos e acrescenta esclarecimentos sobre apelidos na importação, soma de posições, referências elegíveis e diferenças entre prévia e gravação.
- Os novos cenários incluem preservação de apelido ao importar o mesmo hash, limite de 501 posições e dependência de um item futuro ou de uma unidade que falha ao gravar.
- Arquivos atualizados: `CONTRATO.md` v1.50, `ROADMAP.md` v1.42 e registros do devlog. Revisão documental contra a spec e as seções FEAT-31 e FEAT-35. Sem execução de cenários de backend nesta etapa.

## Acordo do backend

- O backend confirmou a FEAT-37 no CONTRATO v1.51 e aceitou os três cenários adicionais da v1.50. CONTRATO v1.51 e ROADMAP v1.43 foram copiados integralmente e comparados por hash com os originais.
- A spec v1.70 encerra a T-176 e libera a T-177 para implementar cliente, MSW e interface. T-171 e as partes de T-172 a T-175 cobertas pelo contrato vigente também podem seguir. A validação com a API real na T-178 aguarda a entrega do backend.
