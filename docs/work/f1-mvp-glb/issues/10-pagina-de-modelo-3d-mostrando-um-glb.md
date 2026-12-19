# 10: Página de modelo 3D mostrando um GLB

**What to build:** o GM cria uma página "Modelo 3D" pelo diálogo "Nova página", escolhe um `.glb` pelo FilePicker na
ficha de edição e, na leitura do diário, vê o modelo num **viewer** em faixa 16:9 onde gira (botão esquerdo), aproxima
(roda) e move (botão direito) a sua **local camera**. Um jogador abre a mesma página e mexe na própria câmera sem
afetar o GM. Fatia inicial da [spec do F1](../spec.md): esquema completo, ficha de leitura e de edição, ciclo de vida do
**viewer**, tradução do tipo. Sem botões de **initial view** ainda (ticket 11) e com a luz atual (ticket 12).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] O manifesto declara o subtipo da **3D model page** (`src` como caminho de arquivo da categoria de gráficos) e o
      tipo é registrado com modelo de dados e ficha próprios, como ficha padrão do tipo.
- [ ] O modelo de dados tem todos os campos da tabela "Page data" do `docs/ARCHITECTURE.md`, cada um com o seu padrão
      (`initialView` = `null`); uma página criada sem dados abre sem erro.
- [ ] O diálogo "Nova página" lista "Modelo 3D" / "3D Model" com a dica traduzida; o ícone `fa-solid fa-cube` aparece
      nos links `@UUID` e na janela da ficha. Textos em `en` e `pt-BR`.
- [ ] A ficha de edição mostra nome, nível do título e categoria do core, o campo do arquivo com FilePicker e a dica
      de preferir `.glb`; não tem prévia 3D.
- [ ] A ficha de leitura mostra o **viewer** em faixa 16:9 (até 70% da altura da janela) que acompanha a largura e
      se dimensiona sozinho (sem ler tamanho no `_onRender`).
- [ ] Modo órbita: botão esquerdo gira, roda sempre dá zoom, botão direito faz pan.
- [ ] O **viewer** sobrevive às re-renderizações: editar outra página do mesmo diário não recarrega o modelo nem move a
      **local camera**; trocar `src` recarrega.
- [ ] `dispose()` ao fechar o diário, ao excluir a página, ao trocar de página no modo "uma página" e ao fechar a ficha.
- [ ] O nome da classe da ficha sobrevive ao build (o id do registro de ficha não muda entre builds).
- [ ] Nada do que o usuário faz com a câmera chama `update`, `setFlag` ou `updateSource` (regra de ouro 1).
- [ ] `npm run check` verde; testes unitários novos só onde houver lógica pura (o grosso deste ticket é verificado à
      mão).
- [ ] Checagem manual (orquestrador): GM no aplicativo e jogador num navegador em `http://localhost:30000` giram o
      mesmo modelo de forma independente, e o documento da página não muda.
