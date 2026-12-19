# 15: Remover o cubo protótipo e alinhar a documentação

**What to build:** o módulo deixa de ter o cubo de teste do G0. Saem a janela do cubo, o comando `api.openPrototype`,
a chave de tradução dele e a seção do README que explica o teste. A API pública continua com `loaders` e `modes`. A
skill `threejs-viewer` é revisada para não contradizer a [spec do F1](../spec.md) (**initial view** opcional,
**automatic framing**, preset `studio`, ciclo de vida na ficha).

**Blocked by:** 10 (Página de modelo 3D mostrando um GLB)

**Status:** ready-for-agent

- [ ] Nenhuma referência ao cubo protótipo no código, nas traduções ou no README; `api.openPrototype` não existe mais.
- [ ] `api.loaders.register/list` e `api.modes.register/list` continuam funcionando.
- [ ] README explica como criar uma **3D model page** em vez do teste do cubo.
- [ ] Skill `threejs-viewer` coerente com a spec e com o `GLOSSARY.md`.
- [ ] `npm run check` verde.
