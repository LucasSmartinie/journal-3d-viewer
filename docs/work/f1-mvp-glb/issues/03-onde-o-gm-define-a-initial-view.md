# Onde e como o GM define a initial view

Type: grilling
Blocked by: 01
Status: resolved

## Question

Onde o GM define a **initial view** de uma **3D model page**: numa prévia dentro da ficha de edição, num botão
"Salvar vista inicial" na ficha de leitura (só para quem pode), ou nos dois? E o que acontece com a **initial view**
salva quando o GM troca o arquivo do modelo (mantém, volta ao enquadramento automático, pergunta)?

## Answer

Decidido com o orquestrador em 2026-12-18 (conversa, 9 perguntas).

1. **Onde salvar**: o GM salva a **initial view** na **ficha de leitura**, dentro do diário. Quem pode editar a página
   vê "Salvar vista atual como inicial" e "Voltar ao enquadramento automático". A ficha de edição do F1 **não tem
   prévia 3D**: só o arquivo e os campos de título. Prévia na edição pode vir depois, se fizer falta.
2. **Initial view opcional**: sem **initial view**, a página usa **automatic framing**, calculado pelo tamanho do
   modelo. O campo `autoFrame` sai do esquema (ficaria redundante). Termo adicionado ao `GLOSSARY.md`.
3. **Troca de arquivo**: trocar o modelo de uma página apaga a **initial view** e volta ao **automatic framing**,
   com uma notificação ao GM.
4. **Outros usuários**: quando a **initial view** muda, a **local camera** de quem está olhando nunca pula. A nova
   vista vale no próximo reset ou na próxima abertura da página, apesar da re-renderização que o Foundry faz.
5. **Resetar vista**: aparece para todos os usuários que veem a página. Leva a **local camera** para a
   **initial view** ou, sem ela, para o **automatic framing**.
6. **Câmera do GM**: salvar não move nada. "Voltar ao enquadramento automático" move só a **local camera** do GM
   para o **automatic framing**.
7. **Retorno visual**: notificações traduzidas "Vista inicial salva", "Vista inicial removida" e o aviso da troca de
   arquivo. O botão "Voltar ao enquadramento automático" só aparece quando existe **initial view**.
8. **Posição e aparência dos botões**: decididas no protótipo "Tamanho e interação do visualizador dentro da página".
9. **Esquema**: o campo `camera` do `docs/ARCHITECTURE.md` passa a se chamar `initialView`, com formato
   `{ position, target, fov }` e padrão `null` (= **automatic framing**). A spec atualiza o `ARCHITECTURE.md`
   (sai `autoFrame`, `camera` vira `initialView`).

Observação para a implementação: hoje `ModelViewer.setModel({ autoFrame })` sobrescreve a câmera inicial recebida.
Com esta decisão, o enquadramento automático só se aplica quando não há **initial view**.
