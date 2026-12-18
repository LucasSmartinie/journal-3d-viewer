# Pesquisa 02: como outros módulos V13/V14 mostram GLB

Ticket: `docs/work/f1-mvp-glb/issues/02-glb-em-outros-modulos.md`
Data: 2026-12-18. Fontes primárias: código e LICENSE nos repositórios dos módulos (GitHub/GitLab via API),
cópias instaladas em `C:\Users\lucas\AppData\Local\FoundryVTT\Data\modules\` (somente leitura) e o three.js
0.187.0 do nosso `node_modules`.

## Módulos analisados

| Módulo                                                  | Como renderiza                                                                                               | Versão Foundry | Fonte                                                                                             |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------- |
| Chat Snap (`brunocalado/chat-snap`) v0.2.0              | Web component `<model-viewer>` do Google (three.js por dentro) numa `ApplicationV2` popout                   | 14             | https://github.com/brunocalado/chat-snap                                                          |
| 3D Canvas (`theripper93/levels-3d-preview`) v10.6.10    | three.js `^0.187.0` empacotado (webpack), renderer que compartilha o contexto GL do PIXI                     | 14             | https://github.com/theripper93/levels-3d-preview, `package.json`                                  |
| Dice So Nice (`riccisi/foundryvtt-dice-so-nice`) v6.4.6 | three.js r184 empacotado em `libs/`, renderers reaproveitados por chave                                      | 14             | https://gitlab.com/riccisi/foundryvtt-dice-so-nice, `modules/dice-so-nice/libs/three.core.min.js` |
| 3D to Iso (`Ludibrium-VTT/3d-to-iso`) v0.5.0            | three.js r146 global (`vendor/three.min.js` via `"scripts"` no `module.json`) numa janela com prévia ao vivo | 12–14          | https://github.com/Ludibrium-VTT/3d-to-iso, https://foundryvtt.com/packages/3d-to-iso             |

Procurei por um módulo que mostre GLB dentro de uma **página de diário** (busca no GitHub por
"foundryvtt 3d", "fvtt 3d viewer", "foundry vtt journal 3d" e na web). Não achei nenhum público: o mais
próximo é o Chat Snap (popout, não página). O `johnackley/laniakea-fvtt` (GPL-3.0) é um visualizador 3D de
2021, sem atualização para V13/V14, e ficou de fora. Scenic 3D (https://foundryvtt.com/packages/scenic3d)
não tem código público e serve apenas como dependência de outro módulo.

## 1. Licença e se podemos reaproveitar código (somos MIT)

| Módulo                                             | Licença                                                                                                                                                    | Pode reaproveitar código?                                                                   |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Chat Snap                                          | GPL-3.0 (`gh repo view` → `gpl-3.0`; cabeçalho de `scripts/share-media/model-popout.js`)                                                                   | **Apenas estudo.** Copiar código GPL obrigaria o nosso módulo a ser GPL.                    |
| `<model-viewer>` (biblioteca usada pelo Chat Snap) | Apache-2.0 (https://github.com/google/model-viewer)                                                                                                        | Sim, como dependência: Apache-2.0 é compatível com MIT, desde que mantida a licença/NOTICE. |
| 3D Canvas (`levels-3d-preview`)                    | Sem arquivo LICENSE e `licenseInfo: null` na API do GitHub; README só aponta para Patreon                                                                  | **Apenas estudo** (sem licença = todos os direitos reservados).                             |
| `canvas3dcompendium` / `canvas3dtokencompendium`   | "Other"; o LICENSE do token compendium diz que os modelos "may not be sold" e são de artistas variados sob GPL (`modules/canvas3dtokencompendium/LICENSE`) | Apenas estudo; não redistribuir os modelos.                                                 |
| Dice So Nice                                       | AGPL-3.0 (API do GitLab, `license.key = agpl-3.0`)                                                                                                         | **Apenas estudo.** AGPL é incompatível com redistribuição sob MIT.                          |
| 3D to Iso                                          | Sem LICENSE (`licenseInfo: null`; `raw.githubusercontent.com/.../LICENSE` → 404)                                                                           | **Apenas estudo.**                                                                          |

Conclusão: nenhum dos módulos tem código que possamos copiar. Ideias e padrões (não o texto do código)
podem inspirar a nossa implementação, que continua sendo nossa e escrita do zero.

## 2. Como montam o visualizador, liberam o WebGL e lidam com vários visualizadores

### Chat Snap: popout ApplicationV2 + `<model-viewer>`

- `ModelPopout extends HandlebarsApplicationMixin(ApplicationV2)`, janela redimensionável de 720×600
  (`scripts/share-media/model-popout.js`). A biblioteca (~900 KB) é importada **sob demanda** em
  `_prepareContext` com `import()` dinâmico e cache da promessa; em caso de falha a promessa é zerada para
  permitir nova tentativa.
- O visualizador **não** fica na mensagem do chat porque o Foundry sanitiza o HTML da mensagem e removeria o
  elemento customizado (comentário no mesmo arquivo); a mensagem mostra só um selo "Click to view 3D".
- Não há `dispose` explícito: fechar a janela remove o elemento do DOM, e o `<model-viewer>` se
  desregistra sozinho. Isso funciona porque o `<model-viewer>` usa **um único `WebGLRenderer` singleton
  para todos os elementos da página** e copia os pixels para o canvas de cada um
  (`packages/model-viewer/src/three-components/Renderer.ts`: `static get singleton()`, `registerScene`,
  `unregisterScene`, `copyPixels`; decisão de projeto em https://github.com/google/model-viewer/issues/10).
  Assim, várias janelas abertas custam um só contexto WebGL.
- O three.js fica escondido dentro do bundle do `<model-viewer>` (o `model-viewer.min.js` do repositório
  traz REVISION `163`).

### 3D Canvas: renderer do mapa e prévia isolada

- O renderer principal reutiliza o contexto WebGL do PIXI (`new THREE.WebGLRenderer({ context: gl })`
  em `scripts/main.js`, `init3d`), ou seja, **não** abre um contexto próprio para a cena.
- A janela `ModelBaker` (`scripts/helpers/modelBaker.js`, `extends foundry.applications.api.ApplicationV2`)
  abre uma prévia com renderer próprio. A limpeza em `disposePreview()` segue exatamente o nosso checklist:
  `setAnimationLoop(null)`, percorre a cena dando `dispose` em geometria, materiais e texturas,
  `renderer.dispose()`, `renderer.forceContextLoss()`, `domElement.remove()`. Ela é chamada em
  `_onClose` e também ao descartar/salvar.
- Detalhe útil de ApplicationV2: como `_replaceHTML` troca o `innerHTML` a cada render, o módulo **mantém o
  renderer vivo e reanexa o canvas** em `_onRender` (`slot.append(this.preview.renderer.domElement)`), em
  vez de criar outro renderer a cada re-render.
- Para muitos modelos ao mesmo tempo (navegadores de assets e tokens) ele **não** cria renderers: mostra
  miniaturas `.webp` com `loading="lazy"` (`scripts/apps/assetBrowser.js`, `scripts/apps/tokenBrowser.js`:
  `preview: file.replace(".glb", ".webp")`).
- Carregamento: cache por caminho com deduplicação de requisições em andamento; modelos com
  `SkinnedMesh` nunca são clonados do cache porque "cloning loses the skeleton binding"
  (`scripts/helpers/helpers.js`, `getModel`/`_loadModel`). Erros de carga são engolidos (`catch → null`),
  sem mensagem ao usuário.
- `GLTFLoader` próprio com Draco vindo do CDN `https://www.gstatic.com/draco/versioned/decoders/1.5.7/`,
  um plugin que mantém só uma cena e deduplicação de texturas (`scripts/three/GLTFLoader.js`).
  Liga `THREE.Cache.enabled = true` (`scripts/main.js`), mas isso vale só para a cópia empacotada dele.

### Dice So Nice: pool de renderers por chave

- `DiceScene.initialize()` guarda renderers em `game.dice3d.dice3dRenderers[cacheKey]` e os reaproveita
  (`module/engine/DiceScene.js`, extraído de `main.js.map`). A prévia do editor de dados usa a chave
  `"editor"` e, ao fechar, só limpa a cena e tira o canvas do DOM: "renderer is shared via
  dice3dRenderers.editor, don't dispose it" (`module/rendering/DiceEditorPreview.js`, `dispose()`).
  O número de contextos fica limitado ao número de chaves.
- Draco é servido localmente: `draco.setDecoderPath('modules/dice-so-nice/libs/')` com o `.wasm` no pacote
  (`module/engine/DiceFactory.js`, `modules/dice-so-nice/libs/draco_decoder.wasm`).

### 3D to Iso: janela de prévia ao vivo

- Cria `new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })` na janela
  e, no `close()`, chama `setAnimationLoop(null)`, `renderer.dispose()` e libera a cena, mas **não** chama
  `forceContextLoss()` (`scripts/isometric-renderer.js`, linhas ~410–448 e ~498). O contexto só é liberado
  quando o coletor de lixo agir.
- Usa o three.js **global** r146 carregado via `"scripts": ["vendor/three.min.js", "vendor/GLTFLoader.js", ...]`
  no `module.json` e loaders em formato antigo `THREE.Loader` (`vendor/GLTFLoader.js`).

## 3. Problemas conhecidos

O volume de issues públicas é pequeno; o que existe:

- **Contexto WebGL perdido/estourado.**
  - 3D to Iso #1 "Rendering context crashes during image render" (fechada): imagens saíam em branco quando
    o contexto caía; resolvido com correções de vazamento de memória
    (https://github.com/Ludibrium-VTT/3d-to-iso/issues/1).
  - Dice So Nice #311 "WebGl Context Crash" ao trocar opções na prévia de configuração e #303 "Alt-tab in
    fullscreen mode crashes the canvas" (ambas fechadas, da época do V9)
    (https://gitlab.com/riccisi/foundryvtt-dice-so-nice/-/work_items/311, `/303`).
    Lição: mesmo com `dispose`, o contexto pode ser perdido; vale tratar o evento `webglcontextlost` e
    mostrar uma mensagem em vez de um canvas preto.
- **Zoom × rolagem da página.** No three.js 0.187 o `OrbitControls` registra `wheel` com
  `{ passive: false }` e chama `event.preventDefault()` sempre que o zoom está ligado
  (`node_modules/three/examples/jsm/controls/OrbitControls.js`, linhas 503 e 1782–1787). Com o cursor sobre
  o visualizador, a roda faz zoom e **o diário não rola**. O mesmo problema aparece no `<model-viewer>`
  (https://github.com/google/model-viewer/issues/1679: "if my mouse is inside modelviewer div it zoom
  instead of scrolling on the page"; a resposta dos mantenedores foi que a única saída era remover
  `camera-controls`). O Chat Snap evita isso por usar popout e põe `touch-action="pan-y"` só para toque
  (`templates/model-popout-dialog.hbs`).
- **CORS.** O `Loader` do three.js usa `crossOrigin = 'anonymous'` e `withCredentials = false` por padrão,
  e o `FileLoader` faz `fetch` com `credentials: 'same-origin'` (`node_modules/three/src/loaders/Loader.js`
  linhas 32/40; `FileLoader.js` linha 132). Arquivos do próprio servidor Foundry funcionam; arquivos em S3
  ou URLs externas precisam de cabeçalho CORS no servidor de origem. Os módulos estudados não tratam isso
  de forma especial (só ajustam `crossOrigin` em imagens e vídeos: `levels-3d-preview/scripts/entities/noteVisuals.js`,
  `dice-so-nice` `module/AssetsLoader.js`). Não encontrei issue aberta sobre CORS em GLB nesses módulos.
- **Arquivos grandes.** Todos os três que carregam GLB arbitrário ativam Draco (3D Canvas, Dice So Nice,
  3D to Iso). O 3D Canvas também depende de `meshoptimizer`, simplifica geometria em worker e tem uma
  janela que "assa" texturas e mostra o antes/depois de malhas, materiais, texturas, draw calls e tamanho
  do arquivo (`package.json`; `scripts/helpers/modelBaker.js`, `_renderHTML`). Decoder em CDN externo
  (3D Canvas) quebra em mesas offline; decoder no pacote (Dice So Nice, 3D to Iso) não.
- **Texturas.** O 3D Canvas deduplica texturas ao carregar (`scripts/three/textureDedupe.js`) e cria
  `customDepthMaterial` para materiais com alpha; não achei issue pública sobre texturas.
- **Conflito de versões do three.js.** Há pelo menos três cópias diferentes num mundo típico: r184
  (Dice So Nice), 0.187 (3D Canvas), r163 (dentro do `<model-viewer>` do Chat Snap) e r146 **global** em
  `window.THREE` (3D to Iso). Cada cópia empacotada executa o trecho de `three.core.js` que, se
  `window.__THREE__` já existe, avisa "WARNING: Multiple instances of Three.js being imported."
  (`node_modules/three/build/three.core.js`, linhas 61150–61156). O aviso é inofensivo quando cada módulo
  usa só a própria cópia, como manda a nossa skill `threejs-viewer`; quebraria se usássemos
  `window.THREE`, que pode ser o r146 do 3D to Iso.
- **Rastreadores de issue.** O 3D Canvas tem `open_issues_count: 0` e manda o suporte para
  https://theripper93.com/info/issues (README e https://github.com/theripper93/Levels/blob/v9/ISSUES.md);
  o Chat Snap tem só 2 issues, nenhuma sobre 3D (`gh issue list -R brunocalado/chat-snap`). Por isso
  a lista acima é curta e não prova que os problemas não existam.

## 4. Ideias de interface para a ficha de edição do GM

- **Botão de download** na barra do visualizador e **mensagem de carregamento** no lugar do modelo
  (Chat Snap: `templates/model-popout-dialog.hbs`, slot `poster` "Loading 3D model…").
- **Fundo neutro ligado a variáveis do tema** (`background-color: var(--color-bg, ...)`) para modelos
  sem ambiente ficarem legíveis no claro e no escuro (`styles/model-popout.css`). Isso combina com a nossa
  regra 7.
- **Prévia ao vivo na própria janela de configuração**, reanexando o canvas a cada re-render da
  ApplicationV2 (3D Canvas `ModelBaker._onRender`; Dice So Nice `DiceEditorPreview`).
- **Tabela de estatísticas do arquivo** (malhas, materiais, texturas, draw calls, tamanho) para o GM ver
  que o modelo é pesado antes de publicar (3D Canvas `ModelBaker._renderHTML`).
- **Zoom espelhado num campo numérico**: no 3D to Iso a roda do mouse altera o zoom e atualiza o
  `input[name="zoom"]` da ficha (`scripts/isometric-renderer.js`, ~linha 1012). É um bom modelo para
  "capturar a vista atual como initial view" com valores editáveis.
- **FilePicker do V13/V14** resolvido por `foundry.applications.apps.FilePicker.implementation`
  (`scripts/isometric-renderer.js`, linha 7).
- **Miniaturas estáticas** (`.webp`) em listas de muitos modelos, em vez de um renderer por item
  (3D Canvas `assetBrowser.js`).

## Recomendações para o nosso F1

1. **Não copiar código de nenhum módulo estudado** (GPL, AGPL ou sem licença). Escrever do zero e citar
   apenas a ideia (seção 1).
2. **Manter three.js empacotado e nunca usar `window.THREE`.** Aceitar o aviso "Multiple instances" como
   esperado e registrar isso no README/FAQ (seção 3, conflitos: r146 global do 3D to Iso).
3. **Manter o `dispose()` atual com `forceContextLoss()`.** Ele já faz o que o 3D Canvas faz e mais do que o
   3D to Iso. Acrescentar o tratamento de `webglcontextlost` com mensagem legível (seção 3, 3D to Iso #1 e
   DSN #311).
4. **Na ApplicationV2, não recriar o `ModelViewer` a cada re-render.** Guardar a instância e reanexar o
   canvas em `_onRender`, ou dar `dispose` antes de criar outra. Hoje a skill manda criar em `_onRender`,
   então precisamos garantir que um re-render da página/ficha não vaze contexto (seção 2, 3D Canvas
   `ModelBaker`).
5. **Resolver o conflito roda × rolagem do diário** antes de publicar: por exemplo, zoom só com Ctrl+roda ou
   após clicar no visualizador, configurando o `orbitMode` sem mudar o core (seção 3, OrbitControls
   `passive: false` e model-viewer #1679). Isso alimenta o ticket 04 (tamanho e interação).
6. **Vários visualizadores no mesmo diário:** manter a pausa por `IntersectionObserver` e considerar, como
   fallback, mostrar um pôster estático e só criar o renderer quando a página estiver visível ou for
   clicada (seção 2, miniaturas do 3D Canvas e singleton do model-viewer). Isso fica para depois do F1 se o
   teste "5 páginas × 20 aberturas" passar.
7. **Erros de carga visíveis:** diferenciar 404, CORS (URL externa/S3) e formato inválido numa mensagem
   via `game.i18n`, em vez de falhar em silêncio como o `_loadModel` do 3D Canvas (seção 2/3, CORS). Isso
   alimenta o ticket 05 (origem do arquivo).
8. **Draco/meshopt ficam fora do F1**, como plug-in futuro, e com decoder **dentro do pacote**, não em CDN
   (seção 3, arquivos grandes: CDN gstatic no 3D Canvas × `libs/` no Dice So Nice). Por ora, mostrar o
   tamanho do arquivo e sugerir `gltf-transform`.
9. **Ficha do GM:** prévia ao vivo com botão "usar vista atual como initial view", campos numéricos
   sincronizados, botão de download e, opcionalmente, o tamanho do arquivo (seção 4). Isso alimenta o
   ticket 03.
10. **Se reutilizar um mesmo modelo em várias páginas com cache, não clonar modelos com esqueleto** sem
    `SkeletonUtils.clone` (seção 2, nota do 3D Canvas sobre `SkinnedMesh`). No F1, sem cache, basta
    carregar de novo.
