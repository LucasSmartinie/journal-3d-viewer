# 10: Página de modelo 3D mostrando um GLB

**What to build:** o GM cria uma página "Modelo 3D" pelo diálogo "Nova página", escolhe um `.glb` pelo FilePicker na
ficha de edição e, na leitura do diário, vê o modelo num **viewer** em faixa 16:9 onde gira (botão esquerdo), aproxima
(roda) e move (botão direito) a sua **local camera**. Um jogador abre a mesma página e mexe na própria câmera sem
afetar o GM. Fatia inicial da [spec do F1](../spec.md): esquema completo, ficha de leitura e de edição, ciclo de vida do
**viewer**, tradução do tipo. Sem botões de **initial view** ainda (ticket 11) e com a luz atual (ticket 12).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] O manifesto declara o subtipo da **3D model page** (`src` como caminho de arquivo da categoria de gráficos) e o
      tipo é registrado com modelo de dados e ficha próprios, como ficha padrão do tipo.
- [x] O modelo de dados tem todos os campos da tabela "Page data" do `docs/ARCHITECTURE.md`, cada um com o seu padrão
      (`initialView` = `null`); uma página criada sem dados abre sem erro.
- [x] O diálogo "Nova página" lista "Modelo 3D" / "3D Model" com a dica traduzida; o ícone `fa-solid fa-cube` aparece
      nos links `@UUID` e na janela da ficha. Textos em `en` e `pt-BR`.
- [x] A ficha de edição mostra nome, nível do título e categoria do core, o campo do arquivo com FilePicker e a dica
      de preferir `.glb`; não tem prévia 3D.
- [x] A ficha de leitura mostra o **viewer** em faixa 16:9 (até 70% da altura da janela) que acompanha a largura e
      se dimensiona sozinho (sem ler tamanho no `_onRender`).
- [x] Modo órbita: botão esquerdo gira, roda sempre dá zoom, botão direito faz pan.
- [x] O **viewer** sobrevive às re-renderizações: editar outra página do mesmo diário não recarrega o modelo nem move a
      **local camera**; trocar `src` recarrega.
- [x] `dispose()` ao fechar o diário, ao excluir a página, ao trocar de página no modo "uma página" e ao fechar a ficha.
- [x] O nome da classe da ficha sobrevive ao build (o id do registro de ficha não muda entre builds).
- [x] Nada do que o usuário faz com a câmera chama `update`, `setFlag` ou `updateSource` (regra de ouro 1).
- [x] `npm run check` verde; testes unitários novos só onde houver lógica pura (o grosso deste ticket é verificado à
      mão).
- [x] Checagem manual (orquestrador): GM no aplicativo e jogador num navegador em `http://localhost:30000` giram o
      mesmo modelo de forma independente, e o documento da página não muda.

## Comments

- 2026-12-18: implementado no branch `feat/f1-pagina-modelo-3d` (commits `b6b1dcb` testes, `2e1ba2d`
  implementação, `47bd423` correções da revisão). Reviewer: APPROVE. Critérios de código marcados com base no
  código, nos testes e na leitura do Foundry 14.371; o comportamento em execução depende da checagem manual do
  orquestrador. Status fica `in-progress` até essa checagem.
- 2026-12-18: checagem manual do orquestrador no Foundry passou em todos os itens (criar página, órbita centrada no
  modelo, re-render sem recarregar, troca de arquivo, liberação de WebGL, dois usuários, cubo antigo). Status `done`.
