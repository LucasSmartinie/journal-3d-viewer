# 10: Revisão das strings pt-BR/en e teste de guarda

**What to build:** textos naturais nos dois idiomas ("Redefinir vista", "Giratório (turntable)") e um teste que
falha se um idioma perder chave, placeholder ou deixar texto vazio. Ver "Strings" na [spec do F3](../spec.md).

**Blocked by:** 07, 08, 09 (as chaves novas já existem)

**Status:** done

- [x] pt-BR "Redefinir vista" e "Giratório (turntable)"; README acompanha.
- [x] Teste: nenhuma string vazia; mesmos placeholders `{...}` em cada chave nos dois idiomas.
- [x] `npm run check` verde.

## Comments

- 2026-12-20: implementado no branch `feat/f3-polimento-v1` (testes antes, depois a implementação; reviewer aprovou 07–11, sugestão de normalizar o fundo no host aplicada). Checagens que só o Foundry mostra ficam no ticket 13 (gate G3).
