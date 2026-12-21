# 13: Verificação manual e gate G3

**What to build:** o orquestrador testa a v1.0 no Foundry (fundo, iluminação, configurações, strings, PF2e, 3D Canvas,
Dice So Nice), publica a tag e instala por URL do manifest num Foundry limpo (foundryvtt.com adiado, DECISIONS #18).

**Blocked by:** 12

**Status:** ready-for-human

- [x] Roteiro manual do F3 passou (lista entregue pelo agente no fim do F3).
- [ ] PF2e, 3D Canvas e Dice So Nice sem conflitos.
- [ ] Tag `v1.0.0` empurrada; release criada pelo workflow com `module.zip` e `module.json`.
- [ ] Instalação pela URL do manifest num Foundry limpo funciona.
- ~~Pacote enviado e listado no foundryvtt.com.~~ Adiado: por ora só GitHub (DECISIONS #18).

## Comments

- 2026-12-21: roteiro manual do F3 rodado no CSB (aba de GM e aba de jogador): fundo, iluminação, janela do modelo,
  "mostrar de novo", página antiga, configurações e textos em pt-BR/en passaram. Corrigido o único achado: com uma cor
  inválida a página mantinha a cor salva, mas o campo continuava mostrando o texto digitado; agora a ficha é redesenhada
  com a cor salva (`backgroundFieldStale`). Pendente: ver a luz mudar com o diário destacado visível (só foi possível
  conferir ao re-anexar) e conferir as configurações num segundo navegador de verdade.
- 2026-12-21: achado do orquestrador: ao redimensionar a janela o modelo piscava até o usuário parar. Causa: mudar o
  tamanho do canvas apaga o que ele mostra e o loop só desenhava no quadro seguinte. Agora `resize()` desenha na hora e
  não mexe no canvas quando o tamanho não mudou. Conferir no Foundry: janela do modelo, diário e diário destacado.
- 2026-12-21: redimensionamento sem piscar conferido pelo orquestrador no Foundry. Decidido publicar só pelo GitHub
  por enquanto (DECISIONS #18).
