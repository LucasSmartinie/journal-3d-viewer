# 15: Documentação e verificação do portão G2

**What to build:** README (OBJ/MTL, Media Optimizer, turntable, janela, mostrar aos jogadores), ARCHITECTURE e
ROADMAP atualizados; o orquestrador percorre a checagem manual do G2 e o agente corrige o que falhar.

**Blocked by:** 08, 09, 10, 11, 12, 13, 14

**Status:** done

- [x] README, ARCHITECTURE (contratos e tabela de dados) e GLOSSARY (se surgir termo novo) atualizados.
- [x] Checagem manual: CSB, Simple Worldbuilding e D&D 5e; diário com 5 páginas 3D aberto e fechado 20 vezes sem
      erro de contexto WebGL; OBJ com/sem MTL e com Media Optimizer; turntable; janela do modelo; mostrar aos
      jogadores com dois usuários; janela destacada; Filepicker Plus ativo.
- [x] `docs/ROADMAP.md`: checklist do F2 e gate G2 marcados.

## Roteiro da checagem manual (G2)

Preparação: `git switch feat/f2-obj-turntable-robustez`, `npm run build` (ou `npm run dev`), F5 no Foundry. GM no
aplicativo e um jogador numa janela anônima do Chrome. Arquivos: um `.glb`, um `.obj` com `.mtl` e textura `.png`
na mesma pasta, e um `.glb` acima de 50 MB.

1. Modo de exibição: seletor na edição; turntable com velocidade, sentido, eixo e "arrastar"; trocar modo ou
   opções muda o diário aberto (GM e jogador) sem a câmera pular; velocidade 0 para; arrastar pausa e retoma; roda
   dá zoom; resetar zera o giro; vista inicial não é apagada ao trocar o modo.
2. OBJ: campo `.mtl` só para `.obj`; com `.mtl` vazio usa o `mtllib`; `.mtl` inexistente = modelo cinza + aviso
   âmbar; textura apagada = cor do `Kd` + "1 textura(s)…"; com Media Optimizer ativo, enviar a textura de novo (vira
   `.webp` com nome normalizado) e a textura aparece sem aviso; `.fbx` recusado; `foo.png` no `.mtl` recusado.
3. Progresso e tamanho: "Carregando… NN%" quando o servidor manda o tamanho, "Carregando… N MB" quando manda comprimido
   sem `Content-Length` (o caso do Foundry com OBJ/texto); aviso de arquivo grande na edição.
4. Abrir em janela: redimensionável, sem duplicar, câmera própria, salvar/limpar vista só para quem edita, fecha
   ao apagar a página, 20 aberturas/fechamentos sem "Too many active WebGL contexts".
5. Mostrar aos jogadores: ícone só para GM; sem jogadores conectados = aviso; "Todos" e seleção individual;
   jogador sem permissão vê "Modelo 3D", com LIMITED vê o nome; mostrar de novo mantém a câmera do jogador;
   nada muda no documento.
6. Janela destacada: destacar o diário e a janela do modelo; o modelo continua girando, no tamanho certo, pausa
   ao rolar para fora; re-anexar funciona; se o contexto cair, "Recarregar".
7. Gate G2: diário com 5 páginas 3D em "mostrar todas", abrir e fechar 20 vezes sem erro de WebGL no console; tudo
   em CSB, Simple Worldbuilding e D&D 5e (no 5e o fundo de papel atrás do modelo é esperado); Filepicker Plus
   ativo não atrapalha o seletor de arquivo.
8. Regressão do F1: estados vazio/erro, limite de 7 com "Carregar aqui", câmera mantida ao religar, temas claro e
   escuro, pt-BR e inglês.

## Rodada 1 (2026-12-19, via Claude no Chrome, mundo CSB)

Passou: 1, 4, 5, 6, 7 (só CSB), 8; 2 e 3 com os ajustes abaixo. O item 6 foi conferido com a janela destacada
visível; o buffer 1×1 visto antes era efeito da janela escondida, não bug.

Corrigido depois da rodada:

- Trocar só o `.mtl` agora recarrega o modelo aberto (mesmo viewer, mesma câmera) e o aviso acompanha.
- OBJ sem material fica cinza neutro, não branco.
- Turntable: trocar de eixo ou de modo não deixa inclinação acumulada.
- Trocar de modo não apaga mais as opções do outro modo (voltar para Turntable traz velocidade e eixo de volta).

Falta: reteste desses quatro itens (build a partir do commit cac803d) e item 7 em Simple Worldbuilding e D&D 5e.

## Rodada 2 (2026-12-19, via Claude no Chrome, mundos D&D 5e e Simple World-Building)

Testes básicos (renderização, vazia, erro, botões, janela, mostrar ao jogador, 20 aberturas, WebGL) passaram nos dois
mundos. Das correções da rodada 1, `.mtl` inexistente e eixo Z → Y passaram; Turntable → Órbita → Turntable falhou:
a ficha salva a cada mudança e, no submit da troca de modo, o formulário ainda não tem os campos do novo modo, então
gravava os padrões. Corrigido: as opções enviadas são juntadas às já salvas antes de resolver.

Falta: reteste do Turntable → Órbita → Turntable (um mundo basta).

## Reteste final (2026-12-19)

Turntable → Órbita → Turntable mantém as opções (confirmado pelo orquestrador). Gate G2 fechado.
