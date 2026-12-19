# Como o GM configura um OBJ com MTL

Type: grilling
Blocked by: 02
Status: resolved

## Question

Na ficha de edição, como o GM liga um `.obj` ao seu `.mtl`: campo `mtl` sempre visível ou só para OBJ, achado
sozinho pelo nome, ou os dois? Que aviso explica que as texturas precisam ficar na pasta do `.mtl` (e o caso do
Media Optimizer)? O que o leitor vê quando o `.mtl` ou uma textura falta: erro, modelo cinza ou aviso parcial?
Quais extensões `src` passa a aceitar?

## Answer

Resolvido em 2026-12-19 com a recomendação do agente (conversa delegada; revisar no fim do F2). Base:
[pesquisa do ticket 02](../research/02-filepicker-plus-media-optimizer-e-obj.md).

1. **Extensões**: `src` aceita `.glb`, `.gltf` e `.obj` (validação no modelo de dados, mensagem nova). `.mtl` só
   no campo `mtl`, que aceita vazio ou um caminho terminado em `.mtl`.
2. **Campo `mtl`**: aparece na edição só quando `src` é `.obj` (o valor salvo fica, mesmo se escondido).
   Vazio = o módulo procura sozinho o `.mtl` citado na linha `mtllib` do OBJ, na pasta do OBJ. Campo preenchido
   sempre vence. Picker do mesmo tipo do F1 (`GRAPHICS`, que lista `.mtl`).
3. **Dica na edição** (só para OBJ): "As texturas citadas no .mtl precisam estar na mesma pasta do .mtl, com os
   mesmos nomes. Se o Media Optimizer estiver ativo, ele troca as imagens por .webp e muda os nomes no upload:
   exclua a pasta dele ou copie os arquivos direto para a pasta Data." README explica o mesmo.
4. **Falhas não derrubam o modelo**: `.mtl` ausente ou ilegível → o OBJ aparece com material cinza padrão e um
   aviso. Textura ausente → o loader tenta de novo com `.webp` e com o nome "slugificado" (o que o Media Optimizer
   gera); se ainda faltar, o mapa quebrado sai do material (nada de preto ou invisível) e o aviso conta quantas
   faltaram. `\` em `map_Kd` vira `/`.
5. **Aviso parcial**: uma linha discreta na parte de baixo do **viewer** ("O modelo abriu sem materiais" /
   "N texturas não encontradas"), para todos; a lista de URLs vai para o console. O contrato do loader ganha
   `warnings` opcional (códigos sem texto, traduzidos em `src/foundry`).
6. Normais facetadas de OBJ sem `vn` e correção automática de eixo Z para cima ficam fora do F2 (o GM reexporta;
   o eixo do turntable já ajuda).
