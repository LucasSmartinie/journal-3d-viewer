# APIs do V14 para cor, configurações e manifesto

Type: research
Blocked by:
Status: resolved

## Question

Que elemento/campo do V14 o GM usa para escolher uma cor sem quebrar `background: ""` = transparente (DECISIONS
#14)? Como registrar configurações de cliente com faixa numérica, escolha e recarga? Que campos o manifesto aceita
para a página do pacote (readme, changelog, bugs, licença) e como o `download` deve apontar para o zip de cada versão?

## Answer

Resolvido em 2026-12-20. Achados em [research/01-apis-v14-para-o-f3.md](../research/01-apis-v14-para-o-f3.md):
`<color-picker>` aceita vazio, mas `ColorField` não (e devolve `Color`), então `background` continua `StringField`
com validação pura; `game.settings.register` com `NumberField` (slider) ou `choices` e `requiresReload`; manifesto
aceita `license`, `readme`, `bugs`, `changelog`; `manifest` fica em `latest` e o `download` de cada release aponta
para o zip da própria tag.
