# 10: OBJ com MTL, mtllib e avisos parciais

**What to build:** o GM escolhe um `.obj` (e, opcionalmente, o `.mtl`, campo visível só para OBJ, com dica sobre
texturas e Media Optimizer). O leitor vê o modelo com materiais; se o `.mtl` faltar, vê o modelo cinza; se texturas
faltarem, o módulo tenta `.webp` e o nome normalizado e, se não achar, tira o mapa quebrado. Uma linha discreta no
**viewer** avisa o que faltou. Ver "OBJ + MTL" na [spec do F2](../spec.md).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `src` aceita `.glb`, `.gltf`, `.obj`; `mtl` aceita vazio ou `.mtl`; mensagens e dica do tipo atualizadas.
- [ ] Campo `mtl` só aparece para `.obj`, com a dica de texturas/Media Optimizer.
- [ ] Funções puras testadas: extrair `mtllib`, URLs alternativas de textura (`\`→`/`, `.webp`, nome normalizado).
- [ ] Loader OBJ: `mtl` vazio usa o `mtllib` da pasta do OBJ; `.mtl` ausente não rejeita e devolve
      `materialsMissing`; texturas que faltam viram `texturesMissing` com contagem e o mapa sai do material.
- [ ] Contrato do loader com `warnings` opcional (ARCHITECTURE.md); a ficha traduz e mostra a linha de aviso.
- [ ] Automatic framing testado com OBJ em memória (minúsculo, gigante, fora da origem).
- [ ] Chaves i18n em `en` e `pt-BR`; `npm run check` verde.
