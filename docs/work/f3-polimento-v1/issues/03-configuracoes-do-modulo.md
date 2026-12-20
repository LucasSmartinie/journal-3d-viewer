# Configurações do módulo

Type: grilling
Blocked by: 01
Status: resolved

## Question

Que configurações o módulo oferece na v1.0, com qual escopo (mundo, usuário, cliente), padrões e efeito? Elas exigem
recarregar? Como o núcleo recebe esses valores sem ler `game.settings` (regra de ouro 2)?

## Answer

Resolvido em 2026-12-20 com a recomendação do agente (conversa delegada pelo orquestrador; revisar no fim do F3).

1. Duas configurações de **cliente** (cada navegador tem sua GPU), visíveis em "Configurar definições", ambas com
   `requiresReload: true` (simples e sem estado intermediário):
   - **Máximo de modelos 3D ligados** (`maxActiveViewers`): 1 a 16, padrão 7 (o limite do F1). Quem tem GPU forte
     sobe; quem tem PC fraco desce.
   - **Qualidade gráfica** (`renderQuality`): `quality` (padrão: antialiasing e até 2× a densidade de pixels, como
     hoje) ou `performance` (sem antialiasing, 1×), para PCs fracos (risco "modelos pesados travam PCs fracos").
2. O core não lê settings: o `ModelViewer` aceita `antialias` e `maxPixelRatio` nas opções (padrões = hoje) e o pool
   já aceita `limit`. Uma regra pura do core traduz a qualidade em opções do renderer e limita o número 1–16. O pool
   do cliente passa a ser criado na primeira vez que é usado (depois do `init`), lendo a configuração.
3. Nenhuma configuração de **mundo** na v1.0: padrões de fundo/iluminação para páginas novas ficam fora (cada página já
   tem os seus campos).
