# 13: Arquivo inválido, ausente ou com erro

**What to build:** a **3D model page** trata todos os casos em que não há modelo para mostrar. Extensões fora de
`.glb`/`.gltf` são recusadas pelo modelo de dados com mensagem traduzida. Sem arquivo, aparece "Nenhum modelo
escolhido" (e, para quem pode editar, "Edite a página para escolher um arquivo .glb") sem abrir WebGL. Enquanto baixa,
"Carregando…". Se falhar, uma de três mensagens dentro do **viewer**: arquivo não encontrado, servidor bloqueou o
acesso (CORS) ou arquivo inválido/corrompido, com o detalhe técnico no console. As regras ficam num módulo puro, sem
Foundry. Ver "De onde pode vir o arquivo" e "Estados, erros e desempenho" na [spec do F1](../spec.md).

**Blocked by:** 10 (Página de modelo 3D mostrando um GLB)

**Status:** done

- [x] Regras puras com testes unitários: extensões aceitas e recusadas (maiúsculas, query e âncora na URL, sem
      extensão), padrões do esquema, troca de `src` zera `initialView`, classificação de erro em não encontrado /
      bloqueado (CORS ou rede) / inválido, cada um com sua chave de tradução.
- [x] O modelo de dados recusa extensão inválida com mensagem traduzida e o campo volta ao valor anterior.
- [x] Qualquer caminho ou URL é aceito (pasta Data, S3, Forge, URL colada); nada é bloqueado por origem.
- [x] Página sem arquivo: aviso no lugar do **viewer**, segunda frase só para quem pode editar, nenhum contexto WebGL.
- [x] Estado "Carregando…" visível enquanto o arquivo baixa.
- [x] As três mensagens de erro aparecem no lugar certo, traduzidas, e o erro original vai para o console.
- [x] `npm run check` verde.
- [x] Checagem manual: extensão `.fbx` recusada; caminho inexistente; URL externa sem CORS; arquivo `.glb` corrompido;
      página nova sem arquivo.

## Comments

- From the ticket 10 review: in `src/foundry/model-page-sheet.js` (`#loadModel`), when no loader matches the new
  `src`, the previous model stays on screen and `#loadedSrc` is already set to the new `src` (it is updated before the
  loader lookup and before the load succeeds). Handle this here: clear the old model and show the error state, and
  only treat a `src` as loaded once it is (or set it so a retry after an error reloads).
- Do review do ticket 11: enquanto o modelo ainda carrega, "Salvar vista atual como inicial" gravaria a câmera padrão
  ou a vista antiga. Com o estado "Carregando…", esconder ou desabilitar salvar até o modelo carregar.
- 2026-12-18: implementado no branch `feat/f1-page-states` (testes `7499236`, implementação `9e11ac8`). O reviewer pediu
  mudanças (padrões do esquema nas regras puras, trim do `src`, regra de extensão única, região viva fixa para o
  status); corrigido em `1664bf4` (testes) e `389494a`. Re-review: APPROVE. Falta a checagem manual.
- 2026-12-19: checagem manual feita na verificação do G1 (ticket 16). Status `done`.
