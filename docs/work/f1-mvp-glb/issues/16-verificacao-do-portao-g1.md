# 16: Verificação do portão G1

**What to build:** o orquestrador percorre no Foundry a checagem manual da [spec do F1](../spec.md) ("Testing
Decisions"), o agente corrige o que falhar e, no fim, o F1 e o gate G1 são marcados no `docs/ROADMAP.md`. Não é
ticket para um agente pegar sozinho.

**Blocked by:** 10, 11, 12, 13, 14, 15

**Status:** done

- [x] Dois usuários (GM no aplicativo, jogador num navegador ou janela anônima) giram o mesmo modelo de forma
      independente e o documento não muda.
- [x] Salvar e remover **initial view**; a câmera do jogador não pula; reset usa a vista nova; trocar arquivo apaga.
- [x] Erros: extensão inválida, arquivo inexistente, URL bloqueada, arquivo corrompido; página sem arquivo.
- [x] Permissões: compêndio trancado; jogador dono salva a vista; observador só faz ações locais.
- [x] "Mostrar todas as páginas" com 8 páginas 3D: no máximo 7 ativas, "Carregar aqui", câmera mantida ao religar.
- [x] Fechar o diário e trocar de página liberam o WebGL; editar outra página não recarrega o modelo.
- [x] Temas claro e escuro; pt-BR e inglês; CSB e Simple Worldbuilding.
- [x] `docs/ROADMAP.md`: checklist do F1 e gate G1 marcados.

## Comments

- 2026-12-18 (review do ticket 14): numa janela de diário destacada (`detachWindow` do V14), o IntersectionObserver
  pode nunca ver a página como visível, e o viewer pode não ligar. Conferir isso na checagem manual; janela
  destacada (popout) é escopo do F2.
- 2026-12-19: itens repetitivos testados no Chrome por uma sessão do Claude Code no Windows (cliente em inglês; as
  chaves pt-BR foram conferidas no arquivo). Passaram: os quatro erros e o `.fbx`, a página sem arquivo, o limite de 7
  (máximo 7 canvas medido a cada 50 ms), religar na mesma câmera, "Carregar aqui", editar outra página sem recarregar,
  a perda do WebGL com "Recarregar", fechar o diário e o modo "uma página", e a API. Corrigido depois: com o contexto
  perdido, o canvas aparecia branco atrás da mensagem (agora fica escondido) e o `dispose()` forçava de novo a perda,
  o que gerava o aviso do three "WEBGL_lose_context extension not supported". No 3c o aviso de "Muitos modelos" caiu na
  Fox 6, não na 8ª, porque o zoom foi simulado com CSS e a Fox 6 saiu da tela por um instante: é o comportamento
  esperado do controle de vagas, que atende pela ordem em que as páginas aparecem.
- 2026-12-19: o orquestrador confirmou os itens manuais (dois usuários, initial view, permissões, temas, pt-BR,
  CSB e Simple Worldbuilding); item 4 refeito em pt-BR depois da correção, sem fundo branco nem aviso. Gate G1 fechado.
