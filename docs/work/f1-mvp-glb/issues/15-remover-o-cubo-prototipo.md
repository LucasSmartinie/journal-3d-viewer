# 15: Remover o cubo protótipo e alinhar a documentação

**What to build:** o módulo deixa de ter o cubo de teste do G0. Saem a janela do cubo, o comando `api.openPrototype`,
a chave de tradução dele e a seção do README que explica o teste. A API pública continua com `loaders` e `modes`. A
skill `threejs-viewer` é revisada para não contradizer a [spec do F1](../spec.md) (**initial view** opcional,
**automatic framing**, preset `studio`, ciclo de vida na ficha).

**Blocked by:** 10 (Página de modelo 3D mostrando um GLB)

**Status:** done

- [x] Nenhuma referência ao cubo protótipo no código, nas traduções ou no README; `api.openPrototype` não existe mais.
- [x] `api.loaders.register/list` e `api.modes.register/list` continuam funcionando.
- [x] README explica como criar uma **3D model page** em vez do teste do cubo.
- [x] Skill `threejs-viewer` coerente com a spec e com o `GLOSSARY.md`.
- [x] `npm run check` verde.

## Comments

- 2026-12-18: implementado no branch `feat/f1-remove-prototype` (testes `aafb35e`, implementação `3daa599`). Reviewer:
  APPROVE; nomes de campos do diagrama do ARCHITECTURE corrigidos depois. Histórico do G0 mantido em CHANGELOG, ROADMAP
  e CLAUDE.md. Sem checagem manual própria: entra na verificação do G1 (ticket 16).
- 2026-12-19: checagem manual feita na verificação do G1 (ticket 16). Status `done`.
