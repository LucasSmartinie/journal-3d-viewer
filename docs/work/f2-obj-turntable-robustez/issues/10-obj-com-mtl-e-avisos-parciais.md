# 10: OBJ com MTL, mtllib e avisos parciais

**What to build:** o GM escolhe um `.obj` (e, opcionalmente, o `.mtl`, campo visível só para OBJ, com dica sobre
texturas e Media Optimizer). O leitor vê o modelo com materiais; se o `.mtl` faltar, vê o modelo cinza; se texturas
faltarem, o módulo tenta `.webp` e o nome normalizado e, se não achar, tira o mapa quebrado. Uma linha discreta no
**viewer** avisa o que faltou. Ver "OBJ + MTL" na [spec do F2](../spec.md).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `src` aceita `.glb`, `.gltf`, `.obj`; `mtl` aceita vazio ou `.mtl`; mensagens e dica do tipo atualizadas.
- [x] Campo `mtl` só aparece para `.obj`, com a dica de texturas/Media Optimizer.
- [x] Funções puras testadas: extrair `mtllib`, URLs alternativas de textura (`\`→`/`, `.webp`, nome normalizado).
- [x] Loader OBJ: `mtl` vazio usa o `mtllib` da pasta do OBJ; `.mtl` ausente não rejeita e devolve
      `materialsMissing`; texturas que faltam viram `texturesMissing` com contagem e o mapa sai do material.
- [x] Contrato do loader com `warnings` opcional (ARCHITECTURE.md); a ficha traduz e mostra a linha de aviso.
- [x] Automatic framing testado com OBJ em memória (minúsculo, gigante, fora da origem).
- [x] Chaves i18n em `en` e `pt-BR`; `npm run check` verde.

## Comments

- 2026-12-19: implementado no branch `feat/f2-obj-turntable-robustez` (testes antes, depois a implementação; reviewer por lote). Checagens que só o Foundry mostra ficam no ticket 15 (gate G2).
