# 07: Fundo transparente ou cor sólida na edição, ao vivo

**What to build:** na edição da **3D model page**, "Fundo transparente" (padrão) e "Cor de fundo". Salvar muda na hora
o fundo de todo **viewer** aberto da página (diário, janela destacada, **model window** da página), sem recarregar o
modelo nem mover a **local camera**. Ver "Fundo e iluminação" na [spec do F3](../spec.md).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Regra pura que normaliza a cor (`#rgb`/`#rrggbb`, maiúsculas, espaços → `#rrggbb`; resto inválido) e resolve o
      fundo enviado (`transparent` → `""`; válida → normalizada; inválida → anterior ou `#202020`); testes.
- [x] `ModelViewer` cria o renderer sempre com `alpha` e ganha `setBackground(color)`: vazio = clear color com alpha 0,
      cor = alpha 1; não mexe em câmera, pivot nem modelo; testes com renderer falso.
- [x] `ViewerHost` aplica um fundo novo a um viewer existente a cada render, só quando muda.
- [x] Edição com caixa "Fundo transparente" + `<color-picker>`; o submit grava `system.background` pela regra pura e
      não envia o campo da caixa ao documento.
- [x] Chaves i18n em `en` e `pt-BR`; `docs/ARCHITECTURE.md` atualizado; `npm run check` verde.

## Comments

- 2026-12-20: implementado no branch `feat/f3-polimento-v1` (testes antes, depois a implementação; reviewer aprovou 07–11, sugestão de normalizar o fundo no host aplicada). Checagens que só o Foundry mostra ficam no ticket 13 (gate G3).
