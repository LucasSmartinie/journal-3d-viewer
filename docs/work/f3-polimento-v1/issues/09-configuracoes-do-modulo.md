# 09: Configurações de cliente: máximo de modelos ligados e qualidade gráfica

**What to build:** em "Configurar definições", "Máximo de modelos 3D ligados" (1–16, padrão 7) e "Qualidade gráfica"
(Qualidade/Desempenho), só deste navegador, pedindo recarga. Ver "Configurações" na [spec do F3](../spec.md).

**Blocked by:** 07 (mesmo `ModelViewer`)

**Status:** done

- [x] Regras puras: limite 1–16 (inválido → 7) e qualidade → `{ antialias, maxPixelRatio }` (`quality` → true/2,
      `performance` → false/1, desconhecido → `quality`); testes.
- [x] `ModelViewer` aceita `antialias` e `maxPixelRatio` (padrões de hoje) e os usa ao criar o renderer e ao mudar de
      janela; testes.
- [x] Settings `maxActiveViewers` e `renderQuality` registradas no `init` (client, `config`, `requiresReload`); o pool
      é criado na primeira vez que é usado, com o limite da configuração; os viewers recebem as opções da qualidade.
- [x] Chaves i18n em `en` e `pt-BR`; `npm run check` verde.

## Comments

- 2026-12-20: implementado no branch `feat/f3-polimento-v1` (testes antes, depois a implementação; reviewer aprovou 07–11, sugestão de normalizar o fundo no host aplicada). Checagens que só o Foundry mostra ficam no ticket 13 (gate G3).
