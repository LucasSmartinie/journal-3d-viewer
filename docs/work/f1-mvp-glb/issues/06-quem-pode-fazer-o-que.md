# Quem pode fazer o quê

Type: grilling
Blocked by: 03
Status: resolved

## Question

Numa **3D model page**: quem pode salvar a **initial view** (só GM, ou qualquer dono da página)? Quem vê o botão de
resetar a **local camera**? O que um jogador com permissão só de observador (ou limitada) enxerga e pode fazer?

Contexto de "Onde e como o GM define a initial view": os botões de salvar e limpar a **initial view** ficam na
ficha de leitura, para "quem pode editar". Esta conversa define quem é esse grupo (GM, Assistente, dono da página)
e se o campo `initialView` deve ir para `gmOnlyFields`.

## Answer

Decidido com o orquestrador em 2026-12-18, com base em Q7 de
[research/01-paginas-de-diario-no-v14.md](../research/01-paginas-de-diario-no-v14.md).

1. **Salvar e limpar a initial view**: quem pode editar a página, ou seja, `sheet.isEditable`: GM, Assistente de GM
   e jogador dono da página. É a mesma regra do Foundry para o resto da página. **Sem `gmOnlyFields`**: o dono já
   pode trocar o arquivo e o título, então restringir só a vista não protege nada.
2. **Compêndio trancado**: a página não é editável, então ninguém vê salvar/limpar, nem o GM. Resetar continua para
   todos.
3. **Quem só observa**: quem vê a página pode girar, dar zoom, fazer pan e resetar. Tudo isso é local e nada é salvo.
   O módulo não cria regra própria de visibilidade: as permissões do diário e da página continuam decidindo quem a
   vê.
