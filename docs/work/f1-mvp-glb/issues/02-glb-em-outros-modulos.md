# Como outros módulos V14 mostram GLB

Type: research
Blocked by: —
Status: resolved

## Question

Como módulos públicos do Foundry V13/V14 exibem modelos GLB/glTF com three.js, e o que podemos aprender com eles?
Começar pelo Chat Snap (`brunocalado/chat-snap`), depois outros relevantes (por exemplo 3D Canvas, Dice So Nice).

1. Licença de cada um e se permite reaproveitar código (nosso projeto é MIT).
2. Como montam o visualizador numa janela/ficha, como liberam o contexto WebGL e lidam com vários visualizadores.
3. Problemas conhecidos (issues abertas) sobre zoom/rolagem, CORS, arquivos grandes, texturas, conflitos de three.js.
4. Ideias de interface úteis para a ficha de edição do GM.

## Answer

Achados completos em [research/02-glb-em-outros-modulos.md](../research/02-glb-em-outros-modulos.md).

- **Licenças: só estudo, nada de copiar.** Chat Snap é GPL-3.0, Dice So Nice é AGPL-3.0 e 3D Canvas / 3D to Iso não
  têm licença. O `<model-viewer>` do Google (Apache-2.0) seria compatível como dependência, mas a DECISIONS #3 já
  fixou three.js empacotado.
- **Nenhum módulo público mostra GLB dentro de uma página de diário**: o nosso caso não tem precedente direto.
- **Ciclo de vida**: o 3D Canvas mantém o canvas vivo e o reanexa a cada re-render da ApplicationV2. O Dice So Nice
  reaproveita renderers por chave. Lição para nós: não recriar o visualizador a cada re-render da ficha.
- **Problemas conhecidos**:
  - a roda do mouse no `OrbitControls` 0.187 bloqueia a rolagem do diário (alimenta o protótipo de tamanho e
    interação);
  - há relatos de contexto WebGL perdido (tratar `webglcontextlost` com mensagem legível);
  - erros de CORS em S3 ou URL externa (alimenta "De onde pode vir o arquivo");
  - Draco via CDN quebra mesas offline.
- **Ideias para a ficha do GM**: prévia ao vivo, "usar vista atual", campos numéricos sincronizados e tamanho do
  arquivo (alimenta "Onde e como o GM define a initial view").
