# 11: Initial view: salvar, limpar e resetar

**What to build:** no **viewer** da ficha de leitura, ícones com dica no canto superior direito (visíveis ao passar o
mouse ou com foco do teclado): "Resetar vista" para todos; "Salvar vista atual como inicial" e "Voltar ao
enquadramento automático" para quem pode editar a página. O GM salva o ângulo atual como **initial view**, todos
passam a começar nele, e a **local camera** de quem já está olhando não pula. Trocar o arquivo apaga a vista. Ver
"Initial view" na [spec do F1](../spec.md).

**Blocked by:** 10 (Página de modelo 3D mostrando um GLB)

**Status:** done

- [x] `ModelViewer`: sem **initial view** usa **automatic framing**; com **initial view**, o **automatic framing** não
      a sobrescreve ao carregar o modelo (teste unitário).
- [x] `ModelViewer`: trocar a **initial view** de um **viewer** aberto não move a **local camera**; o reset leva à
      **initial view** ou, sem ela, ao **automatic framing** (teste unitário).
- [x] `ModelViewer`: expõe um retrato da **local camera** (posição, alvo, fov) e restaura um retrato (teste unitário).
- [x] Botões aparecem conforme a permissão: salvar/limpar só com a ficha editável (GM, Assistente, dono); compêndio
      trancado mostra só "Resetar vista"; "Voltar ao enquadramento automático" só quando existe **initial view**.
- [x] Salvar grava apenas `system.initialView` com o retrato da **local camera**, não move a câmera do GM e mostra
      "Vista inicial salva". Remover grava `null`, leva a câmera do GM ao **automatic framing** e mostra "Vista
      inicial removida".
- [x] Quando a **initial view** muda, as fichas abertas atualizam a vista guardada sem mover a **local camera**.
- [x] Trocar `src` zera `initialView` na mesma atualização e notifica o GM.
- [x] Textos traduzidos em `en` e `pt-BR`; CSS com prefixo do módulo e variáveis do tema.
- [x] `npm run check` verde.
- [x] Checagem manual: o GM salva uma vista enquanto o jogador gira; a câmera do jogador não pula; o reset do jogador
      vai para a vista nova; um jogador dono de uma página salva a vista dela.

## Comments

- 2026-12-18: implementado no branch `feat/f1-initial-view` (testes `daee774`, implementação `3b7a853`, ajuste do
  plano de corte com testes). Reviewer: APPROVE. Critérios de código marcados; falta a checagem manual. Incluir nela:
  página com título oculto e diário rolado, para ver se o botão de editar do core cobre a barra de ícones.
- Desvio de processo registrado pelo reviewer: o teste de `page-rules` entrou junto com a implementação. Nos tickets 13
  e 14, testes novos sempre antes, pelo test-writer.
- 2026-12-19: checagem manual feita na verificação do G1 (ticket 16). Status `done`.
