# Spec: F1 — MVP com GLB

Status: done (gate G1 closed 2026-12-19)

Origem: mapa [F1 — MVP com GLB](map.md) (9 tickets resolvidos em 2026-12-18) e as pesquisas
[01](research/01-paginas-de-diario-no-v14.md) e [02](research/02-glb-em-outros-modulos.md). Vocabulário em
`GLOSSARY.md`: **3D model page**, **initial view**, **automatic framing**, **local camera**, **viewer**,
**active viewer**.

## Problem Statement

Um GM que usa Foundry VTT V14, em qualquer sistema (o principal é o Custom System Builder), não tem como mostrar um
modelo 3D aos jogadores dentro do diário. Hoje o módulo só abre um cubo de teste por comando de console. O GM quer
criar uma página de diário com um arquivo GLB, escolher de que ângulo o modelo aparece primeiro e deixar cada jogador
girar e aproximar o modelo na própria tela, sem que um atrapalhe o outro e sem travar o navegador quando o diário
tiver várias páginas 3D.

## Solution

Um novo tipo de página de diário, a **3D model page** ("Modelo 3D" no menu "Nova página"). O GM escolhe um arquivo
`.glb` ou `.gltf` na ficha de edição. Na leitura, a página mostra um **viewer** em faixa 16:9 onde cada usuário gira
(botão esquerdo), aproxima (roda do mouse) e move (botão direito) a sua **local camera**, sem salvar nada. Quem pode
editar a página salva a vista atual como **initial view**, o ângulo em que todos começam, ou volta ao
**automatic framing**. Todos podem resetar a vista. O módulo liga cada **viewer** só quando ele entra na tela,
mantém no máximo 7 **active viewers** e mostra mensagens claras quando o arquivo falta, é bloqueado ou está
corrompido. O cubo de teste é removido.

## User Stories

### Criar e configurar a página

1. Como GM, quero um tipo "Modelo 3D" no diálogo "Nova página", para criar uma **3D model page** como crio uma
   página de imagem.
2. Como GM, quero ver no diálogo a dica "Mostra um modelo .glb ou .gltf que cada jogador gira na própria tela.",
   para entender o tipo antes de criá-lo.
3. Como GM, quero que a página nova abra direto na ficha de edição, para escolher o arquivo em seguida.
4. Como GM, quero escolher o arquivo com o FilePicker do Foundry (inclusive com upload), para usar arquivos da pasta
   Data como faço com imagens.
5. Como GM que usa S3 ou a Forge, quero que URLs completas funcionem como arquivo, para usar o meu armazenamento.
6. Como GM, quero poder colar uma URL externa no campo, para mostrar um modelo hospedado em outro lugar.
7. Como GM, quero que o módulo recuse extensões diferentes de `.glb` e `.gltf` com uma mensagem traduzida, para não
   salvar uma página que nunca vai carregar.
8. Como GM, quero ver na ficha de edição a dica de preferir `.glb` (e que um `.gltf` precisa dos `.bin` e das texturas
   na mesma pasta, que o upload do Foundry não aceita), para não cair num modelo sem texturas.
9. Como GM, quero editar nome, nível do título e categoria da página como em qualquer página do core.
10. Como GM, quero ver um ícone de cubo nos links `@UUID` para a página e na janela da ficha, para reconhecer o tipo.

### Ver e mexer no modelo

11. Como jogador, quero ver o modelo dentro da página do diário, numa faixa 16:9 que acompanha a largura da página
    (até 70% da altura da janela), para ler o texto e olhar o modelo no mesmo lugar.
12. Como jogador, quero girar o modelo arrastando com o botão esquerdo, para olhar todos os lados.
13. Como jogador, quero aproximar e afastar com a roda do mouse sobre o modelo, para ver detalhes.
14. Como jogador, quero mover o modelo arrastando com o botão direito, para centralizar uma parte.
15. Como jogador, quero que nada do que eu faço com a câmera mude a tela dos outros jogadores nem o GM.
16. Como jogador, quero um botão "Resetar vista" que me leva à **initial view** (ou ao **automatic framing** se não
    houver uma), para recomeçar depois de me perder.
17. Como jogador, quero que os botões apareçam como ícones com dica no canto superior direito ao passar o mouse (ou com
    foco do teclado), para não cobrirem o modelo o tempo todo.
18. Como jogador com permissão só de observador, quero poder girar, aproximar, mover e resetar, porque nada disso
    salva coisa alguma.
19. Como jogador, quero ver o modelo com iluminação de estúdio neutra, para que metais e materiais brilhantes apareçam
    como o artista fez.
20. Como usuário do tema claro ou escuro, quero que o fundo do **viewer** combine com o tema do Foundry.

### Initial view

21. Como GM, quero um botão "Salvar vista atual como inicial" no **viewer** da página de leitura, para que todos
    comecem no ângulo que eu escolhi, no tamanho real em que vão ver.
22. Como GM, quero um botão "Voltar ao enquadramento automático", visível só quando existe **initial view**, para
    desfazer a vista salva.
23. Como GM, quero receber a notificação "Vista inicial salva" ou "Vista inicial removida", para saber que funcionou.
24. Como GM, quero que salvar não mexa na minha câmera, e que remover me leve ao **automatic framing**, para ver o
    resultado do que fiz.
25. Como jogador olhando o modelo enquanto o GM salva uma vista, quero que a minha **local camera** não pule; a nova
    vista vale no meu próximo reset ou na próxima abertura.
26. Como GM, quero que trocar o arquivo apague a **initial view** e me avise, porque a vista do modelo antigo não faz
    sentido no novo.
27. Como GM de uma página sem **initial view**, quero que o modelo apareça enquadrado automaticamente pelo tamanho.
28. Como jogador dono de uma página (por exemplo, um diário próprio), quero poder salvar e limpar a **initial view**
    dela, como edito qualquer outra coisa nela.
29. Como Assistente de GM, quero as mesmas ações do GM.
30. Como GM olhando uma página dentro de um compêndio trancado, quero ver só "Resetar vista", porque a página não é
    editável.

### Estados, erros e desempenho

31. Como GM de uma página sem arquivo, quero ver "Nenhum modelo escolhido" e "Edite a página para escolher um arquivo
    .glb" no lugar do **viewer**; jogadores veem só a primeira frase.
32. Como jogador, quero ver "Carregando…" enquanto o modelo baixa, para não achar que a página quebrou.
33. Como usuário, quero a mensagem "arquivo não encontrado" quando o caminho não existe.
34. Como usuário, quero a mensagem "o servidor do arquivo bloqueou o acesso (CORS)" quando um servidor externo recusar.
35. Como usuário, quero a mensagem "arquivo inválido ou corrompido" quando o arquivo não for um glTF legível.
36. Como GM que precisa diagnosticar, quero o detalhe técnico do erro no console.
37. Como usuário com o diário em "mostrar todas as páginas", quero que cada **viewer** só ligue quando a página entra
    na área visível, para não abrir WebGL à toa.
38. Como usuário com muitas páginas 3D abertas, quero no máximo 7 **active viewers**; ao ligar um 8º, o que está há
    mais tempo fora da tela é desligado e volta sozinho quando reaparecer.
39. Como usuário com 7 **active viewers** todos visíveis, quero que o 8º mostre "Muitos modelos 3D abertos" com o botão
    "Carregar aqui", que desliga o mais antigo.
40. Como jogador, quero que um **viewer** religado volte na mesma **local camera** em que eu o deixei (só durante a
    sessão).
41. Como jogador, quero que, se o navegador derrubar o WebGL, apareça "O navegador descarregou o modelo 3D para liberar
    memória" com o botão "Recarregar", em vez de uma tela preta.
42. Como usuário, quero que fechar o diário, trocar de página (modo uma página) ou excluir a página libere o WebGL.
43. Como GM que edita outras páginas do mesmo diário, quero que o modelo não recarregue nem perca a minha câmera a cada
    alteração, porque o Foundry redesenha todas as páginas visíveis.
44. Como usuário de português ou inglês, quero todos os textos do módulo no meu idioma.

### Módulo e integração

45. Como autor de outro módulo, quero continuar registrando formatos e modos pela API pública (`loaders` e `modes`).
46. Como mantenedor, quero o cubo de teste removido (janela, `api.openPrototype`, tradução e seção do README), para
    não confundir usuários.
47. Como mantenedor, quero que a preferência de ficha salva pelos usuários não quebre a cada build, para não perder a
    ficha registrada.
48. Como usuário de qualquer sistema (CSB, Simple Worldbuilding, D&D 5e), quero que a página funcione igual, porque o
    módulo não toca em dados de sistema.

## Implementation Decisions

### Esquema da 3D model page

- Subtipo `journal-3d-viewer.model` declarado no manifesto em `documentTypes.JournalEntryPage`, com `src` (e o `mtl`
  já previsto) em `filePathFields` na categoria `GRAPHICS`. Sem `gmOnlyFields`.
- `TypeDataModel` com o esquema completo do `docs/ARCHITECTURE.md`, todos com padrão (regra de ouro 8). Mudanças em
  relação ao ARCHITECTURE: o campo `camera` passa a se chamar `initialView`, e `autoFrame` sai.

  ```
  src          file path/URL   ""         (.glb/.gltf no F1; validado no modelo)
  mtl          file path       ""         (sem uso no F1; OBJ é F2)
  mode         mode id         "orbit"
  modeOptions  object          {}
  initialView  { position: {x,y,z}, target: {x,y,z}, fov } | null    null = automatic framing
  background   colour | ""     ""         ("" = fundo do tema)
  lighting     preset id       "studio"
  ```

- Validação de extensão no modelo de dados (o FilePicker do tipo `graphics` mostra também fbx/obj/stl/usdz e não pode
  ser restringido). Extensão inválida: atualização recusada com mensagem traduzida.
- Trocar `src` zera `initialView` na mesma atualização e notifica o GM.

### Regras puras da página (ponto de teste novo)

- Um módulo puro, sem Foundry, concentra as regras que a camada do Foundry só chama: extensões aceitas, padrões do
  esquema, "trocar o arquivo apaga a **initial view**" e a classificação de erros de carregamento em três categorias
  (não encontrado, bloqueado por CORS/rede, inválido), cada uma com sua chave de tradução.

### ModelViewer (core)

- **Initial view** é opcional. Sem ela, o **viewer** usa **automatic framing** ao receber o modelo. Com ela, o
  **automatic framing** nunca a sobrescreve (hoje `setModel` com `autoFrame` sobrescreve: corrigir).
- Trocar a **initial view** de um **viewer** aberto não move a **local camera**; só o reset a usa.
- O **viewer** expõe um retrato da **local camera** (posição, alvo, fov): é o que "Salvar" grava e o que o módulo
  guarda em memória para religar. Também aceita restaurar um retrato.
- Preset `studio`: ambiente neutro gerado com o `RoomEnvironment` do three.js (empacotado, sem arquivos nem CDN) mais
  uma luz principal suave. Fundo vazio = canvas transparente sobre o fundo do tema.
- O **viewer** avisa quem o criou quando o contexto WebGL é perdido.
- O core continua sem Foundry (regra de ouro 2) e o modo órbita continua um plug-in.

### Modo órbita

- Botão esquerdo gira, roda sempre dá zoom (a página não rola com o mouse sobre o modelo: decisão aceita), botão
  direito faz pan. Valores vindos do protótipo `prototype/viewer-size-interaction`, variante A com a roda da C.

### Controle de active viewers (ponto de teste novo)

- Um módulo puro, sem Foundry e sem WebGL, decide quem pode estar ativo: no máximo 7 **active viewers** por cliente,
  somando todos os diários. Ao pedir o 8º, desliga o **active viewer** há mais tempo fora da tela; se todos estiverem
  visíveis, recusa e o pedido fica com "Carregar aqui", que força o desligamento do mais antigo.
- Guarda em memória, por página, o retrato da **local camera** de **viewers** desligados. Nunca grava em documento.

### Ficha (camada Foundry)

- Classe que estende `JournalEntryPageHandlebarsSheet` com partes de leitura e de edição, registrada com
  `DocumentSheetConfig.registerSheet` para o tipo, como padrão. O nome da classe precisa sobreviver ao build (o id do
  registro usa o nome da classe): ajustar o build para não minificar nomes de classe.
- Leitura e edição são instâncias diferentes. **Só a leitura tem viewer**; a edição mostra nome/título/categoria (do
  core), o campo do arquivo e a dica de `.glb`, sem prévia 3D.
- O **viewer** fica na instância da ficha de leitura e sobrevive às re-renderizações: o canvas é reanexado ao novo
  contêiner e o modelo só recarrega quando `src` muda. Nunca dimensionar no `_onRender` (o elemento ainda não está no
  DOM no diário): o **viewer** se dimensiona pelo `ResizeObserver`.
- Liga quando a página entra na área visível (observador de visibilidade), pedindo vaga ao controle de **active
  viewers**.
- `dispose()` em `_onClose` e `_onCloseView`; páginas que somem sem callback (permissão, busca) são detectadas pelo
  observador de visibilidade / elemento desconectado.
- Botões no canto superior direito, ícones com tooltip, visíveis ao passar o mouse ou com foco: Resetar vista (todos),
  Salvar vista atual como inicial e Voltar ao enquadramento automático (só se `isEditable`; o último só com
  **initial view**). Compêndio trancado: só resetar.
- Salvar grava apenas `system.initialView` com o retrato da **local camera** do **viewer** de leitura (único write do
  módulo, regra de ouro 1). Ao receber o update, as fichas atualizam a **initial view** sem mover a **local camera**.
- Estados: sem arquivo (aviso, nenhum WebGL), carregando, erro (três mensagens), aguardando vaga ("Carregar aqui"),
  contexto perdido ("Recarregar").

### Descoberta, i18n e limpeza

- Rótulo do tipo "Modelo 3D" / "3D Model"; dica em `TYPES.HINTS`; ícone `fa-solid fa-cube` em `typeIcons` e na janela.
- Todos os textos novos em `lang/en.json` e `lang/pt-BR.json` (regra de ouro 9). CSS com prefixo do módulo e
  variáveis do tema (regra de ouro 7).
- Remover o protótipo do cubo, `api.openPrototype`, a chave de tradução dele e a seção do README. A API mantém
  `loaders` e `modes`.
- Atualizar `docs/ARCHITECTURE.md` (tabela de dados: `initialView`, sem `autoFrame`) e a skill `threejs-viewer` se
  algo nela contradizer estas decisões.

## Testing Decisions

- Um bom teste verifica comportamento externo por uma interface pública, nunca detalhes internos. Cada teste novo
  precisa falhar antes da implementação (test-writer separado do implementer).
- Pontos de teste (aprovados pelo orquestrador), todos em Vitest no ambiente node, dentro do `npm run check`:
  1. **`ModelViewer`**, pelo padrão de renderizador falso já usado nos testes do viewer: **initial view** opcional e
     **automatic framing**; automatic framing não sobrescreve a **initial view**; trocar a **initial view** não move
     a **local camera**; reset vai à **initial view** ou ao **automatic framing**; retrato e restauração da **local
     camera**; aviso de contexto perdido; `dispose` continua liberando tudo.
  2. **Controle de active viewers** (novo, puro): limite de 7, desligamento do mais antigo fora da tela, recusa quando
     todos estão visíveis, "Carregar aqui" força o desligamento, retrato da **local camera** guardado e devolvido.
  3. **Regras da 3D model page** (novo, puro): extensões aceitas e recusadas (com consulta/âncora na URL e maiúsculas),
     padrões do esquema, troca de `src` zera `initialView`, classificação dos três tipos de erro.
- Prior art: os testes atuais de viewer (renderizador falso), de registry (`extensionOf`) e de framing.
- Sem E2E automatizado (DECISIONS #12). Checagem manual do orquestrador no Foundry, com GM no aplicativo e um jogador
  num navegador ou janela anônima em `http://localhost:30000`:
  - dois usuários giram o mesmo modelo de forma independente e o documento não muda (gate G1);
  - salvar/remover **initial view** pelo GM; a câmera do jogador não pula; reset do jogador usa a vista nova;
  - trocar o arquivo apaga a vista e avisa;
  - extensão inválida recusada; arquivo inexistente, URL externa bloqueada e arquivo corrompido mostram a mensagem certa;
  - página sem arquivo; compêndio trancado; jogador dono salva a vista;
  - "todas as páginas" com 8 páginas 3D: no máximo 7 ativas, "Carregar aqui", religar mantém a câmera;
  - trocar de página no modo uma página e fechar o diário liberam o WebGL (gate G1); editar outra página não recarrega
    o modelo;
  - temas claro e escuro; pt-BR e inglês; CSB e Simple Worldbuilding.

## Out of Scope

- OBJ/MTL, turntable na interface, popout, teste de abrir e fechar 20 vezes: F2.
- Barra de progresso e aviso de arquivo grande: F2.
- Interface para escolher fundo e presets de luz: F3.
- Prévia 3D na ficha de edição.
- Animações do rig (F4), embutir em página de texto (F5), física (F6).
- Draco e outros formatos novos (quando vierem: decoder no pacote, nunca CDN).
- Sincronizar câmera entre jogadores ("modo apresentação"), FBX.
- Testes E2E automatizados (DECISIONS #12).

## Further Notes

- Licenças dos módulos estudados (Chat Snap GPL-3.0, Dice So Nice AGPL-3.0, 3D Canvas sem licença) permitem só
  estudo: nenhum código copiado.
- A confirmar no primeiro uso real (pesquisa 01): se `fields.system.fields.src` funciona no template de edição e a
  ordem das re-renderizações após um update.
- Protótipo de tamanho e interação: branch local `prototype/viewer-size-interaction` (nunca entra no `main`).
- Ao terminar o F1, marcar o checklist do F1 e o gate G1 no `docs/ROADMAP.md`.
