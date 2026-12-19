# Pesquisa 02: Filepicker Plus, Media Optimizer, D&D 5e e OBJ/MTL no three 0.187

Ticket: `docs/work/f2-obj-turntable-robustez/issues/02-filepicker-plus-media-optimizer-e-obj.md`
Data: 2026-12-19. Fontes primárias (somente leitura, nada copiado):

- `Data/modules/filepicker-plus` e `Data/modules/media-optimizer` (em
  `/mnt/c/Users/lucas/AppData/Local/FoundryVTT/Data/modules/`). Os dois trazem `index.js` empacotado **e** os
  fontes em `scripts/`. Conferi que o pacote tem o mesmo código (por exemplo `"glb","gltf"` e
  `game.threeportrait.ThreePortraitPreview` aparecem no `index.js`). As linhas citadas são de `scripts/`.
- `Data/systems/dnd5e` (6.1.2).
- Foundry 14.371 em `/mnt/d/Foundry VTT/Foundry Virtual Tabletop/resources/app` (abreviado `app/`).
- three 0.187.0 em `node_modules/three` (abreviado `three/`).

## Resumo

1. **Filepicker Plus 6.1.2 não atrapalha.** A prévia de `.glb`/`.gltf` ao passar o mouse só roda se o
   cliente ligar "3D Preview" (vem desligado) **e** existir `game.threeportrait`, que vem do módulo
   3D Portraits, não instalado aqui. O módulo não traz three e não mexe em `<file-picker>`, `FilePathField` nem
   em fichas. Ele só acrescenta coisas a toda janela `FilePicker`: arrastar, menu de contexto, redimensionar e
   uma aba na barra lateral.
2. **O Media Optimizer 6.0.1 quebra OBJ+MTL do jeito que vem configurado.** Ele envolve
   `FilePicker.implementation.upload`. Toda imagem enviada (png, jpg...) vira **`.webp`**, e todo nome de
   arquivo (inclusive `.obj`, `.mtl`, `.glb`) é "limpo" com `slugify`: minúsculas, espaços viram `-`, acentos
   somem. Ele **não lê nem reescreve o `.mtl`**. Por isso o `map_Kd Barrel Diffuse.png` do `.mtl` aponta para um
   arquivo que não existe mais, porque no servidor ficou `barrel-diffuse.webp`.
3. **O D&D 5e não afeta o nosso subtipo.** Ele troca a ficha do **diário** (`JournalEntrySheet5e`,
   `makeDefault`), mas só registra fichas de **página** para os tipos dele (`class`, `subclass`, `map`, `rule`,
   `spells`). Os efeitos colaterais são cosméticos: classes `dnd5e2 dnd5e2-journal titlebar dialog-lg` na nossa
   página, textura de papel atrás do canvas transparente e cores de inputs e botões.
4. **Upload no core:** `.obj`, `.mtl`, `.glb` e `.gltf` são aceitos (categoria `GRAPHICS`), mas o picker
   da nossa ficha é do tipo `graphics` e **rejeita `.png`/`.jpg`**. As texturas precisam ir por outro picker
   (tipo `image`/`any`) ou ser copiadas direto para a pasta Data. `.tga`, `.dds` e `.bin` **não podem ser
   enviados** por upload.
5. **three 0.187:** a URL da textura é `pasta do .mtl + texto do map_Kd`, concatenados sem normalizar nada.
   Uma textura que falta **não gera erro nem rejeita promessa nenhuma**: só chama `manager.onError`. O material
   fica **preto** (e some de vez se o mapa perdido for o `map_d`). Um `.mtl` ausente **rejeita** o `loadAsync`,
   e hoje isso derruba o carregamento do OBJ inteiro em `src/loaders/obj.js`. Sem `vn`, o OBJLoader cria
   normais **por face** (visual facetado). `LoadingManager.setURLModifier` existe e serve para normalizar e
   redirecionar URLs.

## 1. Filepicker Plus 6.1.2

Manifesto: `filepicker-plus/module.json` traz `version: 6.1.2`, autor theripper93, `"protected": true`,
compatibilidade 14. Não há arquivo de licença: o `index.js` cita um `index.js.LICENSE.txt` que não foi
distribuído. É um módulo premium (Patreon). **Apenas estudo.**

| Fato                                                                                                                                                                               | Fonte                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `getType` classifica `glb`/`gltf` como `"three"`. `.obj`, `.mtl` e `.fbx` caem em `null` (sem prévia)                                                                              | `scripts/PreviewManager.js:26-33`                                |
| A prévia 3D só roda com o setting `threepreview` **e** `game.threeportrait` definido                                                                                               | `scripts/PreviewManager.js:51`                                   |
| `threepreview` vale por cliente, padrão `false`. O texto da dica diz "requires 3D Portraits"                                                                                       | `scripts/settings.js:25-32`, `languages/en.json:12-15`           |
| A prévia usa `new game.threeportrait.ThreePortraitPreview(null, div, { gltf: path })` dentro de um tooltip e chama `destroy(0)` ao sair do item                                    | `scripts/PreviewManager.js:178-191, 208-219`                     |
| `game.threeportrait` não é definido por nenhum módulo instalado: o 3D Canvas (`levels-3d-preview`) só o **lê**                                                                     | `grep` em `Data/modules/*/index.js`                              |
| O pacote não contém three (0 ocorrências de `WebGLRenderer`/`REVISION`)                                                                                                            | `filepicker-plus/index.js`                                       |
| Mexe em **toda** `FilePicker` pelos hooks `renderFilePicker`/`closeFilePicker`: prévia de imagem, áudio, arrastar para o canvas e menu de contexto (copiar caminho, pôr no centro) | `scripts/PreviewManager.js:14-23`, `scripts/FileActions.js:4-15` |
| Deixa a janela do picker redimensionável e envolve `FilePicker.prototype._onSearchFilter` (libWrapper)                                                                             | `scripts/PickerSize.js:28-56`                                    |
| Cria uma aba na barra lateral com um `FilePicker` do tipo `"any"` (subclasse de `FilePicker.implementation`)                                                                       | `scripts/SidebarPicker.js:36-46`                                 |
| O botão "Aplicar" só entra em `TileConfig`, `DrawingConfig`, `SceneConfig` e `NoteConfig`                                                                                          | `scripts/applyButton.js:3-8`                                     |

**Conclusão:** nada no módulo substitui `CONFIG.ux.FilePicker`, o elemento `<file-picker>` ou alguma ficha.
O picker que a nossa ficha de edição abre continua sendo o core, com os enfeites acima. Para nós tem até um
**ponto positivo**: o picker da barra lateral é do tipo `any` e aceita enviar texturas para a mesma pasta do
`.obj` (ver §4).

## 2. Media Optimizer 6.0.1

Manifesto: `media-optimizer/module.json` traz `version: 6.0.1`, exige `lib-wrapper` e `"protected": true`.
Também não tem licença distribuída. **Apenas estudo.**

### O que acontece num upload

| Fato                                                                                                                                                                                                                                     | Fonte                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| No `ready`, envolve `foundry.applications.apps.FilePicker.implementation.upload` (estático) com libWrapper `WRAPPER`                                                                                                                     | `scripts/main.js:16-28`                                              |
| `upload()` sai sem fazer nada se `CONFIG.SUPPRESS_MEDIA_OPTIMIZER` for verdadeiro, ou se o caminho de destino **contém** algum item de `excludeFolders` (comparação por substring, separada por vírgula)                                 | `scripts/optimizer.js:20-27`                                         |
| Nos demais casos chama `convertMedia`. Se o arquivo não mudou, chama `renameFile`                                                                                                                                                        | `scripts/optimizer.js:28-31`                                         |
| `convertMedia` decide pelo **MIME do navegador**: `image/webp`, `audio/ogg` e `video/webm` passam. `video/*` e `gif` viram webm, `image/*` vira webp, `audio/*` vira ogg. O resto passa sem mudança. Em caso de erro, devolve o original | `scripts/optimizer.js:46-77`                                         |
| A conversão para webp usa o renderer PIXI do canvas, reduz acima de `maxResolution` e grava `${processName(nomeSemExtensão)}.webp`                                                                                                       | `scripts/optimizer.js:79-189` (nome em 168-172)                      |
| `processName` aplica `name.slugify({ strict: false })` quando `slugifyFileNames` está ligado. `renameFile` usa isso no **nome completo**, extensão incluída, de **qualquer** arquivo                                                     | `scripts/optimizer.js:342-354`                                       |
| Padrões: `enabled` true, `optimizeImages` true, `slugifyFileNames` true, `maxResolution` 8192, `excludeFolders` ""                                                                                                                       | `scripts/settings.js:9-68`                                           |
| `slugify` do core: troca caracteres pela `CHAR_MAP` (acentos viram ASCII), põe em **minúsculas** e troca espaços por `-`. Com `strict:false` mantém `.`, `_` e o resto                                                                   | `app/common/primitives/string.mjs:73-84`                             |
| O "File Converter" (botão no cabeçalho do picker) cria **cópias** convertidas por `convertURL` → `upload` e mantém o original. Ignora `.webp`/`.ogg`/`.webm`                                                                             | `scripts/app/Converter.js:8-12, 82-86`; `scripts/optimizer.js:34-44` |

### O que isso faz com um pacote OBJ

- O **conteúdo** de `.obj` e `.mtl` não é tocado: o MIME deles não é `image/`, `audio/` nem `video/`. Só o
  **nome** muda. `Barrel.MTL` vira `barrel.mtl`, e `My Ship.obj` vira `my-ship.obj`.
- Texturas `png`/`jpg`/`bmp`/`tiff` viram `.webp` com nome em slug: `Barrel_Diffuse.PNG` vira
  `barrel_diffuse.webp`, e `Wood Planks.jpg` vira `wood-planks.webp`.
- O `.mtl` continua dizendo `map_Kd Barrel_Diffuse.PNG`, e a textura dá 404. Só a troca de extensão já basta
  para quebrar.
- Quando a diferença é **só de caixa** (maiúsculas e minúsculas), o resultado depende do sistema de arquivos do
  servidor. No Windows do orquestrador (NTFS, sem diferenciar caixa) o arquivo provavelmente é achado. Num host
  Linux ou S3 (Forge etc.), não. Isto é inferência, não testei.
- Um arquivo copiado direto para a pasta Data (Explorer, FTP) **não passa** pelo módulo, porque só o upload
  pelo Foundry é envolvido.

## 3. D&D 5e 6.1.2 e páginas de diário

`systems/dnd5e/LICENSE.txt` é MIT (Copyright 2021 Andrew Clayton). Mesmo assim, só estudo, como pedido.

| Fato                                                                                                                                                                                                                                                                  | Fonte                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Registra `JournalEntrySheet5e` para `JournalEntry` com `makeDefault: true`. É subclasse de `foundry.applications.sheets.journal.JournalEntrySheet`                                                                                                                    | `dnd5e.mjs:98567-98570`, `81944`                                                              |
| Fichas de **página** só com `types` explícitos: `class`/`subclass`, `map`, `rule`, `spells`. Nenhuma sem `types`, nenhuma com `makeDefault`, nenhum `unregisterSheet` de página                                                                                       | `dnd5e.mjs:98577-98592`                                                                       |
| `_preparePageData` chama `_adjustTOCNumbering`, que chama `page.system.adjustTOCNumbering?.()` em **todas** as páginas. Chamada opcional, inofensiva                                                                                                                  | `dnd5e.mjs:81983-81987, 82110-82121`                                                          |
| O hook `renderJournalEntryPageSheet` adiciona `dnd5e2 dnd5e2-journal titlebar dialog-lg` ao elemento de **qualquer** ficha de página cujo diário use `JournalEntrySheet5e`                                                                                            | `dnd5e.mjs:99094`, `81996-82000`                                                              |
| Esse hook também roda para a nossa ficha: o core dispara `render<Classe>` para cada classe da cadeia de herança, e `ModelPageSheet` estende `JournalEntryPageHandlebarsSheet`, que estende `JournalEntryPageSheet`                                                    | `app/client/applications/api/application.mjs:1736-1738`; `src/foundry/model-page-sheet.js:44` |
| CSS ligado a essas classes: `.dnd5e2.dialog-lg` define o fundo como textura de papel vermelho, `.dnd5e2 button/input/select/file-picker` mudam variáveis de cor, `.sheet.dnd5e2-journal article.journal-entry-page` muda fonte e títulos. Nenhuma regra mira `canvas` | `dnd5e.css:291-293, 344-420, 13884-13990`                                                     |
| Na janela do diário, `pointerdown` com o botão do meio chama `preventDefault()` quando há tooltip ativo                                                                                                                                                               | `dnd5e.mjs:82030-82035`                                                                       |

**Conclusão:** o subtipo `journal-3d-viewer.model` continua usando a nossa ficha. O que muda no dnd5e: (a) o
fundo transparente do viewer (DECISIONS #14) deixa ver a textura de papel; (b) os controles da nossa ficha
herdam as cores do dnd5e; (c) se a órbita usar o botão do meio, um tooltip aberto pode bloquear o
`preventDefault`. Essa última é marginal. Tudo isso entra na checagem manual no mundo dnd5e, e não exige código
de proteção.

## 4. Upload no core 14.371

| Fato                                                                                                                                                                                  | Fonte                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `GRAPHICS_FILE_EXTENSIONS` = `fbx, glb, gltf, mtl, obj, stl, usdz`                                                                                                                    | `app/common/constants.mjs:1719-1727`                                          |
| `IMAGE_FILE_EXTENSIONS` = `apng, avif, bmp, gif, jpeg, jpg, png, svg, tiff, webp`. Não tem `tga` nem `dds`                                                                            | `app/common/constants.mjs:1643-1654`                                          |
| `UPLOADABLE_FILE_EXTENSIONS` junta imagem, áudio, vídeo, texto, fonte, textura (`basis`, `ktx2`) e GRAPHICS. Não tem `.bin`, então um `.gltf` com `.bin` externo não pode ser enviado | `app/common/constants.mjs:1669-1677, 1732-1740`                               |
| O servidor define o `contentType` **pela extensão** e recusa extensões fora da lista. Ele ignora o MIME do navegador                                                                  | `app/dist/files/files.mjs` (minificado, `static async upload`)                |
| O picker do tipo `graphics` só aceita extensões GRAPHICS                                                                                                                              | `app/client/applications/apps/file-picker.mjs:320-337`                        |
| O upload valida a extensão no cliente (`FILES.ErrorDisallowedExtension`)                                                                                                              | `file-picker.mjs:592-598`                                                     |
| O botão de upload envia **um** arquivo (`files[0]`; o `<input type="file">` não tem `multiple`) para a pasta aberta (`form.target.value`)                                             | `file-picker.mjs:1167-1190`; `app/templates/apps/file-picker/subfooter.hbs:6` |
| Arrastar arquivos para o picker envia **vários**, cada um validado. Os inválidos geram erro e são pulados                                                                             | `file-picker.mjs:1056-1085`                                                   |
| Não dá para enviar para a raiz de Data/                                                                                                                                               | `file-picker.mjs:306-311`                                                     |
| `FilePathField` com uma só categoria vira `<file-picker type="graphics">`. Com 2 ou mais (exceto IMAGE+VIDEO), vira `type="any"`. Um `type` passado em `config` tem prioridade        | `app/common/data/fields.mjs:3800-3810`                                        |
| `FILES_BROWSE` tem papel padrão TRUSTED e `FILES_UPLOAD` tem ASSISTANT                                                                                                                | `app/common/constants.mjs:1326-1336`                                          |

**Consequência para a nossa ficha:** `src` e `mtl` são `FilePathField({ categories: ["GRAPHICS"] })`
(`src/foundry/model-page-data.js:49-58`), então o picker de ambos é `graphics`. Por ele o GM envia `.obj` e
`.mtl` para a pasta aberta, mas **não** as texturas. Para pôr as texturas ao lado do `.mtl`, há três caminhos:
outro picker de tipo `image`/`any` na mesma pasta (a aba lateral do Filepicker Plus é `any`), um campo de imagem
qualquer do Foundry, ou copiar a pasta pelo sistema operacional. Jogadores (PLAYER) não podem _navegar_
(`FILES_BROWSE`), então nada no viewer pode depender de `FilePicker.browse`.

## 5. three 0.187: OBJLoader e MTLLoader

### Como o MTLLoader resolve caminhos

| Fato                                                                                                                                                                                                                         | Fonte                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `load()` busca o `.mtl` com `FileLoader` (usando `setPath` se houver). A base das texturas é `this.path` ou, se vazio, `LoaderUtils.extractUrlBase(url)`, a pasta do `.mtl`                                                  | `three/examples/jsm/loaders/MTLLoader.js:51-63` |
| `parse()` cria o `MaterialCreator` com `this.resourcePath \|\| path`. **`setResourcePath` vence** (o nosso `obj.js:19` passa a pasta do `.mtl`, que equivale ao padrão)                                                      | `MTLLoader.js:160`                              |
| As chaves ficam em minúsculas (`map_Kd` vira `map_kd`). O **valor** (caminho) mantém a caixa e só leva `trim`                                                                                                                | `MTLLoader.js:128-134`                          |
| `resolveURL(base, url)`: se começa com `http(s)://`, fica como está. Senão, é **`base + url`** concatenado, sem trocar `\`, sem codificar e sem tratar caminho absoluto (`C:\...`)                                           | `MTLLoader.js:351-361`                          |
| `getTextureParams` separa por espaço em branco, tira só `-bm`, `-mm`, `-s` e `-o`, e junta o resto com **um** espaço. Opções como `-blendu on` ou `-clamp on` **viram parte do nome**. Espaços repetidos no nome viram um só | `MTLLoader.js:522-574`                          |
| `map_Kd` e `map_Ke` recebem `SRGBColorSpace`. Repetição padrão `RepeatWrapping`. Só o primeiro mapa de cada tipo vale                                                                                                        | `MTLLoader.js:363-384, 197-198`                 |
| O material é sempre `MeshPhongMaterial`. `Kd` vira `color`, `Ks` vira `specular`, `Ns` vira `shininess`. `d<1` ou `Tr>0` ligam `transparent`. `map_d` vira `alphaMap` e liga `transparent`                                   | `MTLLoader.js:386-517`                          |
| A textura é carregada por `TextureLoader.load(url)` **sem `onError`**: o MaterialCreator não fica sabendo da falha                                                                                                           | `MTLLoader.js:576-597`                          |

Barras invertidas: pelo código, `Textures\wood.png` chega ao `<img src>` como está. Pela especificação WHATWG
URL, o navegador trata `\` como `/` em URLs `http(s)`, então um caminho relativo com `\` deve funcionar. Isso
**não foi verificado** no código deste repo. Um caminho absoluto do Windows (`C:\Users\...\wood.png`, comum em
exportações) não funciona de jeito nenhum.

### Quando algo falta

| Situação                       | O que acontece                                                                                                                                                                                                                                                                                                       | Fonte                                                                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `.mtl` (ou `.obj`) com 404     | `FileLoader` lança `HttpError` para status diferente de 200/0, chama `onError` e `manager.itemError`. `Loader.loadAsync` é `new Promise((res, rej) => load(url, res, _, rej))` e **rejeita**                                                                                                                         | `three/src/loaders/FileLoader.js:146, 222, 290-318`; `three/src/loaders/Loader.js:108-118` |
| Textura com 404                | `ImageLoader` recebe `error` e chama `onError` (indefinido aqui), `manager.itemError(url)` e `itemEnd`. **Nada é lançado e nenhuma promessa rejeita.** O `Texture` devolvido fica com `version 0`, sem imagem                                                                                                        | `three/src/loaders/ImageLoader.js:113-138`; `TextureLoader.js:46-69`                       |
| Como uma textura vazia aparece | `setTexture2D` só envia a textura com `version > 0`. Senão, liga `__webglTexture` indefinido, e o `bindTexture` usa a `emptyTexture`, que tem 1×1 RGBA **(0,0,0,0)**. Resultado: `map` ausente deixa o modelo **preto**, `alphaMap` ausente deixa **alfa 0 (invisível)** e `normalMap` ausente distorce a iluminação | `three/src/renderers/webgl/WebGLTextures.js:614-646`; `WebGLState.js:410-442, 953`         |
| `usemtl X` sem X no `.mtl`     | `create(X)` cria `MeshPhongMaterial` branco (só `name`/`side`)                                                                                                                                                                                                                                                       | `MTLLoader.js:326-345, 517`                                                                |
| OBJ sem `.mtl`                 | `MeshPhongMaterial()` padrão (branco, `specular 0x111111`, `shininess 30`). `flatShading` segue o `s off` e `vertexColors` segue a presença de cores por vértice                                                                                                                                                     | `OBJLoader.js:850-872`; `three/src/materials/MeshPhongMaterial.js:54-71`                   |
| `mtllib` no OBJ                | **Não é carregado**: o nome só fica em `group.materialLibraries` depois do parse                                                                                                                                                                                                                                     | `OBJLoader.js:712-716, 775`                                                                |
| `usemap`                       | Ignorado com `console.warn`                                                                                                                                                                                                                                                                                          | `OBJLoader.js:718-723`                                                                     |
| Linha desconhecida             | `console.warn('Unexpected line')`, sem erro                                                                                                                                                                                                                                                                          | `OBJLoader.js:766`                                                                         |

### Normais, eixo, escala e origem

- **Sem `vn`:** `addFaceNormal` calcula a normal **do triângulo** e repete nos 3 vértices
  (`OBJLoader.js:349-363, 274-292`). Mesmo com `smooth` ligado (`flatShading=false`) o visual fica facetado.
  Para suavizar seria preciso `mergeVertices` + `computeVertexNormals` (BufferGeometryUtils), e só quando o
  arquivo não trouxe `vn`.
- **Eixo:** o parser só entende `v/vn/vt/f/l/p/o/g/usemtl/mtllib/usemap/s` (`OBJLoader.js:19-27, 581-766`). O
  formato não diz qual eixo aponta para cima, e o loader não gira nada. Exportações Z-up (3ds Max, CAD) chegam
  "deitadas". Não dá para detectar com segurança, então a saída é uma opção do GM.
- **Escala e origem:** as coordenadas são usadas cruas. O nosso `src/core/framing.js:36-51` enquadra pela caixa
  envolvente (raio mínimo `1e-6`, `near = max(distance/1000, 0.001)`, `far = distance*100`), então modelos
  enormes, minúsculos ou longe da origem já são enquadrados. Uma caixa vazia (OBJ só com `l`/`p`, ou sem faces)
  dá tamanho 0 (`three/src/math/Box3.js:236-240`), e isso é assunto do ticket 07.

### `LoadingManager.setURLModifier`

Existe: `setURLModifier(transform)` guarda uma função, e `resolveURL(url)` normaliza para NFC e a aplica
(`three/src/loaders/LoadingManager.js:157-172, 208-214`). `FileLoader` e `ImageLoader` chamam
`manager.resolveURL` em todo carregamento (`FileLoader.js:84`, `ImageLoader.js:47-49`). O `MaterialCreator`
recebe o manager do `MTLLoader` (`MTLLoader.js:162`). A função é **síncrona** e não sabe se o arquivo existe.
Serve para **normalizar** (`\` para `/`, caminho absoluto para nome do arquivo) e para **mapear** URLs já
conhecidas, mas não para "tentar `.png` e, se falhar, tentar `.webp`". Esse fallback precisa de um
`onError` e de uma nova tentativa, ou de uma verificação antes (HEAD).
`manager.onError(url)` (`LoadingManager.js:140-146`) é o único sinal de textura faltando.

## 6. Recomendações para o módulo

1. **O `.mtl` não pode derrubar o OBJ.** Em `src/loaders/obj.js:16-23`, envolver `mtlLoader.loadAsync` em
   `try/catch`. Se falhar, carregar o OBJ com os materiais padrão e devolver um aviso, em vez de rejeitar.
   Proposta de contrato: `{ object, animations, warnings: string[] }`, campo opcional, para não quebrar o
   loader glTF. Quem traduz e mostra o aviso é `src/foundry` (regra 9).
2. **Um `LoadingManager` por carregamento** em `obj.js`, passado ao `MTLLoader` e ao `OBJLoader`:
   - `setURLModifier` normaliza: `\` vira `/`, caminho absoluto (`C:/...`, `/home/...`, `file://`) vira só o
     nome do arquivo junto à pasta do `.mtl`, e `./` é removido.
   - `onError(url)` junta as texturas que falharam.
   - Depois de `manager.onLoad`, ou de esperar as texturas, **retirar os mapas que falharam** (`material.map =
null` etc., `needsUpdate = true`) para cair na cor `Kd` em vez de preto ou invisível. Isso pesa
     principalmente para `alphaMap`.
   - Fica tudo no core, sem Foundry, e dá para testar com o renderer falso.
3. **Fallback para o Media Optimizer.** Quando uma textura falhar, tentar de novo, em ordem: (a) o nome com a
   extensão trocada por `.webp`; (b) o nome em "slug" (minúsculas, espaços para `-`, acentos para ASCII; uma
   implementação **nossa**, sem copiar a do core) com a extensão original; (c) slug + `.webp`. Quando uma
   tentativa der certo, pôr a imagem no **mesmo** `Texture` (`image` + `needsUpdate`). Funciona para jogadores,
   porque só faz GET de arquivos servidos e não precisa de `FilePicker.browse`, que exige TRUSTED.
4. **Picker de texturas.** Por padrão o `mtl` abre o picker `graphics`, que não aceita imagens. Para o GM poder
   enviar as texturas pela própria ficha, passar `type: "any"` ao renderizar o campo `mtl`
   (`FilePathField._toInput` respeita `config.type`, `fields.mjs:3802-3808`), mantendo `categories: ["GRAPHICS"]`
   na validação. O ticket 03 decide isso. Falta conferir no Foundry se o helper `formInput` repassa o `type`.
5. **Ler `mtllib`** (`group.materialLibraries`, `OBJLoader.js:775`) para _sugerir_ o `.mtl` na ficha de
   edição quando o campo estiver vazio (mesma pasta do `.obj`). Isso também é para o ticket 03.
6. **Documentar no README (en/pt-BR):** antes de enviar um OBJ com texturas, pôr a pasta em "Exclude Folders"
   do Media Optimizer (comparação por substring do caminho), desligar "Optimize Images" e "Clean File Names",
   ou copiar a pasta direto para Data. Também vale lembrar que `.tga`, `.dds` e `.bin` não podem ser enviados
   pelo Foundry (preferir GLB ou converter as texturas para png/jpg/webp).
7. **Normais:** opcional, para o ticket 07. Se o OBJ não tem `vn`, suavizar com `mergeVertices` +
   `computeVertexNormals`. A troca é visual melhor contra custo extra em malhas grandes.
8. **Eixo Z-up:** sem detecção automática. Se valer a pena, criar uma opção de página "eixo para cima: Y/Z",
   com padrão Y (regra 8), aplicada como rotação de −90° em X no objeto carregado antes de enquadrar. Não é
   estado de câmera. Decisão do orquestrador.
9. **D&D 5e:** não precisa de código. Na checagem manual do mundo dnd5e, olhar o contraste do modelo sobre a
   textura de papel e os controles da ficha de edição. Não criar um método `adjustTOCNumbering` no nosso
   `TypeDataModel`.
10. **Filepicker Plus:** não precisa de código. Se um dia quisermos prévia de `.obj` no picker, não há gancho
    público para isso: `getType` é estático e fixo.
