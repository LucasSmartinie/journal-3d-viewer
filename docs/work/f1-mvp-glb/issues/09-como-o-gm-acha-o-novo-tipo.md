# Como o GM acha o novo tipo de página

Type: grilling
Blocked by: —
Status: resolved

## Question

Como a **3D model page** aparece para o GM no fluxo "nova página" do diário: qual o nome traduzido do tipo
(en / pt-BR), ícone, dica (`TYPES.HINTS`), e se a página nova já abre na ficha de edição com o FilePicker em
destaque. Também: o que acontece com o comando do protótipo do cubo (`api.openPrototype`) quando ele for removido.

## Answer

Decidido com o orquestrador em 2026-12-18. Fatos do Foundry 14.371: o diálogo "Nova página"
(`client/documents/abstract/client-document.mjs`, `createDialog`) lista os tipos por `typeLabels`, mostra
`typeHints` quando a chave `TYPES.HINTS` existe e, depois de criar, abre `doc.sheet` (a ficha de edição) sozinho.

1. **Rótulo do tipo**: "Modelo 3D" (pt-BR) / "3D Model" (en), curto como os tipos do core, na chave
   `TYPES.JournalEntryPage.journal-3d-viewer.model`. O termo completo **3D model page** continua no glossário, na
   documentação e no título da ficha.
2. **Dica** (`TYPES.HINTS.JournalEntryPage.journal-3d-viewer.model`): pt-BR "Mostra um modelo .glb ou .gltf que
   cada jogador gira na própria tela."; en "Shows a .glb or .gltf model that each player rotates on their own
   screen."
3. **Ícone**: `fa-solid fa-cube` em `CONFIG.JournalEntryPage.typeIcons` e em `window.icon` da ficha.
4. **Página nova**: o Foundry já abre a ficha de edição. A ordem é a do core: nome, nível do título e categoria,
   depois o arquivo com a dica de `.glb`. Nenhum comportamento extra.
5. **Protótipo do cubo**: removido por completo (janela, `api.openPrototype`, chave de tradução e seção do README).
   A API pública mantém `loaders` e `modes`.
