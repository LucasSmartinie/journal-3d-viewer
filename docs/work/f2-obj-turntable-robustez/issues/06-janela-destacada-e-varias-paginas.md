# Janela destacada e várias páginas 3D no mesmo diário

Type: grilling
Blocked by: 01
Status: resolved

## Question

O que o módulo garante quando o diário (ou a janela de "mostrar aos jogadores") é destacado numa janela de navegador
separada pelo `detachWindow` do V14: o **viewer** liga, mede o tamanho certo e pausa fora da tela lá? E com várias
**3D model pages** no mesmo diário (o gate G2 pede 5 páginas abrindo e fechando 20 vezes), falta algo além do
controle de **active viewers** do F1?

## Answer

Resolvido em 2026-12-19 com a recomendação do agente (conversa delegada; revisar no fim do F2). Base:
[pesquisa do ticket 01](../research/01-mostrar-aos-jogadores-e-janelas-destacadas-no-v14.md).

1. **O viewer segue a janela do seu elemento**: `requestAnimationFrame`, `ResizeObserver` e `IntersectionObserver`
   vêm de `container.ownerDocument.defaultView`, não do `window` global. Ao `mount()` num container de outra janela
   (ou quando o host avisa que o elemento mudou de janela), o **viewer** refaz os observadores e o laço de render
   na janela nova, sem recarregar o modelo nem mexer na **local camera**. Isso fica no core, testado com janelas
   falsas.
2. **Quem avisa**: o Foundry move o mesmo elemento sem re-renderizar. A `ModelWindow` usa `_onDetach`/`_onAttach`;
   as páginas dentro do diário não recebem nada, então `src/foundry` escuta os hooks `openDetachedWindow` e
   `closeDetachedWindow` e cada ficha confere se o seu elemento mudou de janela, refazendo também o observador de
   visibilidade do controle de **active viewers**.
3. **Se o contexto WebGL cair** ao mover o canvas, vale a mensagem com "Recarregar" do F1. Comportamento real é
   checagem manual (lista na pesquisa).
4. **Várias páginas 3D**: o controle de **active viewers** do F1 já cobre; o F2 só acrescenta a verificação manual
   do gate G2 (5 páginas, abrir e fechar 20 vezes, sem erro de contexto WebGL) e a pausa fora da tela também
   dentro da janela destacada.
