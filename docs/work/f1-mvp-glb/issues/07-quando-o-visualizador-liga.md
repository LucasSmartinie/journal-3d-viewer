# Quando o visualizador liga e quantos ficam ativos

Type: grilling
Blocked by: 04
Status:

## Question

Com o diário em "mostrar todas as páginas", cada **3D model page** visível abriria um contexto WebGL ao mesmo tempo
(ver a resposta de "Como o V14 registra e mostra um tipo de página de diário"). Quando o visualizador de uma
**3D model page** liga: sempre, só quando entra na tela, ou só depois que o usuário clica em "Carregar modelo"
(como a página de PDF)? Existe um limite de visualizadores ativos e o que acontece com os excedentes? O que o
usuário vê quando o contexto WebGL é perdido?

Contexto de "Tamanho e interação do visualizador dentro da página": o visualizador é uma faixa 16:9 (até 70vh),
com ícones no canto que aparecem ao passar o mouse, e a roda sempre dá zoom.

Contexto de "De onde pode vir o arquivo": sem arquivo, a página mostra um aviso e não abre contexto WebGL. Os erros
de carregamento aparecem como mensagem dentro do visualizador.
