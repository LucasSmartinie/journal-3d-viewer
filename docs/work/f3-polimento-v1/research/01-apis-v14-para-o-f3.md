# Pesquisa 01 — APIs do V14 para o F3

Fonte: Foundry VTT 14.371 instalado (`resources/app`), lido em 2026-12-20. Só estudo, nada copiado.

## Cor (`background`)

- `foundry.applications.elements.HTMLColorPickerElement` (`<color-picker>`, `client/applications/elements/color-picker.mjs`):
  dois inputs ligados (texto + `type="color"`). Aceita valor vazio: o texto fica vazio e o seletor mostra o
  `placeholder` ou `#000000`. O valor enviado no formulário é o texto (pode ser `""`).
- `foundry.data.fields.ColorField` (`common/data/fields.mjs`): `nullable: true`, `initial: null`, `blank: false` por
  padrão; `initialize()` devolve um objeto `Color` (não string) e `_cast` normaliza para CSS. Trocar o campo
  `background` (hoje `StringField`, vazio = transparente, DECISIONS #14) por `ColorField` mudaria o tipo lido pelo
  `ViewerHost` e pelo payload de "mostrar aos jogadores", e `""` deixaria de ser válido. **Conclusão**: manter o
  `StringField` e validar/normalizar a cor numa regra pura do core; desenhar o `<color-picker>` direto no template.

## Configurações (`game.settings.register`)

- `client/helpers/client-settings.mjs`: `register(namespace, key, { name, hint, scope, config, type, choices,
default, requiresReload, onChange })`. `scope: "client"` guarda no navegador (ideal para desempenho/resolução).
  `type` pode ser um `DataField` (ex.: `new foundry.data.fields.NumberField({ min, max, step, nullable: false })`,
  que vira um slider) ou `String` com `choices` (vira select). `requiresReload: true` faz o Foundry pedir para
  recarregar depois de salvar.
- Registro no hook `init`; `game.settings.get` funciona para settings `client` logo depois do registro.

## Manifesto

- `common/packages/base-package.mjs`: campos opcionais `license`, `readme`, `bugs`, `changelog` (strings, URLs) além
  de `url`, `manifest`, `download`. A página do pacote no foundryvtt.com usa o manifesto enviado.
- Prática comum de módulos no GitHub: `manifest` aponta para `releases/latest/download/module.json` (sempre a
  última) e o `module.json` anexado a cada release tem `download` apontando para o zip **daquela** tag
  (`releases/download/vX.Y.Z/module.zip`), para que uma versão antiga instalada por URL baixe o zip certo.
