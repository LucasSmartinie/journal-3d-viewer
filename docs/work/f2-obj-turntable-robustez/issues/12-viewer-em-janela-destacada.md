# 12: Viewer em janela destacada

**What to build:** ao destacar o diário (`detachWindow` do V14), cada **viewer** continua desenhando, mede o tamanho
certo e pausa fora da tela na janela nova, sem recarregar o modelo nem mexer na **local camera**; ao voltar, o
mesmo. Ver "Viewer em janela destacada" na [spec do F2](../spec.md).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `ModelViewer` usa rAF/cancel, `ResizeObserver`, `IntersectionObserver` e `devicePixelRatio` da janela do
      container (fallback `globalThis`); testes com janelas falsas.
- [x] `mount()` num container de outra janela, ou o método público de aviso, refaz laço e observadores na janela
      nova sem recarregar o modelo e mantendo a **local camera**; testes.
- [x] `src/foundry` escuta `openDetachedWindow`/`closeDetachedWindow` e as fichas com viewer se refazem
      (incluindo o observador de visibilidade das vagas).
- [x] `npm run check` verde. Checagem manual na lista do G2.

## Comments

- 2026-12-19: implementado no branch `feat/f2-obj-turntable-robustez` (testes antes, depois a implementação; reviewer por lote). Checagens que só o Foundry mostra ficam no ticket 15 (gate G2).
