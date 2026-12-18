# Spec: protótipo do cubo (portão G0)

## Objetivo

Provar que o three.js empacotado no módulo renderiza dentro do Foundry V14 e libera o WebGL ao fechar.

## Comportamento esperado

- A macro `game.modules.get("journal-3d-viewer").api.openPrototype()` abre uma janela com um cubo girando.
- O usuário pode arrastar para girar; ao soltar, o giro automático continua.
- Fechar a janela remove o canvas e libera o contexto WebGL.

## Critérios de aceite

- [x] Funciona num mundo com Custom System Builder 6.x no Foundry V14.
- [x] ~~Teste E2E `tests/e2e/prototype.spec.js`~~ removido: o projeto não tem E2E automatizado (DECISIONS #12).
- [x] Um erro proposital (ex.: usar `game` em `src/core`) é barrado pelo hook de lint.
- [x] CI verde no GitHub.

## Fora do escopo

Página de journal, upload de arquivos, OBJ, configurações do GM (isso é F1 e F2).
