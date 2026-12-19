# 14: Viewers ativos: ligar ao aparecer e limite de 7

**What to build:** cada **viewer** liga sozinho quando a página entra na área visível do diário e nunca antes. Um
cliente mantém no máximo 7 **active viewers**, somando todos os diários: ao precisar ligar o 8º, o que está há mais
tempo fora da tela é desligado (fundo neutro) e religa sozinho quando volta à tela, na mesma **local camera** em que o
usuário o deixou (só em memória, durante a sessão). Se os 7 estiverem visíveis, o 8º mostra "Muitos modelos 3D
abertos" com "Carregar aqui", que desliga o mais antigo. Se o navegador derrubar o contexto WebGL, aparece "O
navegador descarregou o modelo 3D para liberar memória" com "Recarregar". Ver "Controle de active viewers" na
[spec do F1](../spec.md).

**Blocked by:** 11 (Initial view: salvar, limpar e resetar), pelo retrato da **local camera**

**Status:** done

- [x] Controle de **active viewers** num módulo puro, sem Foundry e sem WebGL, com testes unitários usando viewers
      falsos: limite de 7; desliga o há mais tempo fora da tela; recusa quando todos estão visíveis; "Carregar aqui"
      força o desligamento do mais antigo; guarda e devolve o retrato da **local camera** por página.
- [x] O **viewer** só é criado quando a página entra na área visível; antes disso não há contexto WebGL.
- [x] Um **viewer** desligado libera o contexto (`dispose()`) e religa na mesma **local camera** ao voltar.
- [x] Páginas que somem sem callback (mudança de permissão, filtro de busca) liberam a vaga.
- [x] Contexto perdido: mensagem traduzida com "Recarregar", que recria o **viewer**.
- [x] Nada disso grava em documento (regra de ouro 1).
- [x] `npm run check` verde.
- [x] Checagem manual: diário com 8 páginas 3D em "mostrar todas as páginas"; no máximo 7 ativas; rolar e voltar
      mantém a câmera; "Carregar aqui" funciona.

## Comments

- 2026-12-18: implementado no branch `feat/f1-active-viewers` (testes `13bcb0c`, implementação `5e13889`). O reviewer
  pediu mudanças (vaga liberada à toa durante o re-render do diário, loop após perda de contexto, foco, ARCHITECTURE);
  corrigido em `866a5af` (testes) e `d149c12`. Re-review: APPROVE. A câmera local fica guardada por página até recarregar
  o Foundry, também ao fechar e reabrir o diário (decisão 07). Falta a checagem manual; incluir nela: editar outra página
  com 7 viewers ativos (nenhum recarrega) e fechar o diário (vagas liberadas).
- 2026-12-19: checagem manual feita na verificação do G1 (ticket 16). Status `done`.
