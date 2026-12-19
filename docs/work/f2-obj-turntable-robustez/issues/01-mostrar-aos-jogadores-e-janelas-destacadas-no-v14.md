# Como o V14 mostra mídia aos jogadores e destaca janelas

Type: research
Blocked by:
Status: resolved

## Question

Como o core do Foundry 14.371 implementa "Mostrar aos jogadores" (Show Players) na página de imagem: qual classe
abre a janela, como escolhe os jogadores, que mensagem de socket viaja e o que o jogador recebe (URL, uuid, título)?
Um módulo pode fazer o mesmo pelo seu próprio canal (`socket: true` no `module.json`, `game.socket`)? E como funciona
o `detachWindow` das ApplicationV2 no V14 (janela de navegador separada): o elemento muda de `window`/`document`,
o `IntersectionObserver`, `ResizeObserver` e `requestAnimationFrame` do `window` principal continuam valendo, e o
que um canvas WebGL precisa para funcionar ali?

## Answer

- "Show Players" no V14 = `Journal.showDialog(doc)` → `ShowToPlayersDialog` (todos ou checkboxes por usuário, ownership
  opcional) → `Journal.show(doc, {users, force: true})` (socket `showEntry`, só `uuid` + `force`) ou, em página
  `image` com "só a imagem", `Journal.showImage` (socket `shareImage` → `ImagePopout`, sem checagem de permissão no jogador).
- O jogador recebe o diário aberto **naquela página** (modo SINGLE) com observador temporário. Já funciona para a nossa
  página 3D pelo menu de contexto do sumário, sem código.
- Para uma janela própria nos usuários escolhidos: `CONFIG.queries["journal-3d-viewer.<nome>"]` + `User#query` /
  `User.queryMany` (sem `socket: true`, entrega dirigida, remetente no contexto, resposta por usuário; checar
  `user.isGM` no handler). `module.<id>` com `{recipients}` também existe, sem resposta.
- `detachWindow()` move o **mesmo elemento** para um popup com `adoptNode`, sem re-render; só a app destacada recebe
  `_onDetach`, as page sheets de visualização vão junto como DOM sem aviso. Hooks: `openDetachedWindow`/`closeDetachedWindow`.
- Risco: o viewer usa rAF/`ResizeObserver`/`IntersectionObserver` da janela principal; pela spec podem falhar no
  popup (o slot pode ser liberado). Usar os de `container.ownerDocument.defaultView` e re-montar ao trocar de janela.
  Popup não abre por socket (precisa de gesto do usuário).

Detalhes e citações: [research/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md](../research/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md)
