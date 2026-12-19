# 16: Verificação do portão G1

**What to build:** o orquestrador percorre no Foundry a checagem manual da [spec do F1](../spec.md) ("Testing
Decisions"), o agente corrige o que falhar e, no fim, o F1 e o gate G1 são marcados no `docs/ROADMAP.md`. Não é
ticket para um agente pegar sozinho.

**Blocked by:** 10, 11, 12, 13, 14, 15

**Status:** ready-for-human

- [ ] Dois usuários (GM no aplicativo, jogador num navegador ou janela anônima) giram o mesmo modelo de forma
      independente e o documento não muda.
- [ ] Salvar e remover **initial view**; a câmera do jogador não pula; reset usa a vista nova; trocar arquivo apaga.
- [ ] Erros: extensão inválida, arquivo inexistente, URL bloqueada, arquivo corrompido; página sem arquivo.
- [ ] Permissões: compêndio trancado; jogador dono salva a vista; observador só faz ações locais.
- [ ] "Mostrar todas as páginas" com 8 páginas 3D: no máximo 7 ativas, "Carregar aqui", câmera mantida ao religar.
- [ ] Fechar o diário e trocar de página liberam o WebGL; editar outra página não recarrega o modelo.
- [ ] Temas claro e escuro; pt-BR e inglês; CSB e Simple Worldbuilding.
- [ ] `docs/ROADMAP.md`: checklist do F1 e gate G1 marcados.

## Comments

- 2026-12-18 (review do ticket 14): numa janela de diário destacada (`detachWindow` do V14), o IntersectionObserver
  pode nunca ver a página como visível, e o viewer pode não ligar. Conferir isso na checagem manual; janela
  destacada (popout) é escopo do F2.
