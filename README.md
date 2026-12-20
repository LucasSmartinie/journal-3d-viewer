# Model Viewer 3D (journal-3d-viewer)

Módulo para **Foundry VTT V14** que adiciona páginas de journal com modelos 3D (GLB/glTF e OBJ).
Cada usuário gira e dá zoom no modelo sozinho, sem afetar a visão dos outros. System-agnostic,
testado principalmente com o Custom System Builder.

> Status: Fase 2 (OBJ, turntable, janela do modelo e "mostrar aos jogadores"). Falta a verificação manual do
> gate G2.

## Como usar

1. Abra um diário e clique em **Nova página**. Escolha o tipo **Modelo 3D**.
2. Na ficha de edição, escolha um arquivo `.glb` (recomendado), `.gltf` ou `.obj`.
3. Escolha o **modo de exibição**:
   - **Órbita** (padrão): botão esquerdo gira, a roda dá zoom e o botão direito arrasta (pan).
   - **Turntable**: o modelo gira sozinho, como numa tela de item de jogo antigo. Ajuste a velocidade, o sentido,
     o eixo (use Z para modelos exportados deitados) e se os jogadores podem arrastar. Arrastar pausa o giro, que
     volta ao soltar. A roda sempre dá zoom.
4. Na leitura da página, os botões no canto superior direito (aparecem ao passar o mouse):
   - **Resetar vista**, para todos.
   - **Abrir em janela**: abre o modelo numa janela redimensionável só para você. A janela pode ser destacada
     numa janela do navegador (botão "Detach" do Foundry).
   - **Mostrar aos jogadores** (só GM e Assistente): escolha "Todos os jogadores conectados" ou jogadores
     específicos; cada um recebe a janela do modelo, mesmo sem permissão na página (sem permissão, o título
     aparece como "Modelo 3D").
   - **Salvar vista atual como inicial** e **Voltar ao enquadramento automático**, para quem pode editar a página.

A câmera é local: cada usuário mexe na própria vista e nada é sincronizado com os outros, nem quando o GM mostra o
modelo aos jogadores. Só a vista inicial salva fica gravada na página.

No máximo 7 modelos 3D ficam ligados ao mesmo tempo em cada navegador (o limite de contextos WebGL é pequeno).
Páginas fora da tela são desligadas e religam sozinhas na mesma vista.

### Arquivos OBJ com materiais (`.mtl`) e texturas

- Com um `.obj`, a ficha de edição mostra o campo **Arquivo de materiais (.mtl)**. Deixe vazio para usar o `.mtl`
  citado dentro do OBJ (linha `mtllib`), procurado na pasta do OBJ.
- As texturas citadas no `.mtl` precisam estar **na mesma pasta do `.mtl`**, com os mesmos nomes.
- Se o `.mtl` ou alguma textura faltar, o modelo abre assim mesmo (sem cor ou sem aquela textura) e uma linha no
  rodapé do visualizador avisa o que faltou. As URLs que faltaram aparecem no console (F12).
- **Media Optimizer**: com ele ativo, as imagens enviadas viram `.webp` e os nomes são normalizados (minúsculas,
  espaços viram `-`, sem acentos), mas o `.mtl` não é reescrito. O módulo tenta achar a textura renomeada
  (`.webp` e nome normalizado) sozinho. Se ainda assim faltar, exclua a pasta do modelo nas opções do Media
  Optimizer ("Exclude Folders") ou copie os arquivos direto para a pasta Data do Foundry.
- O upload do Foundry não aceita `.tga`, `.dds` nem `.bin`. Prefira `.glb`, que leva tudo num arquivo só.

### Arquivos grandes

Durante o carregamento aparece a porcentagem baixada. Na edição, arquivos acima de 50 MB mostram um aviso: eles
podem travar computadores mais fracos. Comprima com [gltf-transform](https://gltf-transform.dev/)
(por exemplo `gltf-transform optimize entrada.glb saida.glb`).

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
