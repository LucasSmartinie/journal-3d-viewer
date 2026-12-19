# 09: Turntable com velocidade, sentido, eixo e arrastar

**What to build:** o GM escolhe turntable e ajusta velocidade (0–180°/s), sentido (anti-horário/horário), eixo
(vertical, X, Z) e se o leitor pode arrastar. O leitor vê o modelo girando; a roda dá zoom; arrastar (se permitido)
pausa o giro, que volta do ângulo atual ao soltar; "Resetar vista" zera o giro. Ver "Turntable" na
[spec do F2](../spec.md).

**Blocked by:** 08 (Modos com opções declaradas e seletor de modo na edição)

**Status:** ready-for-agent

- [ ] O turntable declara `label` e as quatro opções (padrões: 30, `ccw`, `y`, `allowDrag` ligado).
- [ ] Giro no eixo e sentido escolhidos, com velocidade 0 parando o giro; testes com o `pivot` real.
- [ ] Sempre com controles de órbita (zoom pela roda), pan desligado, rotação pelo mouse só com `allowDrag`.
- [ ] Pausa enquanto arrasta (`start`/`end` dos controles) e retoma do ângulo atual; teste.
- [ ] O ticket não altera nada em `src/core` (gate G2); `git diff` comprova.
- [ ] Chaves i18n em `en` e `pt-BR`; `npm run check` verde.
