# Ícones ao trocar de carta ou inimigo

- Data: 2026-12-16
- Horas: null

Continuação do diagnóstico do registro 364. Em `CardFrame.tsx`, a chave de cada ícone combina posição e rótulo para distinguir tipos repetidos na mesma fileira. Os dados cadastrados permanecem intactos.

Em `CardViewer.test.tsx`, os dois testes novos reproduziram dois dragões residuais ao trocar de carta ou usar a seta para mudar de inimigo. Após a correção, a fileira do inimigo sem o tipo Dracônico não contém dragões. Passaram 77 testes em cinco arquivos e a verificação de tipos. A coleção da captura não foi testada no navegador.
