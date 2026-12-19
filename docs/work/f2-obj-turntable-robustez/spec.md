# Spec F2 — OBJ, turntable, mostrar aos jogadores e robustez

Status: ready-for-agent

Origem: [mapa do F2](map.md) (tickets 01–07, resolvidos em 2026-12-19; as conversas foram delegadas ao agente pelo
orquestrador e são revisadas por ele no fim). Vocabulário em `GLOSSARY.md`.

## Problem Statement

Depois do F1, o GM só consegue mostrar modelos `.glb`/`.gltf`, sempre no modo órbita, e só dentro da página do
diário. Muitos modelos de RPG circulam como `.obj` + `.mtl` com texturas soltas, e o Media Optimizer (comum nas
mesas) renomeia essas texturas no upload. O GM também não tem como exibir o modelo em destaque para os jogadores,
como faz com uma imagem ("Mostrar aos jogadores"), nem como deixar um item girando sozinho como numa tela de jogo
antigo. E o visualizador nunca foi testado numa janela destacada, com arquivos grandes ou com o D&D 5e.

## Solution

- A **3D model page** aceita `.obj`, com `.mtl` opcional (escolhido ou achado pelo `mtllib`), e mostra o modelo
  mesmo quando materiais ou texturas faltam, com um aviso discreto. A edição explica onde as texturas devem ficar e
  o caso do Media Optimizer.
- A edição ganha um seletor de modo de exibição; cada modo declara as próprias opções e a ficha desenha os campos.
  O turntable ganha velocidade, sentido, eixo e "arrastar pausa o giro".
- Um ícone "Abrir em janela" abre o modelo numa janela redimensionável própria; o GM pode "Mostrar aos jogadores",
  escolhendo quem recebe essa janela. Cada um gira com a própria **local camera**.
- O **viewer** funciona numa janela destacada do V14; o carregamento mostra progresso; a edição avisa sobre
  arquivos acima de 50 MB; o gate G2 é verificado à mão em CSB, Simple Worldbuilding e D&D 5e.

## User Stories

1. Como GM, quero escolher um arquivo `.obj` numa **3D model page**, para mostrar modelos que só tenho nesse formato.
2. Como GM, quero indicar o `.mtl` do OBJ, para que o modelo apareça com cores e texturas.
3. Como GM, quero que o módulo ache sozinho o `.mtl` citado no OBJ quando eu não preencher o campo, para não
   precisar configurar duas vezes.
4. Como GM, quero ver o campo `.mtl` só quando o arquivo é `.obj`, para não me confundir com GLB.
5. Como GM, quero uma dica dizendo que as texturas devem ficar na pasta do `.mtl`, para saber como enviar os arquivos.
6. Como GM com Media Optimizer, quero ser avisado de que ele renomeia texturas, para evitar modelos sem textura.
7. Como GM com Media Optimizer, quero que o módulo tente achar a textura convertida para `.webp`/nome normalizado,
   para que o caso comum funcione sem mexer em nada.
8. Como jogador, quero ver o modelo mesmo se o `.mtl` ou uma textura faltar, em vez de um erro ou de um modelo preto.
9. Como GM, quero um aviso discreto no **viewer** dizendo que materiais ou N texturas faltaram, para corrigir depois.
10. Como GM, quero escolher na edição o modo de exibição (órbita ou turntable), para decidir como o modelo aparece.
11. Como GM, quero ajustar a velocidade do turntable, para um giro calmo ou rápido.
12. Como GM, quero escolher o sentido do giro.
13. Como GM, quero escolher o eixo do giro (vertical, X ou Z), para modelos exportados deitados.
14. Como GM, quero decidir se o jogador pode girar o modelo com o mouse no turntable, para alguns itens ficarem só
    em exibição.
15. Como jogador, quero que o giro pause enquanto eu arrasto e volte ao soltar, para examinar um detalhe.
16. Como jogador, quero dar zoom com a roda em qualquer modo, como no F1.
17. Como jogador, quero que "Resetar vista" também zere o giro.
18. Como autor de outro módulo, quero registrar um modo com opções e ver os campos aparecerem na edição, sem
    alterar este módulo.
19. Como GM com páginas antigas, quero que elas continuem abrindo iguais (opções vazias = padrões; modo
    desconhecido = órbita).
20. Como qualquer usuário, quero abrir o modelo numa janela própria redimensionável, para vê-lo maior.
21. Como GM, quero mostrar o modelo aos jogadores escolhidos, numa janela só com o modelo, como faço com imagens.
22. Como GM, quero escolher "todos os conectados" ou jogadores específicos.
23. Como GM, quero saber para quantos jogadores o modelo foi mostrado e quem não recebeu.
24. Como jogador, quero receber a janela mesmo sem permissão na página, como acontece com imagens.
25. Como jogador sem permissão, não quero ver o título secreto da página.
26. Como jogador, quero girar o modelo mostrado sem afetar ninguém, começando na **initial view** do GM.
27. Como GM, quero que mostrar de novo a mesma página reaproveite a janela aberta do jogador.
28. Como usuário, quero que janelas de modelo contem no limite de 7 **active viewers** e que a que eu acabei de
    abrir ganhe a vaga.
29. Como usuário, quero destacar o diário ou a janela do modelo numa janela do navegador e continuar vendo e girando
    o modelo, no tamanho certo.
30. Como usuário, quero que o modelo pause quando sai da tela também na janela destacada, para não gastar GPU.
31. Como jogador, quero ver a porcentagem do carregamento de arquivos grandes, para saber que algo está vindo.
32. Como GM, quero ser avisado na edição quando o arquivo passa de 50 MB, para comprimir antes da sessão.
33. Como GM, quero que modelos minúsculos, gigantes ou fora da origem apareçam enquadrados em qualquer formato.
34. Como GM de D&D 5e, quero que a página 3D funcione igual à de outros sistemas.
35. Como orquestrador, quero abrir e fechar 20 vezes um diário com 5 páginas 3D sem erro de contexto WebGL.

## Implementation Decisions

### Modos com opções declaradas (prefactor) e seletor de modo

- O contrato `DisplayMode` ganha campos opcionais: `label` (chave de tradução) e `options`, uma lista de
  descritores `{ key, type: "number" | "boolean" | "choice", default, min?, max?, step?, choices?: [{ value, label }],
label, hint? }` (rótulos e dicas são chaves de tradução; o core e os modos não traduzem nada).
- Um helper puro no core resolve as opções salvas de um modo: completa com padrões, converte tipos, limita números
  a `min`/`max`, troca escolhas inválidas pelo padrão e descarta chaves desconhecidas. Quem chama `setMode` passa as
  opções já resolvidas; o modo continua tolerante a opções ausentes.
- A ficha de edição mostra "Modo de exibição" (select dos modos registrados, rótulo traduzido ou o id) e, abaixo,
  os campos do modo escolhido, gerados dos descritores e gravados em `system.modeOptions.<key>`. Ao trocar o modo,
  a ficha re-renderiza com os campos do novo modo. Nenhum `if` por id de modo em `src/foundry` nem em `src/core`.
- O `mode` salvo que não existe mais cai em órbita na leitura (como no F1). Trocar o modo não apaga a **initial view**.
- A órbita não declara opções no F2 (pan/zoom continuam padrão).

### Turntable

- Opções: `speed` número 0–180 (graus/s, padrão 30, passo 5); `direction` escolha `ccw` (padrão) / `cw`;
  `axis` escolha `y` (padrão) / `x` / `z`; `allowDrag` booleano (padrão verdadeiro).
- Sempre usa controles de órbita para a roda dar zoom; pan desligado; rotação pelo mouse só com `allowDrag`.
  Enquanto o usuário arrasta, o giro pausa; ao soltar, volta do ângulo em que está.
- O giro roda o `pivot` no eixo escolhido; o reset do viewer já zera a rotação do `pivot`.
- Entra só por `src/modes` (+ traduções): o ticket não toca em `src/core` (gate G2).

### OBJ + MTL

- `src` aceita `.glb`, `.gltf`, `.obj` (regra pura + modelo de dados; mensagem de erro atualizada). `mtl` aceita
  vazio ou `.mtl`. Textos da edição e da dica do tipo de página mencionam OBJ.
- Campo `mtl` na edição só quando `src` termina em `.obj`; dica de texturas + Media Optimizer.
- O loader OBJ: se `mtl` vier vazio, lê a linha `mtllib` do texto do OBJ e procura esse arquivo na pasta do OBJ.
  Falha ao baixar/ler o `.mtl` não rejeita: o OBJ aparece com o material padrão e o resultado traz o aviso
  `materialsMissing`. Texturas: `\` vira `/`; cada textura que falha é tentada de novo como `.webp` e com o nome
  normalizado como o Media Optimizer faz (minúsculas, espaços → `-`, acentos → ASCII), nessa ordem; se nada
  funcionar, o mapa sai do material e o aviso `texturesMissing` conta quantas faltaram (URLs no console).
- O contrato do loader ganha `warnings?: { code: string, count?: number }[]` no resultado e `onProgress?` nas
  opções. Funções puras: extrair `mtllib`, montar as URLs alternativas de uma textura, normalizar nome.
- A ficha traduz os códigos e mostra uma linha discreta na parte de baixo do **viewer** (não bloqueia o modelo).

### Progresso, arquivo grande e enquadramento

- Loaders repassam progresso ao `onProgress(loaded, total)`. O estado "Carregando…" mostra `NN%` quando `total` é
  conhecido, senão `N,N MB`. Formatação numa função pura.
- Edição: com `src` preenchido, um HEAD pede o tamanho (`Content-Length`); se passar de `LARGE_MODEL_BYTES`
  (50 MB, constante pura) aparece o aviso de arquivo grande. Falha no HEAD = nenhum aviso.
- **Automatic framing**: o mesmo `frameBox`; testes com OBJ em memória (minúsculo, gigante, fora da origem).
- D&D 5e: não criar `adjustTOCNumbering` no data model; fundo de papel atrás do canvas é esperado.

### Viewer em janela destacada

- `ModelViewer` usa a janela do container (`ownerDocument.defaultView`) para `requestAnimationFrame`,
  `cancelAnimationFrame`, `ResizeObserver`, `IntersectionObserver` e `devicePixelRatio`, caindo em `globalThis`
  quando não houver. Quando `mount()` recebe um container de outra janela, ou o host chama um método público para
  avisar que o container mudou de janela, o viewer desliga os observadores e o laço antigos e os refaz na janela
  nova, sem recarregar o modelo nem mexer na **local camera**.
- `src/foundry` escuta `openDetachedWindow`/`closeDetachedWindow`; as fichas de página com viewer conferem se o
  elemento mudou de janela e refazem o viewer e o observador de visibilidade. A janela do modelo usa
  `_onDetach`/`_onAttach`.

### Janela do modelo e "Mostrar aos jogadores"

- Prefactor em `src/foundry`: a lógica de host do viewer da ficha (vaga no controle de **active viewers**, carregar,
  estados, ícones, perda de contexto) vira algo reaproveitável por qualquer host, para a página e a janela.
- `ModelWindow`: `HandlebarsApplicationMixin(ApplicationV2)`, `window.resizable: true`, tamanho inicial ~ 720×480,
  id único por página e por origem, título = nome da página (ou "Modelo 3D" se o usuário não pode ver a página
  em LIMITED). Mostra só o **viewer** e a barra de ícones; registra-se no controle de **active viewers** com chave
  própria (`window:<uuid>`) e pede a vaga como "Carregar aqui". Fechar libera a vaga e faz `dispose()`.
- Ícone "Abrir em janela" (todos) na barra do **viewer** da página: abre a `ModelWindow` local com os dados da página.
  Os botões de salvar/limpar **initial view** na janela aparecem só quando aberta a partir da página e o usuário
  pode editar.
- Ícone "Mostrar aos jogadores" (só `user.isGM`) na barra da página e da janela: diálogo (DialogV2) com "Todos os
  jogadores conectados" + uma caixa por usuário não-GM conectado. Envia por `User#query` a query
  `journal-3d-viewer.showModel` (registrada em `CONFIG.queries` no `init`) com uma cópia dos dados: `uuid`, `name`,
  `src`, `mtl`, `mode`, `modeOptions`, `initialView`, `lighting`, `background`. O receptor recusa se o remetente não
  for GM; abre ou atualiza a janela (mesma **local camera** se o arquivo for o mesmo) e responde. O GM recebe um aviso
  com quantos receberam e quantos falharam.
- Nada da câmera de quem mostra é enviado; cada um começa na **initial view** ou no **automatic framing**.

## Testing Decisions

- Bons testes olham comportamento externo: entrada → saída de funções puras, efeitos observáveis no `ModelViewer`
  com o renderer falso (`tests/unit/viewer*.test.js`), no controle de **active viewers** (`active-viewers.test.js`) e
  no `pivot`/câmera com modos de verdade (`mode-target.test.js`). Nada de WebGL real nem E2E (DECISIONS #12).
- Testados: helper de opções de modo; descritores do turntable e giro por eixo/sentido/pausa ao arrastar (eventos
  `start`/`end` dos controles); regras de extensão (`.obj`, `.mtl`); `mtllib`, URLs alternativas de textura, nome
  normalizado; loader OBJ com `data:` URLs ou `fetch` falso (MTL ausente → aviso, não rejeição); formatação do
  progresso e limite de arquivo grande; `frameBox` com OBJ parseado; viewer com janelas falsas (rAF/observadores da
  janela do container; troca de janela refaz tudo sem recarregar o modelo); chaves i18n em `en` e `pt-BR`
  (`i18n.test.js` já confere paridade).
- Só no Foundry (lista manual do orquestrador): ficha de edição com seletor e campos, query entre dois usuários,
  janela destacada, Media Optimizer real, D&D 5e, gate G2.

## Out of Scope

- Sincronizar câmera ("modo apresentação"), FBX, STL, Draco/meshopt.
- Normais suaves para OBJ sem `vn`; correção automática de eixo Z para cima; botão de pausar o giro para o leitor.
- Opções de fundo e iluminação na edição (F3); animações (F4); embutir em texto (F5); física (F6).

## Further Notes

- Pesquisas: [01](research/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md) e
  [02](research/02-filepicker-plus-media-optimizer-e-obj.md). Licenças: só estudo.
- `docs/ARCHITECTURE.md` deve registrar os contratos novos (opções de modo, `warnings`/`onProgress` do loader,
  janela do viewer) e a tabela de dados (`mtl` só OBJ; `src` aceita `.obj`).
