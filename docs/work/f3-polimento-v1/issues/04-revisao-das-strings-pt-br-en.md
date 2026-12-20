# Revisão das strings pt-BR/en

Type: grilling
Blocked by: 02, 03
Status: resolved

## Question

As strings de `lang/en.json` e `lang/pt-BR.json` estão corretas, consistentes com o `GLOSSARY.md` e com o
vocabulário do Foundry em cada idioma? Como evitar regressões (chave faltando, placeholder diferente, texto vazio)?

## Answer

Resolvido em 2026-12-20 com a recomendação do agente (conversa delegada pelo orquestrador; revisar no fim do F3).

1. Varredura feita: todas as chaves usadas em `src/` e `templates/` existem (as do turntable são montadas por
   prefixo) e nenhuma string visível fica fora do `game.i18n`.
2. Ajustes de texto:
   - pt-BR "Resetar vista" → **"Redefinir vista"** (termo do Foundry em português).
   - pt-BR nome do modo "Turntable" → **"Giratório (turntable)"**, para quem não conhece o termo; en continua
     "Turntable".
   - Novas chaves de F3 (fundo, iluminação, presets, configurações) nos dois idiomas.
3. Guarda nova (teste): os dois idiomas têm as mesmas chaves (já existe), nenhuma string vazia e os mesmos
   placeholders `{...}` em cada chave.
