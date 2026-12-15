# Spec: Excluir a conta

## Motivação

Em Ajustes, o link "Excluir minha conta" não faz nada: a API não tem rota para
apagar uma conta e o banco nem permite apagar um usuário que tenha aceites de
termos ou livros (as relações são `RESTRICT`). Quem quer sair do BookMatch não
tem como apagar os próprios dados.

**Resultado esperado:** a pessoa logada, com conta criada por e-mail e senha
ou pelo Google, exclui a própria conta em Ajustes, e todos os dados ligados a
ela (livros, fotos, gêneros, "Sobre mim", aceites e códigos) são apagados de
forma permanente.

## Fora de escopo

| Item | Motivo |
|---|---|
| Período de arrependimento ou reativação | A exclusão é imediata e definitiva (RN-02) |
| Pedir a senha ou um código antes de excluir | Contas do Google não têm senha. A confirmação é feita no pop-up (RN-09) |
| Revogar o acesso no Google | O BookMatch não guarda tokens do Google (ADR-007): não há o que revogar |
| E-mail avisando da exclusão | Não é necessário agora |
| Mensagens, matches e avaliações | Ainda não existem no backend. Quando existirem, suas specs definem o que acontece com eles na exclusão |
| Distância do Descobrir e lugares de entrega | Saem da tela de Ajustes (RN-11) e terão spec própria quando voltarem |

## Regras de negócio

**Exclusão**
- **RN-01**: Só a própria pessoa exclui a sua conta, pela sessão. A rota não
  recebe id de usuário.
- **RN-02**: A exclusão é física e imediata: a linha de `users` é apagada e
  não há como desfazer.
- **RN-03**: Vale para os dois tipos de conta: criada por e-mail e senha,
  pelo Google ou com os dois vínculos.
- **RN-04**: Junto com o usuário, o banco apaga em cascata, na mesma
  operação: aceites de termos, códigos de verificação, gêneros escolhidos
  (`user_genres`) e todos os livros do usuário, inclusive os removidos
  logicamente, com suas formas de compartilhamento e fotos. Também apaga os
  pedidos de empréstimo feitos pela pessoa e os recebidos nos livros dela,
  com as conversas, os participantes e as mensagens de cada um, e as
  curtidas de troca feitas pela pessoa ou recebidas nos livros dela, com os
  matches e as conversas da troca: a outra pessoa perde a conversa. "Sobre
  mim", foto
  de perfil e demais colunas saem com a própria linha de `users`. O catálogo
  de gêneros e as cidades não são apagados.
- **RN-05**: Depois de apagar no banco, a API apaga do Garage a pasta do
  usuário (`users/<userId>/`) e a pasta de cada livro dele
  (`books/<bookId>/`). Uma falha nessa limpeza não muda a resposta: os
  arquivos que ficaram são registrados no log (`account_files_cleanup_failed`).
- **RN-06**: A resposta apaga o cookie de sessão e o cookie do cadastro pelo
  Google, como o "Sair da conta".
- **RN-07**: Se a conta da sessão não existir mais, a resposta é `401`
  `UNAUTHENTICATED` e o cookie de sessão é apagado. Sessões abertas em outros
  aparelhos deixam de valer na próxima consulta da sessão (login RN-14).
- **RN-08**: A rota exige sessão válida, `X-BookMatch-Client: web` e `Origin`
  permitido (`403` `CSRF_CHECK_FAILED`). O log `account_deleted` contém só o
  `userId`.

**Tela de Ajustes**
- **RN-09**: "Excluir minha conta" abre um pop-up de confirmação com o título
  "Excluir sua conta?", o aviso de que livros, fotos, gêneros e "Sobre mim"
  serão apagados e de que não dá para desfazer, e os botões "Cancelar" e
  "Excluir conta". Enquanto a exclusão está em andamento, o botão mostra
  "Excluindo…" e o pop-up não fecha.
- **RN-10**: Com sucesso, o frontend descarta a sessão e os dados em cache e
  a pessoa vai para a tela de login. Se falhar, o pop-up continua aberto com a
  mensagem de erro, e a pessoa pode tentar de novo ou cancelar.
- **RN-11**: O grupo "Trocas e entregas" ("Distância do Descobrir" e "Onde
  posso entregar") sai da tela de Ajustes, com os dados de exemplo dessas
  duas linhas.

## Fluxos

### Fluxo principal: excluir a conta

1. A pessoa logada abre Ajustes e toca em "Excluir minha conta".
2. O pop-up de confirmação abre (RN-09).
3. A pessoa toca em "Excluir conta"; o frontend envia `DELETE /api/me` (RN-08).
4. A API apaga o usuário e, em cascata, os dados ligados a ele (RN-01 a RN-04).
5. A API apaga os arquivos do usuário e dos livros no Garage (RN-05).
6. A API responde `204` e apaga os cookies (RN-06).
7. O frontend descarta a sessão e mostra a tela de login (RN-10).

### Fluxo A: conta já excluída

4a. A conta da sessão não existe mais: a API responde `401` e apaga o cookie
(RN-07). O frontend trata como sessão encerrada.

### Fluxo B: falha na exclusão

4b. A API não consegue apagar no banco: nada é apagado, a resposta é `500` e
o pop-up mostra o erro (RN-10).

### Fluxo C: falha ao apagar os arquivos

5a. O Garage falha: a conta continua excluída, a resposta continua `204` e a
falha vai para o log (RN-05).

## Contrato HTTP

### `DELETE /api/me`

Exige o cookie de sessão, `X-BookMatch-Client: web` e `Origin` permitido. Não
tem corpo.

Resposta `204`, sem corpo, com `Cache-Control: no-store` e dois `Set-Cookie`
com `Max-Age=0`: `bookmatch_session` e `bookmatch_google_signup`.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sessão ausente, inválida ou conta inexistente (RN-07) |
| 403 | `CSRF_CHECK_FAILED` | Header ausente ou `Origin` fora da lista (RN-08) |

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: rota `DELETE /api/me`.
- `docs/modelos-tabelas.md`: exclusão em cascata de `terms_acceptances` e
  `books`.
- `backend/docs/adr`: ADR-015, exclusão da conta pelo `auth`.
- Swagger: rota documentada no controller.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Conta por e-mail com livros, gêneros, "Sobre mim" e foto | Envia `DELETE /api/me` | `204`, cookies apagados; usuário, livros, fotos, formas, gêneros, aceites e códigos somem do banco | RN-02, RN-04, RN-06 |
| CA-02 | Conta criada pelo Google | Envia `DELETE /api/me` | `204` e a conta some; o mesmo Google pode criar uma conta nova depois | RN-03 |
| CA-03 | Outro usuário com livros e gêneros | A primeira conta é excluída | Os dados do outro usuário, o catálogo de gêneros e as cidades continuam | RN-01, RN-04 |
| CA-04 | Conta com foto de perfil e livros com fotos | É excluída | As pastas `users/<id>/` e `books/<bookId>/` somem do Garage | RN-05 |
| CA-05 | Garage fora do ar | A conta é excluída | `204`; log `account_files_cleanup_failed` com as pastas | RN-05 |
| CA-06 | Sessão de uma conta já excluída | Envia `DELETE /api/me` | `401` `UNAUTHENTICATED` e cookie apagado | RN-07 |
| CA-07 | Sem sessão ou sem o header CSRF | Envia `DELETE /api/me` | `401` ou `403` `CSRF_CHECK_FAILED`, nada é apagado | RN-08 |
| CA-08 | Pessoa em Ajustes | Toca em "Excluir minha conta" e em "Cancelar" | O pop-up fecha e nada é enviado | RN-09 |
| CA-09 | Pop-up aberto | Confirma e a API responde `204` | A pessoa vai para o login, sem dados da conta em cache | RN-10 |
| CA-10 | Pop-up aberto | A API falha | O pop-up continua aberto com a mensagem de erro | RN-10 |
| CA-11 | Pessoa em Ajustes | Abre a tela | Não há "Trocas e entregas", "Distância do Descobrir" nem "Onde posso entregar" | RN-11 |
| CA-12 | Conta com um pedido feito e um pedido recebido, os dois aprovados e com mensagens | É excluída | Os dois pedidos, as conversas, os participantes e as mensagens somem; a outra conta e os livros dela continuam | RN-04 |
| CA-13 | Conta com um match de troca com conversa, uma curtida feita e uma recebida, pendentes | É excluída | As curtidas da conta e as dos livros dela, o match e a conversa da troca somem; as curtidas entre as outras contas continuam | RN-04 |

## Modelo de dados

As tabelas já existem. Esta spec muda só a ação de exclusão de duas chaves
estrangeiras, de `RESTRICT` para `CASCADE`:

- `terms_acceptances.user_id` → `users.id`;
- `books.owner_id` → `users.id`.

As demais relações com `users` já eram `CASCADE` (`verification_codes`,
`user_genres`), assim como as de `books` (`book_share_types`, `book_photos`).
Com isso, apagar a linha de `users` apaga tudo da RN-04 numa única instrução.
`user_genres.genre_id` continua `RESTRICT`: o catálogo de gêneros não é
afetado.

A migration é criada com
`npx prisma migrate dev --name cascade_user_deletion`.
