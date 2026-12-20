# 12: README, CHANGELOG, página do pacote e versão 1.0.0

**What to build:** documentação da v1.0 (README em português sem GIFs, CHANGELOG `[1.0.0]` em inglês,
`docs/PACKAGE.md` em inglês, ROADMAP do F3 marcado) e a versão 1.0.0 commitada, sem tag. Ver "Documentação e
release" na [spec do F3](../spec.md).

**Blocked by:** 07, 08, 09, 10, 11

**Status:** done

- [x] README: status v1.0, instalação por URL do manifest, uso com fundo e iluminação, configurações, compatibilidade
      testada, limitações; sem GIFs.
- [x] CHANGELOG com `[Unreleased]` vazio e `[1.0.0]` (Added/Changed) em inglês.
- [x] `docs/PACKAGE.md` com o texto em inglês para o foundryvtt.com.
- [x] `module.json` e `package.json` em 1.0.0; manifesto com `readme`, `changelog`, `bugs`, `license`; teste do
      manifesto; o script de release aceita `v1.0.0`.
- [x] ROADMAP: itens dos agentes no F3 marcados; `npm run check` verde; commit `chore(release): v1.0.0` sem tag.

## Comments

- 2026-12-20: implementado no branch `feat/f3-polimento-v1` (testes antes, depois a implementação; reviewer aprovou 07–11, sugestão de normalizar o fundo no host aplicada). Checagens que só o Foundry mostra ficam no ticket 13 (gate G3).
