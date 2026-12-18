# De onde pode vir o arquivo

Type: grilling
Blocked by: —
Status: resolved

## Question

De onde o arquivo do modelo de uma **3D model page** pode vir no F1: só da pasta Data via FilePicker, ou também
de URL externa (com os problemas de CORS)? Quais extensões aceitar (`.glb`, `.gltf`) e como tratar um `.gltf`
que referencia arquivos `.bin`/texturas ao lado?

## Answer

Decidido com o orquestrador em 2026-12-18. Fatos conferidos no código-fonte do Foundry 14.371
(`resources/app/dist/server/express.mjs`):

- o servidor entrega qualquer arquivo da pasta Data com `express.static` (só bloqueia arquivos de banco de dados)
  e envia `Access-Control-Allow-Origin: *`;
- o `.bin` só é barrado no upload (ver "Como o V14 registra e mostra um tipo de página de diário").

1. **Origem**: aceitar qualquer caminho que o campo receber: pasta Data, S3, Forge ou URL colada à mão. Nada é
   bloqueado, porque em S3 e na Forge os arquivos _são_ URLs completas. Se um servidor externo recusar o acesso,
   a página mostra o erro do item 3.
2. **Extensões no F1**: só `.glb` e `.gltf`. Como o FilePicker do tipo `graphics` não restringe a lista, a
   validação fica no modelo de dados da **3D model page**: outra extensão é recusada com uma mensagem traduzida e o
   campo volta ao valor anterior. `.obj` entra no F2.
3. **Erros de carregamento**: três mensagens traduzidas, mostradas dentro do visualizador: "arquivo não encontrado",
   "o servidor do arquivo bloqueou o acesso (CORS)" e "arquivo inválido ou corrompido". O detalhe técnico vai para o
   console.
4. **`.gltf` em vários arquivos**: é permitido. A ficha de edição mostra a dica fixa: "Prefira .glb (arquivo único).
   Um .gltf precisa dos arquivos .bin e das texturas na mesma pasta, e o upload do Foundry não aceita .bin."
5. **Página sem arquivo**: no lugar do visualizador aparece "Nenhum modelo escolhido". Quem pode editar vê também
   "Edite a página para escolher um arquivo .glb". Sem arquivo, nenhum contexto WebGL é aberto.
