# Spec F3 — Polimento e v1.0

Status: ready-for-agent

Origem: [mapa do F3](map.md) (tickets 01–06, resolvidos em 2026-12-20; as conversas foram delegadas ao agente pelo
orquestrador e são revisadas por ele no fim). Vocabulário em `GLOSSARY.md`.

## Problem Statement

Depois do F2, uma **3D model page** já mostra GLB/glTF/OBJ em órbita ou turntable, em janelas e para os jogadores,
mas o GM não escolhe o fundo nem a iluminação: os campos `background` e `lighting` existem desde o F1, porém a edição
não os mostra e só há um preset. Quem tem PC fraco não consegue reduzir o custo do visualizador, e quem tem GPU forte
não consegue passar de 7 modelos ligados. Algumas strings em português soam estranhas ("Resetar vista",
"Turntable"). E o módulo ainda não é instalável por URL: não há versão 1.0, CHANGELOG útil, texto para a página do
pacote nem workflow que gere o zip da release.

## Solution

- A edição da **3D model page** ganha "Fundo transparente" + "Cor de fundo" e um seletor de "Iluminação" com três
  presets (`studio`, `soft`, `dramatic`). Salvar muda na hora todo **viewer** aberto daquela página (diário, janela
  destacada, **model window** aberta pela página), sem recarregar o modelo e sem mexer na **local camera** de
  ninguém.
- Duas configurações de cliente: máximo de modelos 3D ligados (1–16, padrão 7) e qualidade gráfica
  (qualidade/desempenho).
- Strings revisadas nos dois idiomas, com um teste que guarda chaves, placeholders e textos vazios.
- README da v1.0 (português, sem GIFs), CHANGELOG `[1.0.0]`, `docs/PACKAGE.md` (inglês) para o foundryvtt.com.
- Um workflow do GitHub que, ao receber a tag `vX.Y.Z`, verifica, monta `module.zip` e `module.json` e cria a release.
  A versão 1.0.0 fica commitada, sem tag nem push.

## User Stories

1. Como GM, quero marcar "Fundo transparente" numa **3D model page**, para o modelo ficar direto sobre a página do diário.
2. Como GM, quero desmarcar "Fundo transparente" e escolher uma cor, para destacar o modelo num quadro sólido.
3. Como GM, quero que desmarcar sem escolher cor use um cinza escuro neutro, para nunca cair num fundo inesperado.
4. Como GM, quero que uma cor digitada errada não quebre a página, para não perder a cor que já tinha.
5. Como GM, quero escolher a iluminação entre presets com nomes traduzidos, para ajustar o clima do modelo.
6. Como GM, quero um preset "Estúdio" igual ao de hoje como padrão, para páginas antigas não mudarem.
7. Como GM, quero um preset "Suave" sem reflexos, para modelos low-poly ou de cor chapada ficarem legíveis.
8. Como GM, quero um preset "Dramática" com luz lateral forte e contraluz, para cenas de suspense.
9. Como GM, quero ver o diário aberto mudar de fundo e luz assim que salvo a edição, sem recarregar o modelo.
10. Como jogador olhando a página, quero que a minha **local camera** não pule quando o GM muda o fundo ou a luz.
11. Como usuário com a **model window** aberta pela página, quero que ela siga o fundo e a luz novos.
12. Como usuário com o diário numa janela destacada, quero que ela também siga o fundo e a luz novos.
13. Como jogador que recebeu "Mostrar aos jogadores", quero que a minha janela mude quando o GM mostrar de novo.
14. Como GM com um preset de outro módulo que foi desativado, quero que a página caia em "Estúdio", sem erro.
15. Como autor de outro módulo, quero registrar um preset de iluminação com nome traduzível, para ele aparecer no seletor.
16. Como usuário com GPU forte, quero aumentar o máximo de modelos 3D ligados, para abrir diários grandes sem "Carregar aqui".
17. Como usuário com PC fraco, quero diminuir esse máximo, para o navegador não travar.
18. Como usuário com PC fraco, quero o modo "Desempenho" (sem antialiasing, resolução 1×), para o giro ficar fluido.
19. Como usuário, quero que o Foundry peça para recarregar depois de mudar essas configurações, para saber quando valem.
20. Como usuário, quero que as configurações sejam só deste navegador, para meu notebook e meu PC terem valores próprios.
21. Como usuário em português, quero textos naturais ("Redefinir vista", "Giratório (turntable)").
22. Como usuário em inglês, quero todas as mensagens novas também em inglês.
23. Como mantenedor, quero um teste que falhe se um idioma perder uma chave, um placeholder ou deixar um texto vazio.
24. Como GM que vai instalar o módulo, quero no README a URL do manifest e o passo a passo, em português.
25. Como GM, quero no README como funcionam fundo, iluminação e configurações, sem precisar de GIFs.
26. Como GM, quero no README quais sistemas e módulos foram testados e as limitações conhecidas.
27. Como GM no foundryvtt.com, quero uma descrição em inglês do módulo com recursos e instalação.
28. Como usuário que atualiza, quero um CHANGELOG em inglês com o que a 1.0.0 traz.
29. Como orquestrador, quero empurrar a tag `v1.0.0` e ter a release com `module.zip` e `module.json` criada sozinha.
30. Como orquestrador, quero que a release falhe se a tag não bater com a versão dos manifestos ou se o CHANGELOG não tiver a seção.
31. Como GM que instalou por URL uma versão antiga, quero que o `module.json` dela baixe o zip da própria versão.
32. Como orquestrador, quero que o zip tenha só `module.json`, `dist`, `styles`, `templates`, `lang`, README, LICENSE e CHANGELOG.
33. Como orquestrador, quero a versão 1.0.0 commitada na branch e os comandos de tag e push prontos, para publicar depois do G3.

## Implementation Decisions

### Fundo e iluminação

- Regras puras no core de página: normalizar uma cor de fundo para `#rrggbb` minúsculo (aceita `#rgb`, `#rrggbb`,
  maiúsculas e espaços; qualquer outra coisa é inválida) e resolver o fundo enviado pela edição a partir de
  `{ transparent, color, previous }`: transparente → `""`; cor válida → normalizada; inválida → `previous` normalizado
  se for cor, senão o cinza padrão `#202020` (`DEFAULT_SOLID_BACKGROUND`).
- Contrato `LightingPreset` ganha `label` opcional (chave de tradução), como `DisplayMode`. `docs/ARCHITECTURE.md`
  atualizado. Presets embutidos `studio` (atual, ganha label), `soft` (hemisphere + direcional fraca, sem
  `scene.environment`) e `dramatic` (direcional forte lateral + contraluz + hemisphere fraca), cada um num arquivo
  próprio de plug-in, registrados no catálogo. Cada `dispose()` remove tudo o que o `apply()` criou.
- `ModelViewer`: renderer sempre com `alpha: true`; `setBackground(color)` (vazio = `setClearColor(0x000000, 0)`,
  cor = `setClearColor(cor, 1)`); `setLighting(preset)` descarta o handle atual e aplica o novo (`null` = sem
  luzes). A construção usa esses mesmos métodos. Nenhum dos dois mexe em câmera, pivot ou modelo.
- `ViewerHost`: guarda fundo e id do preset aplicados; em todo `render()` com viewer existente, aplica o que mudou
  (fallback de preset para `studio`). Na criação, o mesmo caminho.
- Ficha de edição: caixa "Fundo transparente" (nome de formulário fora de `system`, removido no submit) + `<color-picker
name="system.background">`; o submit usa a regra pura para gravar `system.background`. Seletor "Iluminação" com
  `catalogs.lighting.list()` (label traduzido ou id; atual desconhecido → `studio`). Nada pergunta qual preset é.

### Configurações

- `game.settings.register` no `init`, escopo `client`, `config: true`, `requiresReload: true`:
  `maxActiveViewers` (`NumberField` 1–16, passo 1, padrão 7) e `renderQuality` (`String` com `choices`
  `quality`/`performance`, padrão `quality`).
- Regras puras no core: limitar o número de viewers a 1–16 (inválido → 7) e traduzir a qualidade em
  `{ antialias, maxPixelRatio }` (`quality` → `true, 2`; `performance` → `false, 1`; desconhecido → `quality`).
- `ModelViewer` aceita `antialias` (padrão true) e `maxPixelRatio` (padrão 2), usados na criação do renderer e ao
  mudar de janela. O pool do cliente passa a ser criado preguiçosamente na primeira chamada, lendo a configuração.

### Strings

- pt-BR "Resetar vista" → "Redefinir vista"; nome do modo turntable em pt-BR → "Giratório (turntable)".
- Chaves novas em `JOURNAL3D.Page.Background.*`, `JOURNAL3D.Page.Lighting.*`, `JOURNAL3D.Lighting.<Preset>.Label`,
  `JOURNAL3D.Settings.*`, nos dois idiomas.

### Documentação e release

- README (pt-BR), CHANGELOG (inglês, `[1.0.0]`), `docs/PACKAGE.md` (inglês), `docs/ROADMAP.md` (F3 marcado).
- Script de release em Node (sem dependências novas) com funções puras exportadas: lista de arquivos da release,
  checagem tag × versões, seção do CHANGELOG de uma versão, manifesto publicado (`download` por tag); e uma função
  principal que monta `release/stage/`, `release/module.json` e `release/notes.md`. `release/` no `.gitignore`.
- Workflow `release.yml`: tag `v*.*.*`, `npm ci`, `npm run check`, script, `zip`, `gh release create` com
  `GH_TOKEN` e `permissions: contents: write`.
- `module.json`/`package.json` 1.0.0; `module.json` com `readme`, `changelog`, `bugs`, `license`.

## Testing Decisions

- Bons testes olham só o comportamento visível: o que o viewer pede ao renderer e à cena, o que a regra pura devolve,
  o que o script escreve. Nada de testar campos privados.
- Seams: `ModelViewer` com renderer falso (prior art: `viewer-background.test.js`, `viewer-lighting.test.js`), presets
  com PMREM falso (`lighting.test.js`), regras puras (`page-rules.test.js`, `mode-options.test.js`), catálogo
  (`registry.test.js`), JSON de idioma e manifesto (`i18n.test.js`, `manifest.test.js`), script de release importado
  direto e rodado contra um diretório temporário.
- Partes do Foundry (ficha, `ViewerHost`, settings, workflow no GitHub) são verificadas à mão (DECISIONS #12).

## Out of Scope

Configurações de mundo com padrões para páginas novas, presets HDRI, prévia 3D na edição, GIFs (DECISIONS #17),
F4–F6, testes E2E. Tag, push e release ficam com o orquestrador.

## Further Notes

O gate G3 (PF2e, 3D Canvas, Dice So Nice, instalação por URL num Foundry limpo, pacote listado) é manual.
