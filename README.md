# Model Viewer 3D (journal-3d-viewer)

Módulo para **Foundry VTT V14** que adiciona páginas de journal com modelos 3D (GLB/glTF e OBJ).
Cada usuário gira e dá zoom no modelo sozinho, sem afetar a visão dos outros. System-agnostic,
testado principalmente com o Custom System Builder.

> Status: Fase 1 (MVP com GLB). Páginas de modelo 3D com arquivos `.glb`/`.gltf` e modo órbita.

## Como usar

1. Abra um diário e clique em **Nova página**. Escolha o tipo **Modelo 3D**.
2. Na ficha de edição, escolha um arquivo `.glb` (recomendado) ou `.gltf` e salve.
3. Na leitura da página: botão esquerdo gira, a roda dá zoom e o botão direito arrasta (pan).
4. Os botões no canto superior direito resetam a vista. Quem pode editar a página também pode salvar a vista
   atual como inicial ou voltar ao enquadramento automático.

A câmera é local: cada usuário mexe na própria vista e nada é sincronizado com os outros. Só a vista inicial
salva fica gravada na página.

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

### Testes

`npm run check` roda lint, formatação, tipos, arquitetura, testes unitários (Vitest) e build.
Não há testes E2E automatizados: o comportamento dentro do Foundry é testado à mão.

## Como o trabalho com agentes funciona

Leia `CLAUDE.md` (regras para os agentes) e `docs/ARCHITECTURE.md` (contratos de loaders e modos).
O planejamento é feito em Markdown em `docs/work/<recurso>/`, com as skills de
[mattpocock/skills](https://github.com/mattpocock/skills) (veja `.claude/skills/VENDORED.md`). No Claude Code:

- `/wayfinder <ideia>` mapeia um esforço grande como tickets de decisão e resolve um por sessão
- `/to-spec` transforma a conversa em `docs/work/<recurso>/spec.md`
- `/to-tickets` quebra a spec em tickets `docs/work/<recurso>/issues/NN-*.md`
- `/nova-feature docs/work/<recurso>` escreve os testes, implementa e revisa os tickets prontos
- `/revisar` revisa a branch atual
- `/release minor` prepara uma versão

## Licença

MIT
