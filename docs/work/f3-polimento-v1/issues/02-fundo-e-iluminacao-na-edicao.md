# Fundo e iluminação na edição

Type: grilling
Blocked by: 01
Status: resolved

## Question

Como o GM escolhe a cor de fundo (ou fundo transparente) e o preset de iluminação de uma **3D model page**? Quais
presets vêm no módulo? Como a mudança chega aos **viewers** já abertos (página no diário, **model window**, janela
destacada, janela mostrada aos jogadores) sem recarregar o modelo nem mexer na **local camera**? Como fazer isso sem
`if (lighting === ...)` no core (DECISIONS #5)?

## Answer

Resolvido em 2026-12-20 com a recomendação do agente (conversa delegada pelo orquestrador; revisar no fim do F3).

1. **Fundo**: na edição, uma caixa "Fundo transparente" (marcada = `background: ""`, o padrão, DECISIONS #14) e um
   `<color-picker>` "Cor de fundo". Desmarcar sem cor escolhida usa um cinza escuro neutro (`#202020`). A cor salva é
   normalizada para `#rrggbb` minúsculo por uma regra pura do core; texto inválido mantém a cor salva antes (ou o
   cinza padrão). O campo continua `StringField` (pesquisa 01), sem migração de dados.
2. **Iluminação**: um seletor "Iluminação" com os presets do catálogo, como o seletor de modo: o contrato
   `LightingPreset` ganha `label` opcional (chave de tradução; sem ela a ficha mostra o id). Id desconhecido continua
   caindo em `studio`. Presets embutidos:
   - `studio` (padrão, o atual): ambiente de sala + luz principal suave; bom para PBR/metal.
   - `soft`: luz uniforme de céu/chão, sem reflexos de ambiente; bom para modelos low-poly ou com cor chapada.
   - `dramatic`: luz principal forte de lado + contraluz, ambiente fraco; combina com fundo escuro.
3. **Ao vivo**: o core ganha `setBackground(color)` e `setLighting(preset)` no `ModelViewer` (o renderer passa a
   nascer sempre com `alpha`, e a cor vira só `setClearColor(cor, 1 ou 0)`); `setLighting` descarta o preset antigo
   antes de aplicar o novo. O `ViewerHost` compara o fundo e o preset aplicados em todo `render()`, como já faz com o
   modo, e chama esses métodos só quando mudam. Assim, salvar a edição atualiza na hora a página no diário, a janela
   destacada e a **model window** aberta pela página (que está em `page.apps`). A janela mostrada aos jogadores é
   uma cópia: muda quando o GM mostra de novo. Nada disso toca na câmera local ou recarrega o modelo.
4. A janela de edição não ganha prévia 3D (continua sem viewer); o GM vê o resultado no diário aberto ao lado.
