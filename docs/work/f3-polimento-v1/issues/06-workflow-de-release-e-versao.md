# Workflow de release e versão 1.0.0

Type: grilling
Blocked by: 01
Status: resolved

## Question

Como o GitHub gera o zip e a release (gatilho, verificações, conteúdo do zip, `module.json` publicado)? Como testar
isso sem rodar no GitHub? Que versão e campos do manifesto vão na v1.0, e o que fica pronto sem push nem tag?

## Answer

Resolvido em 2026-12-20 com a recomendação do agente (conversa delegada pelo orquestrador; revisar no fim do F3).

1. **Gatilho**: push de tag `v*.*.*`. O workflow roda `npm ci` e `npm run check` (o mesmo do CI), depois um script
   Node do repositório que: confere que a tag é igual à versão de `module.json` e `package.json` e que o CHANGELOG tem
   a seção daquela versão; monta uma pasta de staging com exatamente `module.json`, `dist/`, `styles/`,
   `templates/`, `lang/`, `README.md`, `LICENSE`, `CHANGELOG.md`; reescreve o `download` do `module.json` publicado
   para o zip daquela tag (o `manifest` continua em `latest`); e escreve as notas da release a partir da seção do
   CHANGELOG. O workflow compacta a pasta em `module.zip` e cria a release com `gh release create` anexando
   `module.json` e `module.zip` (permissão `contents: write`, sem actions de terceiros para publicar).
2. **Testes**: as partes de decisão do script são funções puras testadas no Vitest (versão x tag, seção do
   CHANGELOG, manifesto publicado, lista de arquivos); um teste também garante que o workflow chama o script.
3. **Versão** 1.0.0 em `module.json` e `package.json`; `compatibility` continua `minimum: "14"`, `verified: "14"`;
   o manifesto ganha `readme`, `changelog`, `bugs` e `license`. O commit `chore(release): v1.0.0` fica pronto na
   branch; tag e push ficam com o orquestrador depois do gate G3 manual.
