# Mapa: F2 — OBJ, turntable, mostrar aos jogadores e robustez

Label: wayfinder:map

## Destination

Uma spec `docs/work/f2-obj-turntable-robustez/spec.md` completa e sem decisões em aberto, pronta para o
`/to-tickets`. Escopo: o F2 do `docs/ROADMAP.md` (OBJ + MTL na edição, **automatic framing** para todo formato,
opções do turntable, várias páginas 3D no mesmo diário, janela destacada, estados de carregamento e erro, pausa fora
da tela), mais "mostrar modelo aos jogadores" e a compatibilidade com Filepicker Plus e Media Optimizer.

## Notes

- Domínio: módulo Foundry VTT V14, agnóstico de sistema. Vocabulário em `GLOSSARY.md` (**3D model page**,
  **initial view**, **automatic framing**, **local camera**, **viewer**, **active viewer**).
- Mapa só planeja: nenhum código é escrito aqui. A implementação vem depois, com `/to-tickets` e `/nova-feature`.
- Nesta F2 o orquestrador delegou as conversas (2026-12-19): os tickets de grilling são resolvidos com a
  recomendação do agente e apresentados ao orquestrador no fim, para revisão.
- Skills para cada sessão: `grilling` + `domain-modeling` (conversas), `research` (pesquisas), `foundry-v14-api`
  (API) e `threejs-viewer` (render, câmera, controles).
- Fontes locais para pesquisa: o Foundry 14.371 instalado (`resources/app`) e os módulos do Data do orquestrador
  (ver `CLAUDE.local.md`). Licenças: só estudo, nenhum código copiado.
- Regras de ouro do `CLAUDE.md` e `docs/DECISIONS.md` (sobretudo #2, #5, #12, #14). Gate G2: o turntable entra sem
  tocar em `src/core`.

## Decisions so far

<!-- uma linha por ticket resolvido: [título](issues/NN-slug.md): resumo da resposta -->

- [Como o V14 mostra mídia aos jogadores e destaca janelas](issues/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md): "Show Players" do core abre o diário (ou `ImagePopout` só para imagem); módulo usa `CONFIG.queries` + `User#query`; `detachWindow` move o mesmo elemento sem re-render; observadores e rAF precisam vir da janela do elemento.
- [Filepicker Plus, Media Optimizer, D&D 5e e OBJ/MTL no three 0.187](issues/02-filepicker-plus-media-optimizer-e-obj.md): Filepicker Plus não atrapalha; Media Optimizer troca texturas por `.webp` e renomeia; D&D 5e não troca a ficha do subtipo; textura ausente fica preta e `.mtl` ausente derruba o OBJ hoje.
- [Como o GM configura um OBJ com MTL](issues/03-como-o-gm-configura-obj-com-mtl.md): `src` aceita `.obj`; campo `mtl` só para OBJ, vazio = `mtllib`; falhas viram aviso parcial com tentativa `.webp`/slug; dica sobre Media Optimizer.
- [Como o GM escolhe e ajusta o modo de exibição](issues/04-como-o-gm-escolhe-e-ajusta-o-modo.md): seletor de modo na edição; modos declaram suas opções e a ficha desenha os campos; turntable com velocidade, sentido, eixo e arrastar (pausa).
- [Como funciona "Mostrar modelo aos jogadores"](issues/05-como-funciona-mostrar-aos-jogadores.md): `ModelWindow` redimensionável ("Abrir em janela" para todos); GM escolhe jogadores conectados; query leva cópia dos dados; cada um com sua **local camera**; entra nas 7 vagas.
- [Janela destacada e várias páginas 3D no mesmo diário](issues/06-janela-destacada-e-varias-paginas.md): viewer usa a janela do próprio elemento e se refaz ao mudar; hooks de janela destacada avisam as fichas; G2 manual.
- [Carregamento e enquadramento robustos](issues/07-carregamento-e-enquadramento-robustos.md): progresso em %, aviso acima de 50 MB na edição, mesmo `frameBox` testado com OBJ, verificação do G2 à mão.

## Not yet specified

_(vazio: todos os tickets resolvidos em 2026-12-19; o caminho até a spec está livre. Próximo passo: `/to-spec`.)_

## Out of scope

- Sincronizar a câmera entre jogadores ("modo apresentação"), FBX, Draco/meshopt, STL: fora da v1 (ROADMAP).
- Opções de fundo e iluminação na edição: F3. Animações do rig: F4. Embutir em texto: F5. Física: F6.
- Normais suaves para OBJ sem `vn` e correção automática de eixo Z para cima.
- Botão do leitor para pausar o giro (arrastar já pausa).
- Testes E2E automatizados (DECISIONS #12).
