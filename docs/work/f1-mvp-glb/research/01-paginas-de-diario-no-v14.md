# Pesquisa: como o V14 registra e mostra um tipo de página de diário

Ticket: `docs/work/f1-mvp-glb/issues/01-paginas-de-diario-no-v14.md`
Data: 2026-12-18. Versão verificada: Foundry VTT **14.371** (stable, `resources/app/package.json`).

## Fontes

Todas as afirmações abaixo vêm de uma destas fontes primárias:

- **Código-fonte do Foundry 14.371** instalado em
  `/mnt/d/Foundry VTT/Foundry Virtual Tabletop/resources/app/`. Os caminhos abaixo são relativos a essa pasta.
  Os números de linha valem para o build 14.371.
- **API V14:**
  - https://foundryvtt.com/api/v14/classes/foundry.applications.sheets.journal.JournalEntryPageSheet.html
  - https://foundryvtt.com/api/v14/classes/foundry.applications.apps.DocumentSheetConfig.html
- **Artigo oficial sobre sub-tipos:** https://foundryvtt.com/article/module-sub-types/. Atenção: o exemplo de ficha
  desse artigo estende `JournalTextPageSheet` e usa `getData`. Isso é appv1, que no V14 está obsoleto (ver Q2).
  Use o artigo só para o `module.json`, o prefixo do tipo e o i18n.

A nota da skill `foundry-v14-api` foi conferida contra essas fontes. Ela acerta quase tudo, mas há uma correção
importante sobre `_onRender` (ver Q5 e "Riscos").

---

## Q1. Declarar o subtipo em `module.json` e o que mais é obrigatório

**Declaração.** O manifesto de módulo aceita `documentTypes` como um `AdditionalTypesField`
(`common/packages/base-module.mjs:22`). A forma é `{ <Documento>: { <subtipo>: <config> } }`. A config de cada subtipo
é um objeto (`ServerSanitizationFields`, `common/packages/_types.mjs:153-160`) com três campos, todos opcionais:

- `htmlFields`: lista de caminhos HTML que o servidor deve sanitizar.
- `filePathFields`: `{ caminho: [categorias de CONST.FILE_CATEGORIES] }`, para o servidor limpar caminhos e extrair base64.
- `gmOnlyFields`: campos que só um GM pode atualizar.

Todos os caminhos são relativos a `system`. A validação (`common/packages/sub-types.mjs:21-51`) exige três coisas:

- o Documento precisa suportar sub-tipos (`hasTypeData`; `JournalEntryPage` tem, em `common/documents/journal-entry-page.mjs:28`);
- o nome não pode ser um tipo do core (`coreTypes: ["text","image","pdf","video"]`, mesma linha 32);
- a config precisa ser um objeto simples (`{}` serve).

**Prefixo.** O tipo é gravado com o prefixo do id do módulo. `model` vira `journal-3d-viewer.model`
(artigo module-sub-types, "quest-pages.quest"). O código confirma em
`client/applications/sidebar/apps/module-management.mjs:205`: `` `${module.id}.${subType}` ``.

**Categoria de arquivo para 3D.** `CONST.FILE_CATEGORIES.GRAPHICS` existe (`common/constants.mjs:1745-1753`).
Ela aponta para `GRAPHICS_FILE_EXTENSIONS` = `fbx, glb, gltf, mtl, obj, stl, usdz` (`common/constants.mjs:1719-1727`),
então a nota da skill está certa.

```json
"documentTypes": {
  "JournalEntryPage": {
    "model": { "filePathFields": { "src": ["GRAPHICS"], "mtl": ["GRAPHICS"] } }
  }
}
```

**Nome traduzido.** Depois do `setLanguage`, o core preenche
`CONFIG[doc].typeLabels[t] ??= "TYPES.<Documento>.<tipo>"` e `typeHints[t]` com `TYPES.HINTS.<Documento>.<tipo>`
quando a chave existe (`client/helpers/localization.mjs:89-99`). Isso acontece **depois** do hook `init`.

A chave fica então `TYPES.JournalEntryPage.journal-3d-viewer.model`, igual no artigo oficial. Os arquivos de
idioma passam por `expandObject` (`client/helpers/localization.mjs:368`) e as buscas usam `getProperty` com caminho
pontuado (`common/utils/helpers.mjs:826-838`). Por isso tanto a chave plana `"journal-3d-viewer.model"` dentro de
`TYPES.JournalEntryPage` quanto o objeto aninhado `{"journal-3d-viewer": {"model": ...}}` funcionam.

Rótulo decidido pelo orquestrador: **"Página de modelo 3D" / "3D model page"**.

Esse rótulo aparece no diálogo de criação, que lê `config.typeLabels` e usa o próprio nome do tipo se a chave não
existir (`client/documents/abstract/client-document.mjs:807-808`). Aparece também no título da ficha
(`client/applications/api/document-sheet.mjs:83`).

```json
{
  "TYPES": {
    "JournalEntryPage": { "journal-3d-viewer.model": "3D model page" },
    "HINTS": { "JournalEntryPage": { "journal-3d-viewer.model": "..." } }
  }
}
```

**Ícone.** Nada exige ícone.

- `CONFIG.JournalEntryPage.typeIcons` só tem os tipos do core (`client/config.mjs:2125-2130`). Ele é usado nos links de
  conteúdo `@UUID` (`client/documents/abstract/client-document.mjs:1242`) e nos índices
  (`client/documents/abstract/document-collection.mjs:431`). Se faltar, o core usa o `sidebarIcon`.
- O ícone da janela da ficha vem de `DEFAULT_OPTIONS.window.icon`. Exemplo: `"fa-solid fa-image"` em
  `client/applications/sheets/journal/journal-entry-page-image-sheet.mjs:11-13`.

Recomendação: preencher os dois no `init`, por exemplo `CONFIG.JournalEntryPage.typeIcons["journal-3d-viewer.model"] = "fa-solid fa-cube"`
e o mesmo valor em `window.icon`.

**Efeito colateral documentado:** se o módulo for desativado, as páginas desse tipo ficam inválidas e ocultas. Elas
voltam quando o módulo é reativado (artigo module-sub-types).

## Q2. Registrar o `TypeDataModel` e a ficha

**Data model.** No `init`, registre com `Object.assign(CONFIG.JournalEntryPage.dataModels, {"journal-3d-viewer.model": ModelPageData})`.
A forma está no JSDoc de `foundry.abstract.TypeDataModel` (`common/abstract/type-data.mjs:14-46`) e no artigo. O
objeto `dataModels` existe em `client/config.mjs:2117`. A classe base é `foundry.abstract.TypeDataModel`, e o schema
vem de `static defineSchema()`.

Para o arquivo, use `new foundry.data.fields.FilePathField({categories: ["GRAPHICS"]})`.

- O construtor rejeita categorias que não estão em `FILE_CATEGORIES` (`common/data/fields.mjs:3733-3735`).
- Os padrões são `nullable: true, blank: false, initial: null` (`fields.mjs:3739-3748`).
- A validação aceita só extensões da categoria (`fields.mjs:3775-3793`).

**Classe base da ficha.** Há duas opções.

- `foundry.applications.sheets.journal.JournalEntryPageSheet`: abstrata, `extends DocumentSheetV2`
  (`client/applications/sheets/journal/journal-entry-page-sheet.mjs:23`).
- `foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet`:
  `extends HandlebarsApplicationMixin(JournalEntryPageSheet)` (`journal-entry-page-hbs-sheet.mjs:15`). Todas as
  fichas de mídia do core (image, video, pdf) estendem esta.

As duas são exportadas em `client/applications/sheets/journal/_module.mjs` e aparecem na API V14 (página da
`JournalEntryPageSheet`). **Recomendação: estender `JournalEntryPageHandlebarsSheet`**, porque já resolve a separação
entre edição e leitura (Q3).

**Registro.** A assinatura é `registerSheet(documentClass, scope, sheetClass, options={})`
(`client/applications/apps/document-sheet-config.mjs:410`; API V14 da DocumentSheetConfig). As opções são
`label` (string ou função, localizada), `types`, `themes`, `makeDefault=false`, `canBeDefault=true` e
`canConfigure=true` (typedef em `document-sheet-config.mjs:20-40`).

Três pontos de comportamento:

- **O id do registro é `${scope}.${sheetClass.name}`** (linha 412). Renomear a classe muda o id e quebra a preferência
  de ficha que o usuário tiver salvo.
- Se o registro ocorrer antes do `ready`, ele fica pendente. É aplicado em `initializeSheets()`, depois de
  `CONFIG.<doc>.sheetClasses` ser montado com os tipos conhecidos (`document-sheet-config.mjs:379-397`;
  chamado em `client/game.mjs:770`, depois do `init` da linha 658).
- Tipo desconhecido gera só um `console.warn` (linha 444).

O namespace certo é `foundry.applications.apps.DocumentSheetConfig`. O global `DocumentSheetConfig` é só uma
referência de compatibilidade marcada `@deprecated since v13` (`client/client.mjs:213-230`).

O core registra suas fichas assim (`client/applications/sheets/_module.mjs:152-160`):

```js
// init hook
Object.assign(CONFIG.JournalEntryPage.dataModels, { "journal-3d-viewer.model": ModelPageData });
foundry.applications.apps.DocumentSheetConfig.registerSheet(
  foundry.documents.JournalEntryPage,
  MODULE_ID,
  ModelPageSheet,
  {
    types: ["journal-3d-viewer.model"],
    makeDefault: true,
    label: () =>
      game.i18n.format("JOURNALENTRYPAGE.DefaultPageSheet", {
        page: game.i18n.localize("TYPES.JournalEntryPage.journal-3d-viewer.model"),
      }),
  },
);
```

O `label` como função é avaliado só no `#registerSheet`, depois do `ready`, quando o i18n já está carregado
(linha 435).

## Q3. Modos de leitura e edição da ficha

**O modo é fixado na construção da instância.** Ele vem de `options.mode` (`"edit"` ou `"view"`). O padrão é `"edit"`
(`journal-entry-page-sheet.mjs:25-41`), e `get isView()` devolve `this.options.mode === "view"` (linhas 72-74).
Não existe toggle dentro de uma mesma instância. **São duas instâncias diferentes da mesma classe:**

- **Leitura:** o `JournalEntrySheet` cria sua própria instância por página em `getPageSheet(page)`, assim:
  `new sheetClass({ id: "{id}-view", tag: "div", document: page, mode: "view", window: { frame: false, positioned: false } })`
  (`journal-entry-sheet.mjs:1191-1213`). Ela não tem moldura nem posição, e é um `<div>`, não um `<form>`.
- **Edição:** é `page.sheet`, a instância padrão do documento, criada com `new cls({document: this})`
  (`client/documents/abstract/client-document.mjs:213-225`). Ela fica em `mode: "edit"`, é um `<form>` com moldura,
  `submitOnChange: true`, 600x680.

  O botão de lápis (`data-action="editPage"`) só aparece se `editable` for verdadeiro
  (`journal-entry-sheet.mjs:747-752`). Ele chama `_onEditPage`, que faz `this.renderChild(sheet)` com `page.sheet`
  (linhas 991-997).

**O que é renderizado.** `JournalEntryPageHandlebarsSheet._configureRenderParts` escolhe `VIEW_PARTS` se `isView`,
senão `EDIT_PARTS` (`journal-entry-page-hbs-sheet.mjs:39-42`).

- `EDIT_PARTS` padrão: `header` (`templates/journal/parts/page-header.hbs`: nome, nível do título, categoria) e
  `footer` (botão de enviar) (linhas 20-28).
- `_preparePartContext` distribui para `_prepareHeaderContext`, `_prepareFooterContext` e `_prepareContentContext`
  (linhas 58-66).

A ficha de imagem, a mais simples, define (`journal-entry-page-image-sheet.mjs:17-33`):

```js
static EDIT_PARTS = {
  header: super.EDIT_PARTS.header,
  content: { template: "…/edit.hbs", classes: ["standard-form", "scrollable"], scrollable: [""] },
  footer: super.EDIT_PARTS.footer
};
static VIEW_PARTS = { content: { template: "…/view.hbs", root: true } };
```

O template de leitura renderiza o próprio título quando `title.show` (`templates/journal/pages/image/view.hbs`). O de
edição usa `{{formGroup fields.src value=source.src input=srcInput}}` (`templates/journal/pages/image/edit.hbs`).

Para o nosso subtipo, os campos ficam em `system`. Os `fields` do contexto são `document.schema.fields`
(`client/applications/api/document-sheet.mjs:153-164`), então o campo do arquivo é `fields.system.fields.src` com
`name="system.src"`. Isso não foi testado em execução; confirmar no primeiro protótipo.

**Precedente útil, a ficha de PDF.** Em leitura ela não carrega o PDF automaticamente. Mostra um botão "Load PDF"
(`_onLoadPDF`) que troca um placeholder por um `<iframe>` (`journal-entry-page-pdf-sheet.mjs:57-93`). Esse é o padrão
do core para mídia pesada embutida no diário, e serve para nós (ver "Riscos").

## Q4. Como a página aparece no `JournalEntrySheet` ("uma página" e "todas as páginas")

**Resposta curta: cada página é uma app própria**, uma instância de ficha em modo `view`, **cujo elemento é inserido**
dentro de um `<article>` do diário. O diário não gera o HTML da página.

Mecânica, em `client/applications/sheets/journal/journal-entry-sheet.mjs`:

1. **Modos.** `static VIEW_MODES = {SINGLE: 1, MULTIPLE: 2}` (linhas 123-126). O modo vem de
   `this.#mode ?? entry.getFlag("core","viewMode") ?? SINGLE` (linha 179). O botão `toggleMode` chama
   `this.render({mode: …})` (linhas 1136-1139).
2. **Partes.** Além de `sidebar` e `pages`, o diário cria uma parte por página, com template
   `templates/journal/page.hbs` (`<article class="journal-entry-page …" data-page-id>`). Em MULTIPLE cria uma para
   cada página visível; em SINGLE, só para `this.pageId` (`_configureRenderParts`, linhas 345-354).
3. **Instâncias.** `_preparePageData` chama `getPageSheet(page)` para **todas as páginas visíveis**, inclusive em modo
   SINGLE, para ler `isEditable` e `viewClasses` (linhas 520-545). As instâncias ficam em cache em `#sheets` por
   `page.id` e só são recriadas se a classe da ficha mudar (linhas 1194-1211). Construir uma ficha não a renderiza.
4. **Inserção.** Para cada parte de página renderizada, `_renderPageViews` chama `_renderPageView` (linhas 733-761),
   que faz:

   ```js
   await sheet.render({ force: true });
   sheet.element.removeAttribute("class");
   element.append(sheet.element); // move o elemento da ficha para dentro do <article>
   ```

   (linhas 771-775). Como `window.frame === false`, `JournalEntryPageSheet._insertElement` não insere nada no DOM
   (`journal-entry-page-sheet.mjs:89-91`). O elemento só entra no documento no `append` acima, **depois** de o
   `render` da ficha (e o seu `_onRender`) terminar.

5. **Quem vê.** `isPageVisible` usa `sheet.isVisible`, que é `testUserPermission(game.user, viewPermission)`
   (linhas 1243-1246; `document-sheet.mjs:94-96`). Para páginas o padrão é `viewPermission: OBSERVER`
   (`journal-entry-page-sheet.mjs:29`).

**Consequência:** no modo "todas as páginas", cada página 3D visível tem uma instância de ficha renderizada ao mesmo
tempo, cada uma com o seu próprio elemento na rolagem do diário.

## Q5. Ciclo de vida e onde chamar `dispose()`

Ciclo genérico do `ApplicationV2` (`client/applications/api/application.mjs:499-600`):

1. `_canRender`, `_configureRenderOptions` e `_prepareContext`.
2. `_preFirstRender` (só na primeira vez) e `_preRender`.
3. `_renderHTML` e `_replaceHTML`.
4. `_insertElement` (só na primeira vez).
5. `_onFirstRender`, `_onRender` (hook `render{Classe}`) e `_postRender`.

O fechamento (`application.mjs:990-1041`) segue esta ordem: `_preClose`, animação, `_tearDown` (remove o elemento),
estado `CLOSED`, e por fim `_onClose` (hook `close{Classe}`, não aguardado). **Se a app nunca teve elemento, `close()`
retorna cedo e `_onClose` não roda** (linhas 1003-1006).

O `DocumentSheetV2` registra a ficha em `document.apps` no `_onFirstRender` e a remove no `_onClose`
(`document-sheet.mjs:243-262`).

O `JournalEntryPageSheet` acrescenta `_onCloseView()` (vazio, protegido) e o evento `closeView` em `emittedEvents`
(`journal-entry-page-sheet.mjs:44, 125`). O diário o dispara via
`sheet._doEvent(sheet._onCloseView, {eventName: "closeView", hookName: "closeView"})` (`journal-entry-sheet.mjs:1435-1447`).
Com `parentClassHooks`, isso vira hooks `closeView<NomeDaClasse>` (`application.mjs:1730-1740`).

| Situação                                                                                             | O que roda na ficha de leitura (view) da página                                                                                                                                                                | Fonte                                                                      |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Diário abre ou mostra a página                                                                       | `render({force:true})`, que roda `_onRender` com o elemento **ainda fora do DOM**; o `append` vem depois                                                                                                       | `journal-entry-sheet.mjs:771-775`                                          |
| Qualquer re-render do diário sem `parts` (inclui update de **qualquer** página ou do próprio diário) | Todas as partes são re-renderizadas (`options.parts ??= all`). Cada página exibida passa de novo por `render({force:true})`, o que roda `_onRender` de novo. A parte `pages` é trocada inteira (`replaceWith`) | `handlebars-application.mjs:71-77, 205-213`; `client-document.mjs:669-672` |
| Update da própria página                                                                             | `page.render(false)` re-renderiza todas as `page.apps` (view **e** edit, se abertas). Depois vem também o re-render do diário (linha acima)                                                                    | `client-document.mjs:501-516, 367-370`                                     |
| Trocar de página em SINGLE                                                                           | `_onCloseView` na página antiga. **A ficha não é fechada**: continua `RENDERED`, em `page.apps` e no cache `#sheets`, com o elemento desanexado                                                                | `journal-entry-sheet.mjs:785-795`                                          |
| Trocar de MULTIPLE para SINGLE                                                                       | `_onCloseView` em todas as páginas                                                                                                                                                                             | `journal-entry-sheet.mjs:327-331`                                          |
| Trocar de SINGLE para MULTIPLE                                                                       | nada é chamado                                                                                                                                                                                                 | idem                                                                       |
| Página fica invisível para o usuário (mudança de ownership)                                          | o `<article>` é removido. Nem `close` nem `closeView`                                                                                                                                                          | `journal-entry-sheet.mjs:681-687`                                          |
| Busca filtra a página                                                                                | só `element.hidden = true`                                                                                                                                                                                     | `journal-entry-sheet.mjs:741`                                              |
| Página excluída                                                                                      | `close()` em todas as `document.apps`, o que roda `_onClose`                                                                                                                                                   | `client-document.mjs:571-583`                                              |
| Ficha da página trocada (`flags.core.sheetClass`) ou tipo trocado                                    | `close()` em todas as apps do documento                                                                                                                                                                        | `client-document.mjs:505-507, 713-721`                                     |
| Diário fechado                                                                                       | `_onClose` do diário chama `sheet.close({animate:false})` em **todas** as fichas do cache, o que roda `_onClose` nas que chegaram a renderizar                                                                 | `journal-entry-sheet.mjs:939-946`                                          |
| Ficha de edição (`page.sheet`)                                                                       | É filha via `renderChild`. Ao fechar o diário ela é **desvinculada, não fechada** (exceto em janela destacada). Fecha pelo X normalmente (`_onClose`)                                                          | `application.mjs:1062-1070`                                                |

**Onde garantir o `dispose()`.**

- **`_onClose`: obrigatório.** É o fim real da instância: diário fechado, página excluída ou ficha trocada.
- **`_onCloseView`: também.** Ao trocar de página em SINGLE a ficha não fecha e o elemento sai do DOM. Sem `dispose`
  ali, o contexto WebGL fica vivo até o diário fechar. Recriar sob demanda no próximo `_onRender`.
- **No `_onRender`: não presumir tamanho.**
  - O elemento está fora do DOM quando o diário chama `render` (Q4, passo 4), então o container mede 0x0.
  - Re-renders são frequentes. Com `submitOnChange: true` na ficha de edição, cada campo alterado vira um update e
    re-renderiza o diário inteiro.
  - Com `root: true`, o `_replaceHTML` faz `replaceChildren`, e o `<canvas>` antigo é **descartado do DOM** a cada render
    (`handlebars-application.mjs:209-211`).

  Então: manter o `ModelViewer` (e o seu canvas) na instância e **re-anexar o canvas** ao novo container em cada
  `_onRender`. Recarregar o modelo só se `system.src` mudou. Iniciar ou dimensionar com `ResizeObserver` ou
  `IntersectionObserver` quando o elemento entrar no DOM e tiver tamanho.

Esboço (forma da API, não testado):

```js
const { JournalEntryPageHandlebarsSheet } = foundry.applications.sheets.journal;
class ModelPageSheet extends JournalEntryPageHandlebarsSheet {
  #viewer = null;
  #loadedSrc = null;
  async _onRender(context, options) {
    await super._onRender(context, options);
    if (!this.isView) return; // ou preview na edição; ver Riscos
    const stage = this.element.querySelector(".journal-3d-viewer-stage");
    // criar/reanexar o canvas em stage; carregar só se this.document.system.src !== this.#loadedSrc
  }
  _onCloseView() {
    super._onCloseView();
    this.#disposeViewer();
  }
  _onClose(options) {
    this.#disposeViewer();
    super._onClose(options);
  }
}
```

## Q6. Abrir o FilePicker a partir de um campo e restringir extensões

**Caminho do core (recomendado).** As fichas do core usam o elemento `<file-picker>`, assim:
`foundry.applications.elements.HTMLFilePickerElement.create({ type: "image", ...inputConfig })`, passado como
`input=srcInput` no `{{formGroup}}` (`journal-entry-page-image-sheet.mjs:53-55`, `…/video-sheet.mjs:185-187`).

- `HTMLFilePickerElement.create(config)` aceita `FormInputConfig` mais `type`, `placeholder` e `noupload`
  (`client/applications/elements/file-picker.mjs:9-13, 166-174`).
- O setter de `type` só aceita valores de `FilePicker.FILE_TYPES`, senão lança erro (linhas 53-56). Os valores são
  `["any","audio","folder","font","graphics","image","imagevideo","text","texture","video"]`
  (`client/applications/apps/file-picker.mjs:166`).
- Ao clicar, ele abre `new FilePicker.implementation({type, current, allowUpload: !noupload, callback})`
  (`elements/file-picker.mjs:149-159`).

Atalho que dispensa o `create` manual: `FilePathField._toInput` já cria um `<file-picker>`. Se o campo tiver uma
categoria só, o `type` vira `categories[0].toLowerCase()` (`common/data/fields.mjs:3800-3811`). Então
`FilePathField({categories: ["GRAPHICS"]})` com `{{formGroup}}` ou `{{formInput}}` já gera `<file-picker type="graphics">`.

**Restrição de extensões.**

- `type: "graphics"` limita a navegação e o upload às extensões de `GRAPHICS_FILE_EXTENSIONS`
  (`file-picker.mjs:321-338`: `case "graphics"`). Isso dá `.fbx .glb .gltf .mtl .obj .stl .usdz`, mais do que o MVP
  suporta.
- A lista ativa é a propriedade pública de instância `extensions`, inicializada a partir do `type` (linha 236). Ela é
  usada no `browse` (linhas 651-657), na validação do upload (`#validateExtension`, linhas 592-598) e no contexto
  (linha 770).
- Não há opção de construtor para passar uma lista própria de extensões. `FilePicker.browse(source, target, options)`
  aceita `options.extensions` (linhas 368-373), mas isso é o método estático de baixo nível, não a UI.

Para limitar a `glb`/`gltf`/`obj` há três saídas:

- (a) Aceitar `graphics` na UI e validar no data model, com `validate` do campo ou `TypeDataModel.validateJoint`, além
  de mensagem na ficha.
- (b) Abrir o picker manualmente:

  ```js
  const fp = new foundry.applications.apps.FilePicker.implementation({ type: "graphics", current, callback });
  fp.extensions = [".glb", ".gltf", ".obj"];
  fp.render({ force: true });
  ```

  `extensions` é um campo público documentado no JSDoc, mas sobrescrevê-lo depois do construtor não está documentado
  como uso suportado.

- (c) Subclassificar o FilePicker.

Recomendo **(a)**, porque usa só API documentada.

**Permissões de arquivo:** `browse` não faz nada se `game.user.can("FILES_BROWSE") === false` (linha 647). Jogadores
sem essa permissão não navegam, o que reforça que a escolha de arquivo é coisa do GM ou dono.

## Q7. Permissões: dono e GM no V14

Métodos confirmados:

- **`document.isOwner`**: `testUserPermission(game.user, "OWNER")` (`client/documents/abstract/client-document.mjs:153-155`).
- **`document.testUserPermission(user, permission, {exact=false})`** (`common/abstract/document.mjs:415-433`).
  - GAMEMASTER sempre vale OWNER.
  - ASSISTANT vale OWNER fora de compêndios.
  - Os demais usam `getUserLevel`.
  - `permission` pode ser string (`"OBSERVER"`, `"OWNER"`) ou número de `CONST.DOCUMENT_OWNERSHIP_LEVELS`.
- **`document.getUserLevel(user)`** (`document.mjs:386-404`). A página nasce com `ownership.default = INHERIT`
  (`common/documents/journal-entry-page.mjs:75`). Com INHERIT, ela herda do `JournalEntry` pai.
- **`game.user.isGM`** é `hasRole(ASSISTANT)` (`common/documents/user.mjs:124-126`), então inclui o Assistente de GM.
- **`document.canUserModify(user, action)`** (`document.mjs:443-470`). Para `JournalEntryPage`, `delete` exige
  `"OWNER"` e `create` tem teste próprio (`journal-entry-page.mjs:34-37, 92`). Para `update` não há regra específica;
  o padrão herdado é OWNER (o diário usa `canUserModify(game.user, "update")` no menu, `journal-entry-sheet.mjs:369`).
- **Na ficha:** `this.isEditable`, que dá `false` em compêndio trancado e senão
  `testUserPermission(game.user, editPermission)`, com `editPermission` padrão `OWNER`
  (`client/applications/api/document-sheet.mjs:33-34, 105-111`). `this.isVisible` usa `viewPermission`. Quando a ficha
  não é editável, o `DocumentSheetV2._onRender` desabilita os inputs (`document-sheet.mjs:251-254`).

Para o botão "salvar esta vista como câmera inicial": mostrar se `this.isEditable` (dono ou GM, respeitando compêndio
trancado). Se a regra for estritamente "só GM", use `game.user.isGM`. Nesse caso o servidor ainda aceitaria o update de
um dono não-GM, a menos que o campo entre em `gmOnlyFields` no manifesto (Q1).

---

## Riscos e surpresas

1. **Uma ficha e um contexto WebGL por página 3D no modo "todas as páginas".** Cada página visível é uma instância de
   ficha renderizada ao mesmo tempo (Q4). Um diário com várias páginas 3D abre vários contextos, além do canvas WebGL
   do próprio Foundry. O limite de contextos do navegador é baixo. Mitigações sugeridas:
   - carregar sob demanda, com um botão "Carregar modelo" no padrão da ficha PDF, ou um `IntersectionObserver` que só
     cria o viewer quando a página entra na área visível e o descarta quando sai;
   - um limite global de viewers ativos.
2. **`_onRender` roda com o elemento fora do DOM no diário.** O `append` acontece depois do `render`
   (`journal-entry-sheet.mjs:771-775`). A nota da skill que diz "em `_onRender` o container já tem tamanho" **vale para
   janelas com moldura, não para a ficha embutida**. É preciso `ResizeObserver` ou adiar a inicialização.
3. **Re-render frequente e destrutivo.** Qualquer update em qualquer página ou no diário re-renderiza todas as páginas
   exibidas, com `render({force:true})`. Na ficha de edição isso acontece a cada campo alterado (`submitOnChange`).
   - Com part `root: true`, o conteúdo é trocado via `replaceChildren`, e o canvas antigo sai do DOM.
   - É preciso manter o viewer na instância, re-anexar o canvas e recarregar o modelo só se `src` mudou.
   - O protótipo atual (`src/foundry/prototype-app.js`) faz `content.replaceChildren(result)` e não re-anexa nada: num
     re-render ele perderia o canvas e manteria `viewer` órfão. Não copiar esse padrão para a ficha.
4. **Ficha não fechada ao trocar de página (SINGLE).** Só `_onCloseView` é chamado. A instância segue `RENDERED` e em
   `page.apps`, então continua re-renderizando com updates enquanto desanexada. Fazer `dispose` em `_onCloseView` e
   recriar sob demanda.
   - Casos sem nenhum aviso: página que some por mudança de ownership, e página escondida pela busca.
   - Um `IntersectionObserver` ou a checagem `element.isConnected` cobre esses casos.
5. **Duas instâncias por página quando o GM edita.** A ficha de leitura (`{id}-view`, dentro do diário) e a de edição
   (`page.sheet`, janela própria) são objetos distintos (Q3). Se a edição também mostrar um preview 3D, são 2 contextos
   para a mesma página. A ficha de edição **não fecha** junto com o diário (`renderChild` só desvincula), então o
   `_onClose` dela também precisa de `dispose`.
6. **Câmera inicial e golden rule 1.** Como leitura e edição são instâncias diferentes, "salvar vista atual" precisa
   ler a câmera do viewer onde o GM está olhando. Se o botão ficar na ficha de leitura, ele lê o próprio viewer e faz
   `page.update({"system.camera": …})`. Esse é o único write; o update re-renderiza o diário (risco 3).
7. **`.gltf` com `.bin` externo não pode ser enviado.** `bin` não está em nenhuma lista de extensões de upload
   (`UPLOADABLE_FILE_EXTENSIONS`, `common/constants.mjs:1732-1742`; não há `bin:` no arquivo). Um `.gltf` "separado"
   (com `.bin` e texturas) pode ser navegado se já estiver no servidor, mas o `.bin` não sobe pelo FilePicker. Na
   prática: recomendar `.glb`, ou `.gltf` com dados embutidos.
8. **`type: "graphics"` aceita mais do que suportamos** (`fbx`, `stl`, `usdz`, `mtl`). O FilePicker não tem opção
   documentada para uma lista própria (Q6). A validação precisa estar no data model ou na ficha.
9. **O id do registro da ficha depende do nome da classe** (`${scope}.${sheetClass.name}`). Minificação no bundle do
   Vite pode renomear a classe. Garantir que o nome da classe sobreviva ao build (ex.: `keepNames`/`keep_classnames`)
   ou nunca mudar a classe registrada.
10. **O artigo oficial está desatualizado na parte da ficha**: usa `JournalTextPageSheet` e `getData` (appv1). Seguir o
    código 14.371: `JournalEntryPageHandlebarsSheet` com `EDIT_PARTS`/`VIEW_PARTS`.
11. **Desativar o módulo esconde as páginas** (ficam inválidas até reativar). Vale citar isso no README.

Não confirmado aqui (precisa de teste em execução no Foundry):

- se `fields.system.fields.src` resolve no `{{formGroup}}` da ficha;
- a ordem exata entre o re-render via `page.apps` e o re-render do diário num update.
