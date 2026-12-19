# 12: Iluminação de estúdio e fundo do tema

**What to build:** o modelo aparece com o preset de luz `studio`: um ambiente neutro gerado no código com o
`RoomEnvironment` do three.js (empacotado, sem arquivos nem CDN) mais uma luz principal suave, para que metais e
materiais brilhantes de GLB PBR apareçam como o artista fez. O fundo é transparente sobre o fundo do contêiner, que
segue a variável de tema do Foundry nos temas claro e escuro. Sem interface para mudar (isso é F3). Ver "Fundo e
iluminação" na [spec do F1](../spec.md).

**Blocked by:** 10 (Página de modelo 3D mostrando um GLB)

**Status:** done

- [x] Com `lighting` = `studio` (padrão), o **viewer** usa o ambiente neutro e a luz principal suave; o ambiente é
      liberado no `dispose()`.
- [x] A luz é escolhida por preset (o core não ramifica por id de preset de forma que impeça novos presets depois).
- [x] Com `background` vazio (padrão), o canvas é transparente e o fundo do contêiner usa variável de tema.
- [x] Teste unitário com o renderizador falso: o preset padrão cria o ambiente e o `dispose()` o libera.
- [x] `npm run check` verde.
- [x] Checagem manual: um GLB metálico aparece com reflexos (não escuro); fundo correto nos temas claro e escuro.

## Comments

- 2026-12-18: implementado no branch `feat/f1-studio-lighting` (testes `304c84d`, implementação `85c6a9e`). Presets de
  luz viraram plug-ins (`src/lighting`, catálogo `lighting`, regras de arquitetura ampliadas). Reviewer: APPROVE.
  Depois do review, o fundo do contêiner passou a usar `--color-text-primary` com transparência, porque
  `--color-cool-5` é uma cor fixa e não muda com o tema. Os testes de fundo só registram o comportamento, que já existia.
  Falta a checagem manual.
- 2026-12-19: checagem manual feita na verificação do G1 (ticket 16). Status `done`.
