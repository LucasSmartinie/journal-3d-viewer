# Como funciona "Mostrar modelo aos jogadores"

Type: grilling
Blocked by: 01
Status: resolved

## Question

Quem pode mostrar, de onde (cabeçalho da página, ícone no visualizador), como escolhe os jogadores, e o que cada
jogador recebe: uma janela redimensionável só com o modelo, com a própria **local camera**, a **initial view** e o
modo da página? E se o jogador não tem permissão na página, a janela já está aberta, ou o limite de **active viewers**
está cheio? Nada da câmera é sincronizado (fora do escopo v1).

## Answer

Resolvido em 2026-12-19 com a recomendação do agente (conversa delegada; revisar no fim do F2). Base:
[pesquisa do ticket 01](../research/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md).

1. **Janela do modelo** (`ModelWindow`, ApplicationV2 própria, redimensionável, título = nome da página): mostra só o
   **viewer**, com os mesmos ícones (resetar; salvar/limpar **initial view** só para quem edita, quando aberta a
   partir da página). Um ícone novo "Abrir em janela" na barra do **viewer** da página abre essa janela **para o
   próprio usuário** (é o "popout" do ROADMAP); todo mundo pode, é local.
2. **Quem mostra**: só GM e Assistente (`user.isGM`), pelo ícone "Mostrar aos jogadores" na barra do **viewer** e
   na janela. O receptor recusa se quem enviou não for GM.
3. **Escolher jogadores**: um diálogo próprio (DialogV2) com "Todos os jogadores conectados" e uma caixa por
   jogador **conectado** (offline não recebe query). Ao confirmar, aviso "Modelo mostrado para N jogador(es)"; quem
   não respondeu ou recusou aparece num aviso.
4. **Transporte**: `CONFIG.queries["journal-3d-viewer.showModel"]` + `User#query` por jogador (sem `socket: true`).
   Leva uma **cópia dos dados** da página (uuid, nome, `src`, `mtl`, `mode`, `modeOptions`, `initialView`,
   `lighting`, `background`), como o "mostrar imagem" do core: o jogador vê o modelo **mesmo sem permissão** na
   página; o título só aparece se ele tiver ao menos LIMITED, senão "Modelo 3D". Nada da câmera de quem mostra vai
   junto: cada jogador começa na **initial view** (ou **automatic framing**) e gira com a própria **local camera**.
5. **Já aberta**: mostrar de novo a mesma página traz a janela para frente e atualiza os dados; a **local camera**
   fica se o arquivo for o mesmo.
6. **Active viewers**: a janela entra no mesmo controle de 7 vagas (chave própria por página, separada da página
   no diário). Como o usuário acabou de pedir para ver, ela pega a vaga como o "Carregar aqui" (desliga o mais
   antigo). Fechar a janela libera a vaga e faz `dispose()` (regra de ouro 4).
7. A janela não é aberta como popup do navegador (bloqueado sem gesto do usuário); o jogador pode destacá-la se
   quiser (ver "Janela destacada e várias páginas 3D no mesmo diário").
