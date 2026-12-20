# Model Viewer 3D (journal-3d-viewer)

Módulo para **Foundry VTT V14** que adiciona páginas de journal com modelos 3D (GLB/glTF e OBJ).
Cada usuário gira e dá zoom no modelo sozinho, sem afetar a visão dos outros. System-agnostic,
testado principalmente com o Custom System Builder.

> Status: **v1.0** (Foundry V14). Testado com Custom System Builder 6.x, D&D 5e e Simple Worldbuilding.

## Instalação

No Foundry, em **Módulos de complemento → Instalar módulo**, cole esta URL no campo **URL do manifesto** e clique
em **Instalar**:

```
https://github.com/lucassmartinie/journal-3d-viewer/releases/latest/download/module.json
```

Depois ative o **Model Viewer 3D** no mundo (Configurações → Gerenciar módulos). O módulo só funciona no Foundry
V14.

## Como usar

1. Abra um diário e clique em **Nova página**. Escolha o tipo **Modelo 3D**.
2. Na ficha de edição, escolha um arquivo `.glb` (recomendado), `.gltf` ou `.obj`.
3. Escolha o **modo de exibição**:
   - **Órbita** (padrão): botão esquerdo gira, a roda dá zoom e o botão direito arrasta (pan).
   - **Giratório (turntable)**: o modelo gira sozinho, como numa tela de item de jogo antigo. Ajuste a velocidade, o sentido,
     o eixo (use Z para modelos exportados deitados) e se os jogadores podem arrastar. Arrastar pausa o giro, que
     volta ao soltar. A roda sempre dá zoom.
4. Ainda na edição, escolha a **iluminação** e o **fundo**:
   - **Estúdio** (padrão): luz de sala com reflexos suaves; serve para a maioria dos modelos, inclusive metal.
   - **Suave**: luz uniforme, sem reflexos; boa para modelos low-poly ou de cor chapada.
   - **Dramática**: luz lateral forte e contraluz; combina com fundo escuro.
   - **Fundo transparente** (padrão): o modelo fica direto sobre a página. Desmarque para escolher uma **cor de
     fundo** sólida.

   Ao salvar, o diário aberto, a janela do modelo e a janela destacada mudam na hora, sem recarregar o modelo e sem
   mexer na câmera de ninguém. Quem recebeu o modelo por "Mostrar aos jogadores" vê a mudança quando o GM mostrar de
   novo.

5. Na leitura da página, os botões no canto superior direito (aparecem ao passar o mouse):
   - **Redefinir vista**, para todos.
   - **Abrir em janela**: abre o modelo numa janela redimensionável só para você. A janela pode ser destacada
     numa janela do navegador (botão "Detach" do Foundry).
   - **Mostrar aos jogadores** (só GM e Assistente): escolha "Todos os jogadores conectados" ou jogadores
     específicos; cada um recebe a janela do modelo, mesmo sem permissão na página (sem permissão, o título
     aparece como "Modelo 3D").
   - **Salvar vista atual como inicial** e **Voltar ao enquadramento automático**, para quem pode editar a página.

A câmera é local: cada usuário mexe na própria vista e nada é sincronizado com os outros, nem quando o GM mostra o
modelo aos jogadores. Só a vista inicial salva fica gravada na página.

Por padrão, no máximo 7 modelos 3D ficam ligados ao mesmo tempo em cada navegador (o limite de contextos WebGL é
pequeno). Páginas fora da tela são desligadas e religam sozinhas na mesma vista.

## Configurações

Em **Configurações → Configurar definições → Model Viewer 3D**. As duas valem só para o navegador em que foram
mudadas (cada computador tem a sua placa de vídeo) e pedem para recarregar o Foundry.

- **Máximo de modelos 3D ligados** (1 a 16, padrão 7): quantos modelos ficam ligados ao mesmo tempo, somando todos os
  diários e janelas. Acima disso aparece "Muitos modelos 3D abertos" com o botão **Carregar aqui**.
- **Qualidade gráfica**: **Qualidade** (padrão, com antialiasing e alta resolução em telas de alta densidade) ou
  **Desempenho** (sem antialiasing, resolução normal), para computadores fracos.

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

## Compatibilidade

- Foundry VTT V14 (testado no 14.371).
- Sistemas: Custom System Builder 6.x, D&D 5e e Simple Worldbuilding (testados). O módulo não lê nem grava dados do
  sistema, então deve funcionar com qualquer sistema que mantenha a ficha padrão de páginas de diário.
- Módulos: Filepicker Plus e Media Optimizer (veja OBJ acima). O three.js vai embutido no módulo, sem variável
  global, para não conflitar com 3D Canvas e Dice So Nice.

## Limitações

- Formatos: `.glb`, `.gltf` e `.obj` (+ `.mtl`). FBX, STL, Draco e meshopt não são aceitos.
- A câmera nunca é sincronizada: não há "modo apresentação" em que o GM controla a vista dos jogadores.
- Animações do modelo (rig) ainda não tocam; estão previstas para a v1.1.
- `.gltf` com arquivos `.bin` separados não pode ser enviado pelo upload do Foundry; use `.glb`.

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

### Publicar uma versão

O workflow `.github/workflows/release.yml` roda quando uma tag `vX.Y.Z` chega ao GitHub: confere se a tag bate com
`module.json`, `package.json` e o `CHANGELOG.md`, roda `npm run check`, monta `module.zip` (só `module.json`,
`dist`, `styles`, `templates`, `lang`, README, LICENSE e CHANGELOG) e cria a release com `module.zip` e
`module.json`. Para conferir localmente: `npm run build && node scripts/release.mjs vX.Y.Z` (gera `release/`).

## Licença

MIT
