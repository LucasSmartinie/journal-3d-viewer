# 14: Mostrar modelo aos jogadores

**What to build:** o GM clica "Mostrar aos jogadores" (barra do **viewer** da página e da janela), escolhe "Todos os
conectados" ou jogadores específicos e cada um recebe a janela do modelo, mesmo sem permissão na página (título
escondido sem LIMITED), começando na **initial view** e girando com a própria **local camera**. O GM vê quantos
receberam e quantos falharam. Ver "Janela do modelo e Mostrar aos jogadores" na [spec do F2](../spec.md).

**Blocked by:** 13 (Janela do modelo)

**Status:** done

- [x] Query `journal-3d-viewer.showModel` em `CONFIG.queries` (no `init`); payload puro montado e validado por
      funções testadas (só os campos da spec; nada de câmera).
- [x] Receptor recusa remetente que não é GM; abre ou atualiza a janela (mantém **local camera** se o arquivo for o
      mesmo).
- [x] Diálogo DialogV2 com "Todos os conectados" + caixa por jogador conectado; aviso de resultado.
- [x] Ícone visível só para `user.isGM`. Chaves i18n; `npm run check` verde.

## Comments

- 2026-12-19: implementado no branch `feat/f2-obj-turntable-robustez` (testes antes, depois a implementação; reviewer por lote). Checagens que só o Foundry mostra ficam no ticket 15 (gate G2).
