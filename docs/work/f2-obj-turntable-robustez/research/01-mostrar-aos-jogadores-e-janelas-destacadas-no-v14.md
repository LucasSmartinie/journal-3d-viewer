# Pesquisa: "Mostrar aos jogadores" e janelas destacadas no V14

Ticket: `docs/work/f2-obj-turntable-robustez/issues/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md`
Data: 2026-12-19. Versão verificada: Foundry VTT **14.371** (`resources/app/package.json:94`, `"version": "14.371.0"`).

## Resumo

- **Show Players** no V14 sempre passa por `Journal.showDialog(doc)`, que abre o `ShowToPlayersDialog` (DialogV2 modal
  com "Todos os jogadores" ou checkboxes por usuário, opções de imagem e ajuste opcional de ownership). O envio é
  `Journal.show(doc, {users, force: true})` (evento `showEntry`) ou, para página de imagem com "só a imagem",
  `Journal.showImage(src, {...})` (evento `shareImage`, que abre um `ImagePopout`).
- **Para a nossa página 3D isso já funciona hoje, sem código:** o menu de contexto do sumário e o botão do cabeçalho
  chamam `Journal.showDialog`, e o jogador recebe a ficha do diário aberta **naquela página** (modo SINGLE), com
  permissão de observador temporária (`force: true`). Só a opção "mostrar só a imagem" é exclusiva de páginas `image`.
- Para abrir **uma janela própria** (um visualizador avulso, como o `ImagePopout`) nos jogadores escolhidos, o caminho
  recomendado no V14 é **`CONFIG.queries` + `User#query` / `User.queryMany`**: não precisa de `socket: true`, o servidor
  entrega só ao usuário-alvo, informa ao receptor quem enviou e devolve uma resposta por usuário. O canal
  `module.<id>` (`socket: true` + `game.socket.emit/on`) também existe e aceita `{recipients}`, mas não tem resposta.
- **Destacar janela** existe em toda ApplicationV2 com moldura (`detachWindow()` / `attachWindow()`, botão
  "Detach Window"). O Foundry abre `detached/index.html` com `window.open`, copia os estilos do `<head>` e **move o
  mesmo elemento** para o outro `document` com `adoptNode` **sem re-renderizar**. Só a app destacada recebe
  `_onDetach(from, to)`; as page sheets em modo de visualização vão junto como DOM, sem aviso nenhum.
- **Risco para o viewer:** o nosso código usa `globalThis.requestAnimationFrame`, `ResizeObserver` e
  `IntersectionObserver` da janela principal. Pelas specs, o `IntersectionObserver` de raiz implícita só considera
  elementos do contexto de navegação de topo da janela principal, e o `ResizeObserver` só é processado na
  atualização de render do documento principal. Recomendação: tirar tudo de `container.ownerDocument.defaultView` e
  refazer os observadores/loop quando o `ownerDocument` mudar. Precisa de verificação manual no Foundry.
- Janela destacada **não pode ser aberta automaticamente** no cliente do jogador a partir de uma mensagem de socket:
  o `window.open` precisa de um gesto do usuário, senão o navegador bloqueia o popup.

## Fontes

- **Código-fonte do Foundry 14.371** em `/mnt/d/Foundry VTT/Foundry Virtual Tabletop/resources/app/`. Caminhos abaixo
  são relativos a essa pasta; os números de linha valem para o build 14.371.
  - Cliente: `client/...` (legível, com números de linha).
  - Servidor: `dist/...` é **minificado em uma linha só**; nesses casos cito o arquivo e o nome da função/trecho a
    procurar com `grep` em vez de número de linha.
- **Specs W3C:** IntersectionObserver (https://w3c.github.io/IntersectionObserver/, §2.2 e §3.2.10) e
  Resize Observer (https://drafts.csswg.org/resize-observer/, §2.1, §3.4.1, §3.4.5).

---

## 1. "Show Players": imagem, `shareImage`, `Journal.show`

### 1.1 Onde o botão aparece e o que ele chama

| Ponto de entrada                                                             | Código                                                                              | Chamada                                                                              |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Botão do cabeçalho da ficha do diário (só GM)                                | `client/applications/sheets/journal/journal-entry-sheet.mjs:426-432`, ação em `:81` | `_onShowPlayers()` → `Journal.showDialog(this.entry, {parent: this})` (`:1116-1118`) |
| Menu de contexto de uma página no sumário (visível se `page.isOwner`)        | `journal-entry-sheet.mjs:382-386`                                                   | `Journal.showDialog(getPage(li), {parent: this})`                                    |
| Botão "Show Players" do `ImagePopout` aberto ao clicar numa imagem do diário | `journal-entry-sheet.mjs:921-933`                                                   | `ip.shareImage = () => Journal.showDialog(page)` (substitui o método da instância)   |
| Botão "Show Players" de um `ImagePopout` genérico (só GM)                    | `client/applications/apps/image-popout.mjs:76-86`                                   | `ImagePopout#shareImage()` (`:126-137`)                                              |

Rótulo: `JOURNAL.ActionShow` = "Show Players" (`public/lang/en.json:1537`).

### 1.2 Como os jogadores são escolhidos: `Journal.showDialog` + `ShowToPlayersDialog`

`Journal.showDialog(doc, {parent, renderOptions})` (`client/documents/collections/journal.mjs:38-52`):

- aceita só `JournalEntry` ou `JournalEntryPage` (`:39-40`);
- exige `doc.isOwner`, senão erro `JOURNAL.ShowBadPermissions` (`:41-44`);
- avisa `JOURNAL.ShowNoPlayers` se `game.users.size < 2` (`:45-48`);
- abre `foundry.applications.sheets.journal.ShowToPlayersDialog` (`:49-51`), como filho de `parent` se houver.

`ShowToPlayersDialog` (`client/applications/sheets/journal/dialog-show.mjs`), `HandlebarsApplicationMixin(DialogV2)`,
`modal: true` (`:12-34`). Template `templates/journal/dialog-show.hbs`:

- checkbox **"All Players"** marcado por padrão + uma checkbox por usuário (desabilitadas enquanto "All" estiver
  marcado) — lista = `game.users.filter(u => !u.isSelf)` (`dialog-show.mjs:83`), **inclui usuários offline**;
- se a página for `type === "image"` (`:59-61`): "mostrar só a imagem", "mostrar título", "mostrar legenda";
- se GM: campo de ownership (`NOCHANGE` ou um nível) para dar permissão de verdade (`:84-89`).

No submit (`#onFormSubmit`, `:113-149`):

1. monta `users` (todos menos si mesmo, ou só os marcados) (`:115-125`);
2. se escolheu nível de ownership, faz `document.update({ownership})` (`:127-140`);
3. se `imageOnly`: `Journal.showImage(document.src, {users, title, caption?, showTitle, uuid})` (`:141-147`);
4. senão: `Journal.show(document, {users, force: true})` (`:148`). **O diálogo sempre usa `force: true`.**

### 1.3 Mensagem de socket e recepção — imagem (`shareImage`)

Emissão:

- `Journal.showImage(src, {users=[], ...options})` → `game.socket.emit("shareImage", {image: src, users, ...options})`
  (`journal.mjs:91-95`).
- `ImagePopout#shareImage(options)` → `game.socket.emit("shareImage", {image, title, caption, uuid, showTitle, users})`
  (`image-popout.mjs:126-137`). Typedef `ShareImageConfig` em `image-popout.mjs:16-25`.

Servidor (`dist/database/documents/journal.mjs`, `JournalEntry.socketListeners` → handler privado de `"shareImage"`;
procurar `static async#t({users:e,...t}={})`):

- se o remetente **não** é `TRUSTED`, só repassa se `t.uuid` for uma `JournalEntryPage` cujo `src === t.image` e que
  o remetente seja **OWNER**; senão descarta em silêncio;
- se `users` não vazio, emite `"shareImage"` só para os sockets desses usuários; senão `to("world")`;
- **o campo `users` é removido** do payload repassado (`{users:e, ...t}` → emite `t`).

Recepção: `Journal._activateSocketListeners` registra `socket.on("shareImage", ImagePopout._handleShareImage)`
(`journal.mjs:105-108`). `_handleShareImage({image, title, caption, uuid, showTitle})` cria
`new ImagePopout({src: image, caption, uuid, showTitle, window: {title}})` e `render(true)` (`image-popout.mjs:265-269`).

Permissões do lado do jogador: **nenhuma checagem de permissão para ver a imagem**. O `uuid` só decide se o
**título** aparece: `showTitle ?? related.testUserPermission(game.user, "LIMITED") ?? true` (`image-popout.mjs:105-108`,
resolvido no primeiro render em `:158-162`). Ou seja, **um GM (ou TRUSTED) pode mostrar uma imagem numa página que o
jogador não tem permissão de ver**; o jogador vê a imagem e, sem `LIMITED`, sem título.

### 1.4 Mensagem de socket e recepção — diário/página (`showEntry`)

`Journal.show(doc, {force=false, users=[]})` (`journal.mjs:69-82`):

- exige `doc.isOwner` (lança erro) (`:72`);
- `game.socket.emit("showEntry", doc.uuid, {force, users}, ack)`; no ack o **próprio remetente** também chama
  `Journal._showEntry(doc.uuid, force)` e mostra a notificação `JOURNAL.ActionShowSuccess` (`:75-80`).

Servidor (`dist/database/documents/journal.mjs`, handler de `"showEntry"`, procurar `static async#e(e,{force:t=!1,users:n=[]},r)`):
resolve o uuid; se o remetente não é OWNER responde `{error: "You do not own the Document you are attempting to show"}`;
senão emite `("showEntry", uuid, force)` para os sockets de cada usuário de `users`, ou `to("world")` se vazio.
**O payload é só `uuid` e `force`.**

Recepção: `Journal._showEntry(uuid, force)` (`journal.mjs:118-138`):

- `fromUuid(uuid)`; opções `{mode: MULTIPLE, pageIndex: 0}` (`:119-121`);
- se for **página**: `mode = SINGLE`, `pageId = entry.id` (`:122-124`); com `force` marca
  `page._temporaryObserver = true`, senão exige `OBSERVER` na página (`:126-127`); passa para o `JournalEntry` pai;
- se for **diário**: com `force`, `entry._temporaryObserver = true` (`:130-131`);
- sem `force` e `!entry.visible` → não abre (`:134`);
- `entry.sheet.render(true, options)` (`:137`).

Então **sim, mostrar uma página abre o diário naquela página específica**, em modo de página única. A permissão
temporária: `JournalEntry#getUserLevel` sobe para `OBSERVER` se `_temporaryObserver && user.isSelf`
(`client/documents/journal-entry.mjs:48-57`), idem `JournalEntryPage#getUserLevel` (`client/documents/journal-entry-page.mjs:65-71`);
`entry.visible` ignora o temporário, para não aparecer no diretório (`journal-entry.mjs:36-43`). Tudo é zerado quando a
ficha fecha (`journal-entry-sheet.mjs:939-946`).

**Consequência para o módulo:** a nossa página 3D já pode ser mostrada aos jogadores pelo menu de contexto do
sumário, sem código novo. O jogador recebe a ficha do diário com a página 3D (nossa `ModelPageSheet` em modo `view`),
mesmo sem permissão (força observador temporário). O que o core não oferece é um "mostrar só o modelo" numa janela
avulsa: isso é exclusivo de `type === "image"` (`dialog-show.mjs:59-61`, `:141`).

---

## 2. Sockets de módulo e o helper novo (`CONFIG.queries`)

### 2.1 Canal próprio `module.<id>` (`socket: true`)

- Manifesto: `socket` é um `BooleanField` do pacote (`common/packages/base-package.mjs:392`).
- Servidor: `Package#registerCustomSocket(socket)` (`dist/packages/package.mjs`, procurar `registerCustomSocket(e){`):
  se `this.socket`, registra o evento `` `${type}.${id}` `` (ex.: `module.journal-3d-viewer`) com
  `handleCustomSocket`. É chamado para o mundo, o sistema e cada módulo do mundo quando o socket conecta
  (`dist/packages/world.mjs`, procurar `s.registerCustomSocket(e),s.system.registerCustomSocket(e);for(const t of s.modules)`).
  Como o manifesto é lido no lançamento do mundo, ligar `socket: true` provavelmente exige relançar o mundo
  (inferência, não verificado).
- Relay (`dist/server/sockets.mjs`, `export function handleCustomSocket(e,o,{recipients:s}={},t)`):
  - assinatura do cliente: `game.socket.emit("module.<id>", data, {recipients?: string[]}, ack?)`;
  - com `recipients` (array de ids de usuário): emite `(data, senderUserId)` para todos os sockets de cada um;
  - sem `recipients`: `this.to("world").emit(event, data, senderUserId)` — pela semântica do socket.io
    (`socket.to(room)`), o remetente **não** recebe a própria mensagem;
  - `ack()` é chamado **sem argumentos** logo após repassar (não há resposta dos receptores).
- Receptor: `game.socket.on("module.<id>", (data, senderUserId) => {...})`. `game.socket` é o `io.Socket`
  (`client/game.mjs:44`, `:115`, conexão em `:476-480`). O `senderUserId` vem do servidor (confiável); **a
  verificação de permissão (ex.: remetente é GM) fica por conta do receptor.**

### 2.2 `foundry.helpers.SocketInterface`

`client/helpers/socket-interface.mjs:8-25`: `static dispatch(eventName, request): Promise<SocketResponse>` — só embrulha
`game.socket.emit(eventName, request, ack)` em Promise e trata `response.error`. Usado pelo backend de documentos
(`client/data/client-backend.mjs:545`, `:723`). **Não serve para módulo**: o relay de `module.<id>` chama `ack()` sem
argumento, então `response.error` quebraria (`undefined.error`).

### 2.3 `CONFIG.queries` + `User#query` / `User.queryMany` (recomendado)

Registro (`client/config.mjs:3000-3006`):

```js
// "System and modules must prefix the names of the queries they register (e.g. "my-module.aCustomQuery").
//  Non-prefixed query names are reserved by core."
export const queries = {
  dialog: applications.api.DialogV2._handleQuery,
  confirmTeleportToken: data.regionBehaviors.TeleportTokenRegionBehaviorType._confirmQuery,
};
```

Assinaturas (`client/documents/user.mjs`):

```js
async query(queryName, queryData, queryOptions)                 // :289  queryOptions = {timeout?: number}
static async queryMany(users, queryName, queryData, queryOptions) // :335  → Map<User, PromiseSettledResult>
```

- Ambos exigem `queryName in CONFIG.queries` e `game.user.hasPermission("QUERY_USER")` (`:290-291`, `:336-337`).
  `QUERY_USER` tem `defaultRole: PLAYER` (`common/constants.mjs:1428-1433`), então GM sempre pode, e **jogadores
  também** por padrão.
- `#query` exige `this.active` (usuário conectado), senão lança (`:306`); emite
  `game.socket.emit("userQuery", this.id, queryId, queryName, queryData, {timeout}, resolve)` (`:314`) e resolve com
  `{status: "fulfilled", value}` ou lança com `reason` (`:313-321`).
- Servidor (`dist/components/activity.mjs`, procurar `e.on("userQuery"`): checa de novo `QUERY_USER` do remetente, entrega
  só aos sockets do usuário-alvo, com timeout opcional, e rejeita se o remetente desconectar.
- Receptor (`client/documents/collections/users.mjs:104`, `:218-235`): `handler = CONFIG.queries[queryName]`;
  chama **`await handler(queryData, {timeout, user})`** onde `user` é o **remetente** (`User`); o retorno vira a
  resposta.

Exemplo do core: `DialogV2._handleQuery = ({type, config}, {user}) => ...` (`client/applications/api/dialog.mjs:461`),
que já trata remetente não confiável (`:470`).

**Recomendação para "GM manda os usuários escolhidos abrirem uma janela":**

1. Se basta abrir a ficha do diário na página 3D: **usar o core**, `Journal.showDialog(page)` ou
   `Journal.show(page, {users, force: true})`. Zero socket próprio.
2. Se queremos uma **janela própria do visualizador**: `CONFIG.queries["journal-3d-viewer.showModel"] = handler`
   (registrar no `init`) e, no GM, `foundry.documents.User.queryMany(usuarios, "journal-3d-viewer.showModel", {uuid})`
   (ou `user.query(...)`). Vantagens sobre `module.<id>`: não muda o manifesto, entrega dirigida pelo servidor,
   remetente vem no contexto, resposta/erro por usuário (dá para avisar o GM "fulano está offline"). O handler deve
   **checar `user.isGM`** (ou `page.testUserPermission(user, "OWNER")`), porque qualquer jogador tem `QUERY_USER`.
   Usuários offline precisam ser filtrados antes (`u.active`), senão a promise daquele usuário rejeita.
3. O retorno do handler vira a resposta. `render()` resolve quando o render termina, não quando a janela fecha, então
   o handler pode aguardar o render e devolver algo pequeno (ex.: `true`) para o GM saber quem abriu.

---

## 3. Janelas destacadas (detach) da ApplicationV2

### 3.1 API

- Controles de cabeçalho padrão de **toda** ApplicationV2: "Detach Window" (`action: "detach"`, visível se
  `_canDetach()`) e "Re-attach Window" (`action: "attach"`, visível se `_canAttach()`)
  (`client/applications/api/application.mjs:69-79`, `:85-88`; rótulos `APPLICATION.ACTIONS.Detach/Attach`,
  `public/lang/en.json:188-189`). Arrays de `DEFAULT_OPTIONS` são **concatenados** entre subclasses (`:430`), então
  `DocumentSheetV2` e `JournalEntrySheet` herdam esses controles.
- `detachWindow(options={})` (`:1265-1274`): se a app é filha registrada, quebra o vínculo (guarda `#priorParent` como
  `WeakRef`) e chama `render({...options, window: {detached: true}})`.
- `attachWindow(options={})` (`:1247-1256`): tenta voltar ao pai anterior se ele está destacado; senão
  `render({window: {detached: false}})`.
- Opções de render: `window.windowId` (id de uma janela destacada existente) e `window.detached` (boolean)
  (`client/applications/_types.mjs:91-99`).
- `_canDetach()` = `!this.window.windowId || !!this.#parent` (`:1386-1388`); `_canAttach()` =
  `!!this.window.windowId && !this.#parent` (`:1364-1366`). `this.window.windowId` diz se a app está destacada.
- Gerenciador: `foundry.applications.detached` (`client/applications/_module.mjs:39`), classe
  `DetachedWindowManager` (`client/applications/detached/window-manager.mjs`): `windows` (`Map<id, {window, applications}>`,
  `:43-47`), `focused` (`:29-35`), `openWindow({id, position, timeout, source})` (`:68-108`), `querySelector[All]`
  em todas as janelas (`:159-182`), `checkEmpty(win)` fecha janela vazia (`:57-59`).

### 3.2 Como funciona (o elemento muda de `document`, sem re-render)

1. `_configureRenderOptions` traduz `window.detached`/`windowId` em `options.window.detach`/`attach`/`host`
   (`application.mjs:662-669`).
2. Se a app já foi renderizada, `render` **não prepara contexto nem re-renderiza**: desvia para `#move(options)`
   (`:532-536`), que só chama `_insertElement`, `_updateFrame` e `setPosition` (`:611-632`). Comentário do core:
   "moves an already-rendered application between windows without re-rendering its content". **`_prepareContext`,
   `_onRender` e o hook `render*` não rodam.**
3. `_insertElement` agenda `#detach(source)` (`:958-979`). `#detach` (`:1399-1432`):
   - mede a caixa visível e calcula posição em tela;
   - `foundry.applications.detached.openWindow({id: this.id, position, source})` → `source.open("detached/index.html", id, "popup,...")`
     (`window-manager.mjs:82`); falha de popup bloqueado → `ERROR.DETACHED.PopupBlocked` (`:84-88`); timeout 10 s (`:90-94`);
   - no `DOMContentLoaded` aplica o _harness_ (`#applyHarness`, `:193-238`): `<base>`, copia atributos de `<html>`/`<body>`,
     `body.classList.add("detached")`, **importa (clona) todos os `link[rel=stylesheet]` e `<style>` do `<head>`
     principal naquele momento** (`:213`), carrega `scripts/detached/harness.mjs`, liga listeners globais
     (`game.activateListeners(document)`, teclado, ContextMenu, etc.), redefine custom elements, carrega fontes; depois
     registra a janela e chama **`Hooks.callAll("openDetachedWindow", id, win)`** (`:103-104`);
   - **`detached.document.adoptNode(this.element)` + `body.append(this.element)`** (`application.mjs:1411-1412`): é o
     **mesmo** `HTMLElement` (com canvas e tudo dentro), agora com `ownerDocument` = documento do popup;
   - `this.#window.windowId = this.id` (`:1415`), reposiciona, aplica limites (`:1417-1425`);
   - chama **`_onDetach(fromDocument, toDocument)`** (`:1428`; método protegido vazio em `:1876`) — **sem hook**;
   - re-renderiza cada **filha registrada** com `{window: {windowId}}`, o que as move para a mesma janela (`:1429-1431`).
4. `harness.mjs` (`public/scripts/detached/harness.mjs`): `window.foundry/game/ui/Math = window.opener.*` (`:2`);
   `beforeunload` → `detached._onWindowClosed(window)` (`:10`); um `ResizeManager` que, para app `resizable`, faz
   `setPosition({width: innerWidth - left, height: innerHeight - top})` quando o popup é redimensionado (`:41-47`, `:54-57`).
   Na app principal de um popup, o redimensionador e o botão fechar do Foundry ficam escondidos (`application.mjs:943-946`):
   quem redimensiona é a janela do navegador.
5. Voltar: `#attach()` (`:1302-1326`) faz `document.adoptNode(this.element)` no documento principal, chama
   `_onAttach(fromDocument, mainDocument)` (`:1324`, vazio em `:1865`) e `attachWindow()` nas filhas.
6. Fechar o popup pelo navegador: `_onWindowClosed` espera 1 s e chama `app.close()` em cada app da janela, depois
   **`Hooks.callAll("closeDetachedWindow", win.id, win)`** (`window-manager.mjs:247-256`). Em `_tearDown`, uma app
   destacada **fecha** suas filhas (`application.mjs:1063-1067`). Logo o nosso `dispose()` no fechamento continua
   valendo.

Hooks disponíveis: só `openDetachedWindow(id, win)` e `closeDetachedWindow(id, win)` (nível de janela). Por app,
apenas os métodos protegidos `_onDetach` / `_onAttach`.

### 3.3 Diário destacado e as páginas filhas

- A ficha do diário pode ser destacada (herda o controle; ver 3.1).
- As **page sheets em modo de visualização** são criadas por `getPageSheet` com `mode: "view"`,
  `window: {frame: false, positioned: false}` (`journal-entry-sheet.mjs:1191-1205`). `JournalEntryPageSheet#_insertElement`
  não insere nada quando `frame` é falso (`journal-entry-page-sheet.mjs:89-91`); o diário faz `sheet.render({force: true})`
  e `element.append(sheet.element)` dentro da parte da página (`journal-entry-sheet.mjs:771-775`). **Elas não são
  filhas registradas** (`renderChild`), são só **descendentes no DOM**. Ao destacar, viajam junto com o elemento do
  diário, **sem re-render e sem nenhum callback** (`_onDetach` só é chamado no diário).
- Re-renders posteriores do diário dentro do popup: o elemento da page sheet é criado pelo `document` global
  (principal) e depois anexado (`append` adota o nó) à parte que já está no popup — o viewer pode nascer num
  documento e ir para o outro no mesmo render.
- A **ficha de edição** da página (`_onEditPage` → `this.renderChild(sheet)`, `journal-entry-sheet.mjs:991-996`) é filha
  registrada: abre/move para a janela destacada do diário (`application.mjs:1287-1295`, `:1429-1431`) e fecha junto.
- O diário fechado fecha todas as page sheets (`journal-entry-sheet.mjs:941`).

### 3.4 `IntersectionObserver`, `ResizeObserver`, `requestAnimationFrame` e WebGL no popup

O código do módulo roda no _realm_ da janela principal. O popup é outra janela (outro contexto de navegação de
topo), com seus próprios construtores; o harness só redireciona `Math`, `foundry`, `game`, `ui`
(`harness.mjs:2`). Hoje usamos os globais da principal: `src/core/viewer.js:114-115` (`ResizeObserver`,
`IntersectionObserver`), `:159` (`requestAnimationFrame`) e `src/foundry/model-page-sheet.js:253`
(`IntersectionObserver` que decide se o slot/viewer existe).

- **`IntersectionObserver` sem `root` (raiz implícita):** a spec define a raiz implícita como "the top-level browsing
  context's document node" e diz "Valid targets for an implicit root observer include any Element in the top-level
  browsing context" (§2.2). O popup é **outro** contexto de topo. Leitura da spec: um observador criado na principal
  não trata como alvo válido um elemento do popup, e tende a reportar `isIntersecting: false` (ou não atualizar). Para
  nós isso seria grave: o viewer pausaria (`visible = false`) e o `#onVisibility` da page sheet chamaria
  `slot.hide()`, **liberando o viewer**. O comportamento real do Chromium/Electron **não foi verificado**.
  O próprio core usa `IntersectionObserver` com **`root` explícito** no diário (`journal-entry-sheet.mjs:879-912`), o
  que pela spec funciona se raiz e alvo estão no mesmo documento (§3.2.10 passo 5).
- **`ResizeObserver`:** o construtor adiciona o observador a `Document.[[resizeObservers]]` (§2.1), e as observações
  são colhidas/entregues no passo de render **daquele documento** (§3.4.1, §3.4.5) — o da janela principal. Se a
  janela principal estiver minimizada/em segundo plano (render estrangulado), o redimensionamento do popup pode não
  chegar. Não verificado.
- **`requestAnimationFrame`:** o rAF da principal segue o ciclo de render da principal; com ela minimizada ou oculta o
  navegador pausa/estrangula o rAF e o modelo no popup congela. O rAF do popup (`win.requestAnimationFrame`) segue o
  popup (e pausa quando o popup está minimizado, o que é o que queremos).
- **WebGL:** o canvas é o mesmo objeto, apenas adotado (`adoptNode`); não há passo de spec que descarte o contexto na
  adoção, então o contexto deve sobreviver. Precisa de teste manual (risco: perda de contexto no movimento; já tratamos
  `webglcontextlost`). Listeners em `document`/`window` globais (ex.: `pointermove`/`keydown` presos ao documento
  principal) não recebem eventos do popup; listeners no próprio canvas e `setPointerCapture` sim.
- **CSS:** o popup recebe uma cópia dos estilos do `<head>` no momento em que abre (`window-manager.mjs:213`); o nosso
  `styles/journal-3d-viewer.css` vem do `module.json` (`styles`) e já está no `<head>`, então vai junto.

**Recomendação (mantendo o core sem Foundry):** o `ModelViewer` deve obter a janela do próprio container
(`container.ownerDocument.defaultView`) e usar dela `requestAnimationFrame`/`cancelAnimationFrame`,
`ResizeObserver` e `IntersectionObserver`; em `mount(container)`, se a janela mudou, recriar observadores e reiniciar o
loop. O mesmo vale para o observador de visibilidade de `model-page-sheet.js`. Como a page sheet não recebe aviso
de detach, a detecção pode ser: comparar `ownerDocument` em cada `mount`/render, mais um `Hooks.on("openDetachedWindow")`
/ `closeDetachedWindow` na camada `src/foundry` para re-montar os viewers afetados, ou um teste barato por quadro
(`canvas.ownerDocument !== this.#doc`).

### 3.5 Abrir destacado a partir do socket

`openWindow` recebe `source` "Must be the window in which the triggering user gesture occurred, otherwise the browser
may block the popup" (`client/applications/_types.mjs:177-179`). Uma mensagem de socket não é gesto do usuário, então
`render({window: {detached: true}})` disparado pelo handler no cliente do jogador tende a ser bloqueado
(`window-manager.mjs:84-88`). Para "mostrar aos jogadores" a janela deve abrir **dentro** do Foundry; o jogador destaca
se quiser.

---

## 4. ApplicationV2 avulsa e redimensionável

Opções (`client/applications/_types.mjs:8-47`; padrões em `application.mjs:60-98`): `window.resizable` (padrão
`false`), `window.title`, `window.icon`, `window.minimizable`, `window.controls`; `position: {top, left, width, height,
scale, zIndex}` (`width`/`height` padrão `"auto"`). App redimensionável não passa pelo auto-ajuste (`_refit`,
`:1211-1213`) nem pelos limites de popup (`:1443-1444`). Exemplo do core: `ImagePopout` (`window.resizable: true`,
`image-popout.mjs:72-87`, posição calculada em `_preFirstRender`, `:176-178`).

Ciclo de vida útil (`application.mjs`): `_prepareContext` (`:690`), `_onFirstRender` (`:1778`), `_onRender` (`:1801`),
`_preClose` (`:1825`), `_onClose` (`:1835`), `_onPosition` (`:1854`, a cada `setPosition`), `_onDetach`/`_onAttach`
(`:1876`, `:1865`). `PARTS` em `HandlebarsApplicationMixin` (`client/applications/api/handlebars-application.mjs:13-51`).

Padrão mínimo:

```js
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class ModelViewerWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "journal-3d-viewer-window-{id}",
    classes: ["journal-3d-viewer-window"],
    window: { title: "JOURNAL3DVIEWER.Window.Title", icon: "fa-solid fa-cube", resizable: true },
    position: { width: 640, height: 480 },
  };

  static PARTS = {
    main: { template: "modules/journal-3d-viewer/templates/viewer-window.hbs" },
  };

  async _prepareContext(options) {
    return {/* dados para o template */};
  }

  async _onRender(context, options) {
    // montar/re-montar o viewer em this.element.querySelector(...)
  }

  _onDetach(from, to) {
    /* re-montar o viewer no novo documento */
  }
  _onAttach(from, to) {
    /* idem */
  }

  _onClose(options) {
    // dispose() do viewer (regra de ouro 4)
  }
}

// new ModelViewerWindow({ window: { title: page.name } }).render({ force: true });
```

`{id}` no `id` é substituído por `uniqueId` (`application.mjs:61`, `:453`). Título passado em `window.title` é
localizado pelo frame do core (como faz o `ImagePopout` com `JOURNAL.ActionShow`).

## Pontos a verificar manualmente no Foundry

1. Destacar um diário com página 3D: o modelo continua girando? O viewer some (slot liberado pelo
   `IntersectionObserver`)? Minimizar a janela principal congela o popup?
2. Redimensionar o popup: o canvas acompanha (`ResizeObserver`)?
3. O contexto WebGL sobrevive ao `adoptNode` (ida e volta)?
4. Orbitar com o mouse no popup (listeners de `pointermove` fora do canvas).
5. `Journal.showDialog` numa página 3D para um jogador sem permissão: a página abre e o modelo carrega? (O arquivo do
   modelo é servido sem checagem de permissão de documento, então deve carregar.)
