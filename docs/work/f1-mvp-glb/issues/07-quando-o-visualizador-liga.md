# Quando o visualizador liga e quantos ficam ativos

Type: grilling
Blocked by: 04
Status: resolved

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

## Answer

Decidido com o orquestrador em 2026-12-18. Fatos usados: o Chrome/Electron permite por volta de 16 contextos WebGL
por página e derruba o mais antigo sem avisar; o canvas do Foundry e módulos como Dice So Nice e 3D Canvas já
ocupam alguns; a pausa fora da tela que já existe no core não libera o contexto.

1. **Quando liga**: o **viewer** de uma **3D model page** liga sozinho quando a página entra na área visível do
   diário. Não há botão "Carregar modelo". Antes de entrar na tela, nenhum contexto WebGL é aberto.
2. **Limite**: no máximo **7 active viewers** ao mesmo tempo no cliente, somando todos os diários abertos. Quando um
   8º precisa ligar, o módulo desliga o **active viewer** que está há mais tempo fora da tela. O desligado mostra um
   fundo neutro e liga de novo sozinho quando volta para a área visível. Se os 7 estiverem visíveis, o 8º mostra
   "Muitos modelos 3D abertos" com o botão "Carregar aqui", que desliga o mais antigo.
3. **Câmera ao religar**: um **viewer** religado volta na mesma **local camera** que o usuário tinha deixado. Ela fica
   guardada só na memória do navegador, por página, e some ao recarregar o Foundry. Nada vai para o documento
   (regra de ouro 1).
4. **Contexto perdido**: se o navegador derrubar o contexto mesmo assim, o **viewer** mostra "O navegador descarregou
   o modelo 3D para liberar memória" com o botão "Recarregar", em vez de uma tela preta.
