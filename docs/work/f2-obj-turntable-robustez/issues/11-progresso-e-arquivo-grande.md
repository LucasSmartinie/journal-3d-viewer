# 11: Progresso do carregamento e aviso de arquivo grande

**What to build:** enquanto o modelo baixa, o leitor vê "Carregando… 42%" (ou "Carregando… 3,2 MB" sem tamanho
conhecido). Na edição, um arquivo acima de 50 MB mostra o aviso para comprimir com gltf-transform. Ver "Progresso,
arquivo grande e enquadramento" na [spec do F2](../spec.md).

**Blocked by:** 10 (OBJ com MTL, mtllib e avisos parciais), que também mexe nos loaders e no estado do viewer

**Status:** ready-for-agent

- [ ] Loaders GLTF e OBJ repassam `onProgress(loaded, total)`; contrato no ARCHITECTURE.md.
- [ ] Formatação pura do progresso (% ou MB, separador decimal pelo idioma passado) com testes.
- [ ] Status "Carregando" atualiza o texto sem re-renderizar a página.
- [ ] `LARGE_MODEL_BYTES` (50 MB) puro e testado; a edição faz HEAD e mostra o aviso; falha no HEAD = nada.
- [ ] Chaves i18n em `en` e `pt-BR`; `npm run check` verde.
