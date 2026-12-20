# 08: Presets de iluminação com nome e seletor na edição, ao vivo

**What to build:** na edição, um seletor "Iluminação" com os presets do catálogo (Estúdio, Suave, Dramática e os de
outros módulos). Salvar troca a luz de todo **viewer** aberto da página na hora, sem recarregar o modelo nem mover a
**local camera**. Ver "Fundo e iluminação" na [spec do F3](../spec.md).

**Blocked by:** 07 (mesma ficha e mesmo `ViewerHost`)

**Status:** ready-for-agent

- [ ] Contrato `LightingPreset` com `label` opcional; `studio` ganha label; presets `soft` e `dramatic` em arquivos
      próprios, registrados no catálogo; cada `dispose()` remove tudo o que o `apply()` criou; testes.
- [ ] `ModelViewer.setLighting(preset)` descarta o preset atual e aplica o novo (`null` = sem luzes); testes.
- [ ] `ViewerHost` aplica um preset novo (id desconhecido → `studio`) a um viewer existente, só quando muda.
- [ ] Seletor na edição gerado do catálogo (label traduzido ou id), sem ramificar por id de preset.
- [ ] Chaves i18n em `en` e `pt-BR`; `docs/ARCHITECTURE.md` atualizado; `npm run check` verde.
