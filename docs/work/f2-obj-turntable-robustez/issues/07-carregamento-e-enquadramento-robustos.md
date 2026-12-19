# Carregamento e enquadramento robustos

Type: grilling
Blocked by: 02
Status: resolved

## Question

O que entra de robustez no F2 além do que o F1 já faz: barra de progresso no carregamento, aviso de arquivo grande
(onde, a partir de quanto), **automatic framing** igual para GLB e OBJ (modelos minúsculos, gigantes, com eixo Z para
cima, fora da origem), e como o gate G2 (CSB, Simple Worldbuilding, D&D 5e, 5 páginas × 20 aberturas) é verificado à
mão?

## Answer

Resolvido em 2026-12-19 com a recomendação do agente (conversa delegada; revisar no fim do F2). Base:
[pesquisa do ticket 02](../research/02-filepicker-plus-media-optimizer-e-obj.md).

1. **Progresso**: os loaders aceitam `onProgress(loaded, total)` nas opções; o estado "Carregando…" mostra
   porcentagem quando o tamanho é conhecido, senão os MB já baixados.
2. **Arquivo grande**: na ficha de edição, depois de escolher `src`, o módulo pergunta o tamanho (requisição HEAD;
   se falhar, não mostra nada). Acima de **50 MB**, aviso: "Arquivo grande (N MB): pode travar computadores mais
   fracos. Comprima com gltf-transform." Limite numa constante pura com teste.
3. **Automatic framing**: o mesmo `frameBox` para todo formato; testes com OBJ minúsculo, gigante e fora da origem
   (parse do OBJ em memória). Sem girar Z para cima sozinho (fora do F2).
4. **D&D 5e**: não troca a ficha do subtipo; o fundo de papel aparece atrás do canvas transparente, o que é
   esperado (DECISIONS #14). Nunca criar `adjustTOCNumbering` no data model.
5. **Gate G2 à mão**: CSB, Simple Worldbuilding e D&D 5e; diário com 5 páginas 3D aberto e fechado 20 vezes sem
   "Too many active WebGL contexts"; OBJ com e sem MTL; turntable; janela do modelo e "mostrar aos jogadores" com
   dois usuários; janela destacada. Vira o último ticket, só do orquestrador.
