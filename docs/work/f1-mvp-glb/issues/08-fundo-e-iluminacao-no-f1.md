# Fundo e iluminação no F1

Type: grilling
Blocked by: —
Status: resolved

## Question

O esquema da **3D model page** já tem `background` (padrão vazio = tema) e `lighting` (padrão `studio`). No F1, o
GM escolhe algo na ficha de edição (cor de fundo, preset de luz) ou os dois ficam fixos nos padrões e a interface
vem depois? Se ficarem fixos, como é o fundo padrão nos temas claro e escuro do Foundry, e o que o preset `studio`
significa concretamente?

## Answer

Decidido com o orquestrador em 2026-12-18.

1. **Sem interface no F1**: fundo e iluminação ficam fixos nos padrões. Os campos `background` (padrão vazio) e
   `lighting` (padrão `studio`) existem no esquema com valores padrão, então uma interface futura não exige migração.
2. **Fundo padrão**: o canvas é transparente sobre o fundo do contêiner, que vem de uma variável de tema do Foundry e
   acompanha os temas claro e escuro (regra de ouro 7).
3. **Preset `studio`**: um ambiente de estúdio neutro gerado no código, com o `RoomEnvironment` do three.js
   (`three/addons/environments/RoomEnvironment.js`, empacotado; sem imagem nem servidor externo), mais uma luz
   principal suave. Sem ambiente, materiais metálicos de GLB PBR ficam escuros.
4. **Interface de fundo e luz**: fora deste mapa. Registrada no F3 do `docs/ROADMAP.md`.

## Comments

- 2026-12-19: o orquestrador pediu fundo transparente depois do G1. O item 2 foi substituído: `background` vazio agora
  é transparente, sem o tom do tema (DECISIONS #14).
