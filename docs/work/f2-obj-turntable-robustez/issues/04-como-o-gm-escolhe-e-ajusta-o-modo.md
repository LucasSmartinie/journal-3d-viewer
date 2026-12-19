# Como o GM escolhe e ajusta o modo de exibição

Type: grilling
Blocked by:
Status: resolved

## Question

Onde o GM troca órbita por turntable e ajusta velocidade, sentido, eixo e "pausar ao arrastar"? Como a ficha de
edição mostra opções de um modo sem `if (mode === "turntable")` (regra de ouro 3, DECISIONS #5) e sem tocar em
`src/core` (gate G2)? O leitor pode pausar o giro só para si? O que acontece com `modeOptions` antigos e ids de modo
que não existem mais?

## Answer

Resolvido em 2026-12-19 com a recomendação do agente (conversa delegada pelo orquestrador; revisar no fim do F2).

1. **Onde**: na ficha de edição, abaixo do arquivo, um seletor "Modo de exibição" com os modos registrados
   (órbita, turntable e os de outros módulos). Ao trocar o modo, a ficha mostra só as opções daquele modo. Só quem
   edita a página muda isso; trocar o modo não apaga a **initial view**.
2. **Opções declaradas pelo modo**: cada modo pode declarar uma lista de opções (`key`, tipo `number`/`boolean`/
   `choice`, `default`, limites, escolhas e chaves de tradução de rótulo e dica) e um rótulo traduzível. A ficha
   desenha os campos a partir dessa lista e grava em `system.modeOptions.<key>`; nada na ficha ou no core pergunta
   qual é o modo. Um helper puro no core (`src/core`) completa e corrige as opções salvas (padrão, limite, tipo)
   antes de entregá-las ao `attach()`. Esse suporte genérico é um prefactor próprio; o ticket do turntable depois
   só mexe em `src/modes` (gate G2).
3. **Turntable**: `speed` 0–180 graus/s (padrão 30); `direction` horário/anti-horário (padrão anti-horário visto
   de cima, como hoje); `axis` vertical (Y, padrão), X ou Z — útil para OBJ exportado com Z para cima;
   `allowDrag` (padrão **ligado**): o leitor pode girar com o mouse, o giro pausa enquanto ele arrasta e volta ao
   soltar. A roda sempre dá zoom nos dois modos (decisão 04 do F1); pan só na órbita.
4. **Leitor**: sem botão de pausar o giro no F2 (arrastar já pausa). "Resetar vista" também zera o ângulo do giro.
5. **Dados antigos**: `modeOptions` vazio ou com chaves desconhecidas vale o padrão de cada opção; valores
   inválidos voltam ao padrão ou são limitados; id de modo inexistente cai em órbita (como no F1).
