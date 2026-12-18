# Tamanho e interação do visualizador dentro da página

Type: prototype
Blocked by: 01
Status: resolved

## Question

Dentro da **3D model page**, qual a altura/proporção do visualizador (fixa, proporcional à largura, ajustável) e
como a interação convive com a página: a rodinha do mouse dá zoom no modelo ou rola a página (sempre, só com
modificador, só após clicar)? Arrastar com o botão direito faz pan? Como fica em telas pequenas?

Também decidir aqui (vindo de "Onde e como o GM define a initial view"): posição e aparência dos três botões do
visualizador: resetar vista (todos), "Salvar vista atual como inicial" e "Voltar ao enquadramento automático"
(só quem pode editar).

## Answer

Decidido pelo orquestrador em 2026-12-18 depois de testar o protótipo no Foundry. Protótipo: branch local
descartável `prototype/viewer-size-interaction` (commit `1fe5d60`, comando
`game.modules.get("journal-3d-viewer").api.openViewerPrototype()`), com três variantes. Venceu a **A**, com a roda do
mouse da **C**:

- **Tamanho**: faixa com proporção **16:9** que acompanha a largura da página, limitada a **70% da altura da
  janela** (`max-height: 70vh`). Em telas e janelas pequenas, ela encolhe junto com a largura. O GM não ajusta a
  altura.
- **Roda do mouse**: **sempre dá zoom** quando o mouse está sobre o visualizador. Consequência aceita: a página do
  diário não rola com o mouse em cima do modelo. Nada de Ctrl nem de "clique para ativar".
- **Pan**: arrastar com o botão direito move o modelo. Arrastar com o esquerdo gira a **local camera** (órbita).
- **Botões**: só ícones com tooltip, no **canto superior direito** do visualizador, que aparecem ao passar o mouse
  ou com foco do teclado. A ordem é resetar vista (todos), salvar vista atual como inicial e voltar ao
  **automatic framing** (só quem pode editar; o último só quando existe **initial view**).
