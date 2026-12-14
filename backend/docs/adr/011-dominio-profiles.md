# ADR-011: Domínio `profiles` para o perfil do usuário

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A spec `docs/specs/foto-perfil` grava a primeira informação de perfil do
BookMatch: a foto, escolhida no pop-up do cadastro pelo Google e guardada no
Garage (ADR-006). A spec de armazenamento já previa a foto "no domínio de
perfil do usuário", e a tela de perfil, ainda com dados de exemplo no
frontend, vai trazer bio, estatísticas e avaliações.

A conta, a sessão e a tabela `users` pertencem ao `auth`. A foto, porém, muda
por motivos diferentes da conta (a pessoa troca a foto sem mexer no login), é
vista por outros usuários (matches e mensagens) e precisa de tratamento de
imagem, que só o `books` fazia, dentro do próprio domínio.

## Decisão

- Criar o domínio **`src/profiles`**, com os casos de uso
  `change-profile-photo`, `get-profile-photo`, `get-profile`, `update-profile`,
  `list-genres` e `mark-profile-prompt-seen`, seguindo o `ARCHITECTURE.md`.
- **Dados:** a foto atual fica na coluna `users.profile_photo_id`. O
  `profiles` é o único que grava essa coluna. O `auth` a lê, pelo mapper do
  `User`, só para devolver o endereço da foto nos dados da sessão.
- **Sobre e convite:** `profiles` também é o único que grava `users.bio`,
  `users.profile_prompt_seen_at`, `genres` e `user_genres`. Texto e gêneros são
  substituídos na mesma transação, com trava da linha do usuário. O primeiro
  aviso de exibição grava a data condicionalmente; avisos posteriores a preservam.
  O `auth` lê a data para compor `profilePromptPending` na sessão.
- **Identificadores de gêneros:** o catálogo fixo usa slugs de até 40 caracteres
  inseridos pela migration, exceção ao UUID v7 do ADR-002. A chave composta de
  `user_genres` impede repetições; o limite de cinco pertence à aplicação.
- **Nome:** a troca continua no `auth`, pelo `PersonName` e pelo caso de uso
  `change-name`. O `profiles` não grava o nome.
- **Persistência:** bio e convite continuam em `users`, sem tabela própria de
  perfil. A relação de muitos para muitos fica em `user_genres`; excluir a
  conta remove suas associações, e um gênero em uso não pode ser excluído.
- **Endereço da foto:** a função `profilePhotoUrl`, em
  `src/shared/infra/http`, monta o endereço da rota de foto. Ela fica em
  `shared` porque os dois domínios a usam: o `profiles` na resposta do envio
  e o `auth` na sessão. Assim o `auth` não importa nada do `profiles`.
- **Sessão:** como o `books` (ADR-010), o `profiles` usa o `SessionGuard`
  exportado pelo `AuthModule`, só na camada `infra`.
- **Tratamento de imagens:** o código com o `sharp` sai de
  `books/infra/image` para o módulo técnico **`src/image`**
  (`convertToWebp`), sem regra de negócio. Cada domínio mantém o próprio
  contrato na `application` e as próprias medidas: fotos de livro cabem em
  1600 px; a foto de perfil é recortada num quadrado de até 512 px. Cada
  adaptador traduz o `UnreadableImageError` para a exception do seu domínio.
- **Armazenamento:** a foto é gravada pelo `ObjectStorageService` por um
  adaptador próprio (`GarageProfilePhotoStorage`), na chave
  `storageKeys.profilePhoto`, que já existia.

## Alternativas consideradas

- **Foto dentro de `auth`:** descartada. A foto não é conta nem sessão, e o
  perfil vai crescer com dados que não têm relação com o login.
- **Tabela própria `profiles`:** descartada por ora. A
  tabela nova exigiria criar a linha junto com a conta nos dois cadastros.
  A separação poderá ser reavaliada conforme o ciclo de vida do perfil.
- **`auth` importar o endereço da foto do `profiles`:** descartada. Criaria
  dependência nos dois sentidos, já que o `profiles` usa o `SessionGuard` do
  `auth`.
- **Copiar o código do `sharp` no `profiles`:** descartada. A leitura segura
  da imagem (formatos, limite de pixels, arquivo truncado, metadados) ficaria
  em dois lugares.

## Consequências

- `profiles` depende de `auth` (só do `SessionGuard`), de `storage` e de
  `image`. O `auth` não depende de `profiles`, mas lê a coluna que o
  `profiles` grava.
- A tabela `users` passa a ter colunas de dois domínios. Se o perfil crescer,
  a separação em tabela própria é uma nova decisão.
- O `books` passa a usar o módulo `image`; o comportamento das fotos de livro
  não muda.
