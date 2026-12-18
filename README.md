# Model Viewer 3D (journal-3d-viewer)

Módulo para **Foundry VTT V14** que adiciona páginas de journal com modelos 3D (GLB/glTF e OBJ).
Cada usuário gira e dá zoom no modelo sozinho, sem afetar a visão dos outros. System-agnostic,
testado principalmente com o Custom System Builder.

> Status: Fase 0 (fundação). Ainda não há página de journal; só o protótipo do cubo.

## Desenvolvimento

Pré-requisitos: Node.js 22 ou mais novo, Git, Foundry VTT V14 instalado localmente.

```bash
npm install
npm run build        # gera dist/main.mjs
npm run check        # lint, formatação, tipos, arquitetura, testes unitários e build
```

### Ligar o repositório ao seu Foundry (Windows)

Crie um link da pasta do repositório para a pasta de módulos do Foundry. No **Prompt de Comando**
(ajuste os dois caminhos):

```bat
mklink /J "%LOCALAPPDATA%\FoundryVTT\Data\modules\journal-3d-viewer" "C:\caminho\para\journal-3d-viewer"
```

Depois rode `npm run dev` (recompila a cada mudança), ative o módulo num mundo de teste e recarregue
o navegador (F5) para ver alterações.

### Testar o protótipo (portão G0)

Num mundo com o módulo ativo, crie uma macro de script com:

```js
game.modules.get("journal-3d-viewer").api.openPrototype();
```

### Testes E2E (no seu computador)

1. Copie `.env.example` para `.env` e preencha a URL e o usuário GM do Foundry local.
2. `npx playwright install` (uma vez).
3. Com o Foundry aberto num mundo de teste: `npm run test:e2e`.

## Como o trabalho com agentes funciona

Leia `CLAUDE.md` (regras para os agentes) e `docs/ARCHITECTURE.md` (contratos de loaders e modos).
Specs novas vão em `docs/specs/` (use `_TEMPLATE.md`). No Claude Code:

- `/nova-feature docs/specs/<arquivo>.md` planeja, testa, implementa e revisa
- `/revisar` revisa a branch atual
- `/release minor` prepara uma versão

## Licença

MIT
