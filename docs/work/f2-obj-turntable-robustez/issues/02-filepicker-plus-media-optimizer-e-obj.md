# Filepicker Plus, Media Optimizer, D&D 5e e OBJ/MTL no three 0.187

Type: research
Blocked by:
Status: resolved

## Question

Nos módulos instalados no Data do orquestrador: o Filepicker Plus mostra prévia de `.glb`/`.gltf` como, e pode
atrapalhar o `<file-picker>` da ficha de edição ou o nosso three empacotado? O Media Optimizer converte o que no
upload (extensões, nomes, conteúdo do `.mtl`?) e isso quebra as texturas que um `.mtl` cita? O sistema D&D 5e
troca a ficha do diário ou das páginas de um jeito que afete um subtipo de outro módulo? No three 0.187: como o
`MTLLoader` resolve caminhos de textura, o que acontece quando uma textura falta, e que surpresas um OBJ traz
(escala, eixo Z para cima, normais, materiais sem MTL)?

## Answer

Achados completos, com arquivo e linha de cada fonte, em
[research/02-filepicker-plus-media-optimizer-e-obj.md](../research/02-filepicker-plus-media-optimizer-e-obj.md).

- **Filepicker Plus 6.1.2:** a prévia de `.glb`/`.gltf` só roda com o setting "3D Preview" (vem desligado) e o
  módulo 3D Portraits (`game.threeportrait`), que não está instalado. Ele não traz three e não mexe em
  `<file-picker>` nem em fichas. Não atrapalha.
- **Media Optimizer 6.0.1:** no upload, converte imagens para `.webp` e põe em slug o nome de **todo** arquivo
  (minúsculas, espaços viram `-`). Não reescreve o `.mtl`, então as texturas citadas nele quebram. Para evitar:
  "Exclude Folders", desligar as opções ou copiar a pasta direto para Data.
- **D&D 5e 6.1.2:** troca só a ficha do diário. As fichas de página dele valem só para os tipos dele, então o
  nosso subtipo não muda. Efeito cosmético: classes `dnd5e2`, fundo de papel atrás do canvas transparente.
- **Core:** `.obj` e `.mtl` são enviáveis, mas o picker `graphics` da ficha recusa `.png`/`.jpg`. `.tga`,
  `.dds` e `.bin` não são enviáveis.
- **three 0.187:** a textura é `pasta do .mtl + texto`, sem normalizar. Textura ausente não gera erro (só
  `manager.onError`) e o material fica preto ou invisível. `.mtl` ausente rejeita e hoje derruba o OBJ inteiro.
  Sem `vn`, as normais saem por face. `setURLModifier` existe (é síncrono).
- **Recomendações:** `.mtl` opcional com aviso, um `LoadingManager` por carregamento (normalizar URLs, coletar
  falhas, tirar os mapas quebrados), nova tentativa com `.webp` ou nome em slug, picker `any` para o `mtl`.
