# 13: Janela do modelo ("Abrir em janela")

**What to build:** um ícone "Abrir em janela" na barra do **viewer** abre o modelo da página numa janela
redimensionável só com o **viewer**, para qualquer usuário, com a própria **local camera** e os ícones (resetar;
salvar/limpar **initial view** para quem edita). A janela conta nas 7 vagas e pega a vaga ao abrir; fechar libera.
Ver "Janela do modelo" na [spec do F2](../spec.md).

**Blocked by:** 12 (Viewer em janela destacada), que mexe no mesmo host do viewer

**Status:** ready-for-agent

- [ ] Prefactor em `src/foundry`: a lógica de host do viewer da ficha fica reaproveitável pela janela, sem mudar o
      comportamento da página (testes existentes verdes).
- [ ] `ModelWindow` (ApplicationV2, `resizable`), id por página, título ou "Modelo 3D" sem permissão LIMITED.
- [ ] Vaga própria (`window:<uuid>`) pedida como "Carregar aqui"; `dispose()` e liberação ao fechar (regra 4);
      `_onDetach`/`_onAttach` refazem o viewer.
- [ ] Ícone "Abrir em janela" para todos; nenhuma escrita em documento além de salvar/limpar a **initial view**.
- [ ] Chaves i18n, CSS prefixado; `npm run check` verde.
