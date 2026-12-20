# 08: Modos com opções declaradas e seletor de modo na edição

**What to build:** na ficha de edição de uma **3D model page**, o GM escolhe o modo de exibição num seletor e vê os
campos de opção que o próprio modo declara; o leitor vê a página no modo escolhido com as opções resolvidas
(padrões, limites). Prefactor do turntable: o contrato `DisplayMode` ganha `label` e `options` opcionais e um helper
puro no core resolve as opções salvas. Ver "Modos com opções declaradas" na [spec do F2](../spec.md).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Helper puro no core: completa padrões, converte tipos, limita `min`/`max`, troca escolha inválida pelo padrão,
      descarta chaves desconhecidas; testes unitários para cada caso.
- [x] A ficha de leitura passa ao `setMode` as opções já resolvidas; modo desconhecido cai em órbita.
- [x] Edição: select "Modo de exibição" com os modos registrados (rótulo traduzido ou id) e campos gerados dos
      descritores (número, caixa, lista), gravados em `system.modeOptions.<key>`; trocar o modo mostra os campos dele.
- [x] Nenhum `if` por id de modo em `src/foundry` ou `src/core` (regra de ouro 3).
- [x] `docs/ARCHITECTURE.md`: contrato de opções de modo.
- [x] Chaves i18n em `en` e `pt-BR`; `npm run check` verde.

## Comments

- 2026-12-19: implementado no branch `feat/f2-obj-turntable-robustez` (testes antes, depois a implementação; reviewer por lote). Checagens que só o Foundry mostra ficam no ticket 15 (gate G2).
