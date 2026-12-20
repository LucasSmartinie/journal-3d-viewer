# 11: Workflow de release que gera o zip

**What to build:** empurrar a tag `vX.Y.Z` cria a release no GitHub com `module.zip` e `module.json` (download da
própria tag), depois de `npm run check` e das verificações de versão e CHANGELOG. Ver "Documentação e release" na
[spec do F3](../spec.md).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Script Node com funções puras testadas: lista de arquivos, tag × versões de `module.json`/`package.json`, seção
      do CHANGELOG, manifesto publicado com `download` por tag (`manifest` intacto).
- [ ] A função principal monta `release/stage/` só com os arquivos da lista, `release/module.json` e
      `release/notes.md`; testada contra um diretório temporário; falha com mensagem clara se algo não bate.
- [ ] `.github/workflows/release.yml` (tag `v*.*.*`, `contents: write`, `npm ci`, `npm run check`, script, `zip`,
      `gh release create`); teste garante que ele chama o script; `release/` no `.gitignore`.
- [ ] `npm run check` verde.
