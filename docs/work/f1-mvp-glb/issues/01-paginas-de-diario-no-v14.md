# Como o V14 registra e mostra um tipo de página de diário

Type: research
Blocked by: —
Status: resolved

## Question

No Foundry VTT V14 (14.371), como um módulo registra um subtipo próprio de `JournalEntryPage` e como ele é exibido?
Precisamos dos fatos, com fonte oficial (docs da API V14, código-fonte do Foundry, guias oficiais):

1. Declarar o subtipo em `module.json` (`documentTypes`) e o que mais é obrigatório (nome traduzido, ícone).
2. Registrar o `TypeDataModel` e a ficha (`DocumentSheetConfig.registerSheet`): classe base certa no V14
   (ApplicationV2 / `JournalEntryPageSheet` ou equivalente) e assinatura.
3. Modos de leitura e edição da ficha da página: como alternar, o que é renderizado em cada um.
4. Como a página aparece dentro do `JournalEntrySheet` em modo "uma página" e "todas as páginas"
   (o diário renderiza cada página como app própria ou como HTML embutido?).
5. Ciclo de vida: quais métodos/hooks rodam quando a página é exibida, re-renderizada, trocada ou o diário é fechado,
   e onde garantir `dispose()` do visualizador.
6. Como abrir o FilePicker do V14 a partir de um campo da ficha e restringir extensões.
7. Permissões: como checar se o usuário é dono/GM da página no V14.

## Answer

Achados completos, com fonte (arquivo e linha do Foundry 14.371 e docs oficiais), em
[research/01-paginas-de-diario-no-v14.md](../research/01-paginas-de-diario-no-v14.md).

- **Registro**: o `module.json` declara `documentTypes.JournalEntryPage.model` com
  `filePathFields: { src: ["GRAPHICS"] }`, e o tipo vira `journal-3d-viewer.model`. O rótulo vem da chave
  `TYPES.JournalEntryPage.journal-3d-viewer.model`. O ícone é opcional.
- **Ficha**: estender `foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet`, com `EDIT_PARTS` e
  `VIEW_PARTS`, como fazem as páginas de imagem, vídeo e PDF. Registrar com
  `foundry.applications.apps.DocumentSheetConfig.registerSheet`.
  - O id do registro usa o nome da classe, então o build não pode minificá-lo.
  - O artigo oficial sobre sub-tipos está desatualizado: ainda usa appv1.
- **Leitura e edição são instâncias diferentes.** O diário cria uma instância só de leitura, sem moldura de janela.
  A edição abre `page.sheet` numa janela própria, que sobrevive ao fechamento do diário.
- **"Mostrar todas as páginas"** renderiza todas as páginas visíveis ao mesmo tempo, ou seja, um contexto WebGL por
  **3D model page**. O precedente é a página de PDF, que só carrega o conteúdo sob demanda.
- **Ciclo de vida**:
  - Qualquer atualização de qualquer página re-renderiza todas as páginas visíveis e joga fora o canvas.
  - É preciso manter o visualizador na instância, reanexar o canvas e só recarregar quando `src` mudar.
  - No `_onRender` da leitura dentro do diário, o elemento ainda mede 0x0.
  - Chamar `dispose()` em `_onClose` e em `_onCloseView`. Quando a página some por mudança de permissão ou por
    filtro de busca, nenhum callback é chamado.
- **FilePicker**: `FilePathField({ categories: ["GRAPHICS"] })` já gera `<file-picker type="graphics">`, mas não dá
  para restringir extensões no picker. A validação tem de ficar no modelo de dados. Também não é possível enviar
  `.bin` pelo Foundry, então um `.gltf` separado em vários arquivos não sobe pelo upload.
- **Permissões**: GM e Assistente contam sempre como donos. `sheet.isEditable` exige nível de dono. `gmOnlyFields`
  torna um campo editável só pelo GM também no servidor.
- **Para testar no Foundry durante a implementação**: se `fields.system.fields.src` funciona no template de edição e
  em que ordem as re-renderizações acontecem.
