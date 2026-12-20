# Mapa: F3 — Polimento e v1.0

Label: wayfinder:map

## Destination

Uma spec `docs/work/f3-polimento-v1/spec.md` completa e sem decisões em aberto, pronta para o `/to-tickets`. Escopo:
o F3 do `docs/ROADMAP.md` (fundo e iluminação na edição, atualizando viewers e janelas de modelo já abertos;
configurações do módulo; revisão das strings pt-BR/en; README sem GIFs, DECISIONS #17; CHANGELOG; workflow de
release no GitHub que gera o zip), deixando a v1.0 pronta para o gate G3 manual.

## Notes

- Domínio: módulo Foundry VTT V14, agnóstico de sistema. Vocabulário em `GLOSSARY.md` (**3D model page**,
  **initial view**, **automatic framing**, **local camera**, **viewer**, **active viewer**, **model window**).
- Neste F3 o orquestrador delegou as conversas (2026-12-20): os tickets de grilling são resolvidos com a
  recomendação do agente e apresentados ao orquestrador no fim, para revisão. O orquestrador também pediu que o
  mapa, a spec, os tickets e a implementação rodem em sequência na mesma sessão, sem push, tag ou release.
- Skills para cada sessão: `grilling` + `domain-modeling` (conversas), `research` (pesquisas), `foundry-v14-api`
  (API), `threejs-viewer` (render, luzes) e `release-checklist` (release).
- Regras de ouro do `CLAUDE.md` e `docs/DECISIONS.md` (sobretudo #5, #8, #14, #16, #17).

## Decisions so far

- [APIs do V14 para cor, configurações e manifesto](issues/01-apis-v14-para-cor-configuracoes-e-manifesto.md): `background` continua `StringField` com `<color-picker>`; settings de cliente com `requiresReload`; manifesto com `readme`/`changelog`/`bugs`/`license`, `download` por tag.
- [Fundo e iluminação na edição](issues/02-fundo-e-iluminacao-na-edicao.md): caixa "transparente" + seletor de cor; seletor de presets do catálogo (`studio`, `soft`, `dramatic`, com `label`); `setBackground`/`setLighting` no core aplicados pelo `ViewerHost` em todo render.
- [Configurações do módulo](issues/03-configuracoes-do-modulo.md): duas de cliente, com recarga: máximo de modelos ligados (1–16, padrão 7) e qualidade gráfica (`quality`/`performance`).
- [Revisão das strings pt-BR/en](issues/04-revisao-das-strings-pt-br-en.md): "Redefinir vista", "Giratório (turntable)", novas chaves nos dois idiomas, teste de placeholders e strings vazias.
- [README, CHANGELOG e página do pacote](issues/05-readme-changelog-e-pagina-do-pacote.md): README pt-BR da v1.0 sem GIFs, CHANGELOG `[1.0.0]` em inglês, `docs/PACKAGE.md` em inglês para o foundryvtt.com.
- [Workflow de release e versão 1.0.0](issues/06-workflow-de-release-e-versao.md): tag `v*.*.*` → check → script testado monta staging, manifesto e notas → zip → `gh release create`; versão 1.0.0 commitada sem tag.

## Not yet specified

_(vazio: todos os tickets resolvidos em 2026-12-20; o caminho até a spec está livre. Próximo passo: `/to-spec`.)_

## Out of scope

- Configurações de mundo com padrões de fundo/iluminação para páginas novas; presets com imagens HDRI.
- Prévia 3D dentro da janela de edição.
- GIFs no README ou na página do pacote (DECISIONS #17).
- Animações do rig (F4), embutir em texto (F5), física (F6), sincronizar câmera, FBX.
- Testes E2E automatizados (DECISIONS #12). PF2e, 3D Canvas, Dice So Nice, instalação por manifesto e envio do
  pacote são verificações manuais do orquestrador no gate G3.
