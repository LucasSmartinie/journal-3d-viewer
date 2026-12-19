# Mapa: F1 — MVP com GLB

Label: wayfinder:map

## Destination

Uma spec `docs/work/f1-mvp-glb/spec.md` completa e sem decisões em aberto, pronta para o `/to-tickets`.
Escopo: o F1 do `docs/ROADMAP.md` (**3D model page** com GLB/glTF, ficha de leitura e de edição, FilePicker,
modo órbita, salvar **initial view**, botão de resetar, remover o cubo protótipo), mais estados mínimos de
carregamento e erro e o esquema de dados completo do `docs/ARCHITECTURE.md` com valores padrão.

## Notes

- Domínio: módulo Foundry VTT V14, agnóstico de sistema. Vocabulário em `GLOSSARY.md`
  (**3D model page**, **initial view**, **local camera**).
- Mapa só planeja: nenhum código é escrito aqui. A implementação vem depois, com `/to-tickets` e `/nova-feature`.
- Skills para cada sessão: `grilling` + `domain-modeling` (conversas), `research` (pesquisas), `prototype`
  (protótipos), `foundry-v14-api` (dúvidas de API) e `threejs-viewer` (render, câmera, controles).
- Respeitar as regras de ouro do `CLAUDE.md` e as linhas de `docs/DECISIONS.md` (sobretudo #1, #2, #5, #12).
- Sem testes E2E automatizados: o que só se verifica dentro do Foundry vira checagem manual do orquestrador.
- Escrever em português; termos técnicos e nomes de código em inglês.

## Decisions so far

<!-- uma linha por ticket resolvido: [título](issues/NN-slug.md): resumo da resposta -->

- [Como o V14 registra e mostra um tipo de página de diário](issues/01-paginas-de-diario-no-v14.md): subtipo em `documentTypes` + ficha `JournalEntryPageHandlebarsSheet`; leitura e edição são instâncias separadas; re-renders frequentes descartam o canvas; "todas as páginas" abre um contexto WebGL por página; `.bin` não sobe pelo upload.
- [Onde e como o GM define a initial view](issues/03-onde-o-gm-define-a-initial-view.md): botões na ficha de leitura (sem prévia na edição); **initial view** opcional, ausente = **automatic framing**; trocar o arquivo apaga a vista; a **local camera** dos outros nunca pula; campo `initialView` (padrão `null`) substitui `camera` e `autoFrame`.
- [Tamanho e interação do visualizador dentro da página](issues/04-tamanho-e-interacao-do-visualizador.md): faixa 16:9 até 70vh; roda sempre dá zoom (a página não rola sobre o modelo); botão direito faz pan; ícones com tooltip no canto superior direito, visíveis ao passar o mouse.
- [De onde pode vir o arquivo](issues/05-de-onde-pode-vir-o-arquivo.md): qualquer caminho ou URL (Data, S3, Forge); só `.glb`/`.gltf` validados no modelo de dados; três mensagens de erro distintas; dica na edição recomendando `.glb`; sem arquivo, aviso e nenhum WebGL.
- [Quem pode fazer o quê](issues/06-quem-pode-fazer-o-que.md): salvar e limpar a **initial view** = quem pode editar a página (GM, Assistente, dono), sem `gmOnlyFields`; compêndio trancado só reseta; observadores fazem tudo que é local.
- [Quando o visualizador liga e quantos ficam ativos](issues/07-quando-o-visualizador-liga.md): liga sozinho ao entrar na área visível; máximo de 7 **active viewers**, desligando o mais antigo fora da tela; **local camera** lembrada em memória ao religar; mensagem + "Recarregar" se o contexto WebGL cair.
- [Fundo e iluminação no F1](issues/08-fundo-e-iluminacao-no-f1.md): fixos, sem interface; fundo transparente sobre a variável do tema; `studio` = `RoomEnvironment` gerado no código + luz principal suave.
- [Como o GM acha o novo tipo de página](issues/09-como-o-gm-acha-o-novo-tipo.md): rótulo "Modelo 3D"/"3D Model", dica traduzida, ícone `fa-cube`; o Foundry já abre a edição; protótipo do cubo removido, API mantém `loaders` e `modes`.
- [Como outros módulos V14 mostram GLB](issues/02-glb-em-outros-modulos.md): nenhum mostra GLB em página de diário; licenças só permitem estudo; riscos são roda do mouse x rolagem, contexto WebGL perdido, CORS e Draco por CDN.

## Not yet specified

_(vazio: todos os tickets resolvidos em 2026-12-18; o caminho até a spec está livre. Próximo passo: `/to-spec`.)_

## Out of scope

- OBJ/MTL, turntable na interface, popout, teste de abrir/fechar 20 vezes: F2.
- Animações do rig: F4. Embutir em página de texto: F5. Física: F6.
- Compressão Draco e outros formatos novos (quando vierem, decoder dentro do pacote, nunca por CDN).
- Interface para escolher fundo e presets de luz: F3 (ver "Fundo e iluminação no F1").
- Sincronizar câmera entre jogadores ("modo apresentação"), FBX.
- Testes E2E automatizados (DECISIONS #12).
