# README, CHANGELOG e página do pacote

Type: grilling
Blocked by: 02, 03
Status: resolved

## Question

O que o README da v1.0 explica (sem GIFs, DECISIONS #17) e em que idioma (DECISIONS #8)? Como fica o CHANGELOG? Que
texto o orquestrador cola na página do pacote em foundryvtt.com, cujo público é majoritariamente em inglês?

## Answer

Resolvido em 2026-12-20 com a recomendação do agente (conversa delegada pelo orquestrador; revisar no fim do F3).

1. **README** em português (DECISIONS #8), sem GIFs (#17): status v1.0; instalação pela URL do manifest; uso
   (tipo de página, arquivos, modos, botões, fundo e iluminação); configurações; OBJ/MTL e arquivos grandes;
   compatibilidade testada; limitações; desenvolvimento.
2. **CHANGELOG** em inglês, formato Keep a Changelog: uma entrada `[1.0.0]` que resume o que a v1.0 entrega (sem o
   cubo de protótipo, que saiu no F1), e `[Unreleased]` vazio acima.
3. **Página do pacote**: `docs/PACKAGE.md` com o texto em inglês pronto para colar no foundryvtt.com (resumo,
   recursos, instalação, compatibilidade, links). Não contradiz #8: o README continua em português.
