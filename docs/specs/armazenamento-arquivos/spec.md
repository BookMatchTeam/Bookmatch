# Spec: Armazenamento de arquivos (backend)

## Motivação

O BookMatch ainda não tem onde guardar arquivos. As próximas funcionalidades
dependem de imagens: a foto de perfil, que aparece nos matches e nas
mensagens, e as fotos que as pessoas vão tirar dos seus livros. Sem um lugar
para guardá-las, cada uma dessas specs teria que resolver a infraestrutura do
zero.

Esta spec cobre só a base, no backend:

- o Garage, um servidor de arquivos compatível com S3, rodando como mais um
  container do backend no ambiente local, nos testes e na VPS;
- um módulo técnico da API para guardar, ler e apagar arquivos;
- a organização das pastas do bucket, que toda funcionalidade com imagens vai
  seguir.

**Resultado esperado:** o Garage está no ar em todos os ambientes e a API
consegue guardar, ler e apagar arquivos nele, em pastas com formato definido.
As próximas specs só usam essa base.

## Fora de escopo

| Item | Motivo |
|---|---|
| Foto de perfil (envio, troca, remoção, leitura e tratamento da imagem) | Terá spec própria, no domínio de perfil do usuário |
| Fotos de livros | Terão spec própria |
| Rotas HTTP | Nenhuma funcionalidade usa o armazenamento ainda |
| Tratamento de imagens (formato, tamanho, metadados) e a dependência `sharp` | Entra com a primeira spec que recebe imagens |
| Acesso público às imagens, CDN ou subdomínio de arquivos | As imagens serão entregues pela API, com sessão (ADR-006) |
| Listar ou apagar uma pasta inteira | Entra quando houver exclusão de conta ou de livro |
| Backup do volume do Garage | Será tratado na operação da VPS, fora do código |

## Regras de negócio

**Servidor de arquivos**
- **RN-01**: Os arquivos ficam no Garage `dxflrs/garage:v2.6.0`, num nó único,
  sem replicação, iniciado com `garage server --single-node --default-bucket`.
  Na primeira subida, o próprio Garage monta o cluster e cria a chave de
  acesso e o bucket. Nas seguintes, reaproveita o que já existe nos volumes.
- **RN-02**: Em produção, o Garage não tem portas abertas na VPS e fica fora
  da rede `bookmatch-edge`. Só a API o alcança, pela rede interna do backend.
- **RN-03**: Os metadados e os arquivos ficam em dois volumes próprios
  (`garage_meta` e `garage_data`), que sobrevivem a deploys e reinícios.
- **RN-04**: A configuração (`backend/deploy/garage.toml`) é a mesma em todos
  os ambientes e não contém segredos: eles vêm do ambiente do container.

**Acesso pela API**
- **RN-05**: A API fala com o Garage pelo protocolo S3, com endereços por
  caminho (`http://garage:3900/<bucket>/<chave>`). Nenhum código depende de
  algo específico do Garage.
- **RN-06**: A API e o Garage usam a mesma chave de acesso e o mesmo bucket,
  vindos das variáveis `STORAGE_*`. O Compose repassa esses valores ao Garage.
- **RN-07**: Cada requisição ao Garage tem limite de 5 segundos para conectar
  e 15 segundos para responder, com até 3 tentativas.
- **RN-08**: Ao subir, a API confere o acesso ao bucket e registra no log
  `storage_startup_check_succeeded` ou `storage_startup_check_failed`. Uma
  falha não impede a API de subir.
- **RN-09**: Ler um arquivo que não existe devolve "nenhum arquivo", e não um
  erro. Apagar um arquivo que não existe não é erro.

**Organização das pastas**
- **RN-10**: Os arquivos ficam na pasta do seu dono, com este formato:

  ```text
  <bucket>/
  |-- users/<userId>/profile-photo/<photoId>.webp
  `-- books/<bookId>/photos/<photoId>.webp
  ```

  A pasta do dono permite listar ou apagar todos os arquivos de um usuário ou
  de um livro pelo prefixo. A foto de um livro fica na pasta do livro, e não
  na do usuário, para continuar no lugar quando o livro trocar de dono.
- **RN-11**: Toda chave de arquivo é montada pelo `storageKeys`
  (`src/storage/storage-keys.ts`). Nenhum outro código monta chaves à mão.
- **RN-12**: Os identificadores usados nas chaves só podem ter letras,
  números e hífen (formato dos UUIDs, ADR-002). Outro valor é recusado com
  erro, para que nenhum identificador crie pastas novas ou aponte para a pasta
  de outro dono.
- **RN-13**: Uma funcionalidade nova que precise de outra pasta acrescenta-a ao
  `storageKeys`, dentro da pasta do dono, e atualiza esta regra.

## Fluxos

### Fluxo principal: subida do backend

1. O Compose sobe o Garage com a configuração e os segredos do ambiente
   (RN-01, RN-04).
2. Na primeira subida, o Garage cria o cluster de um nó, a chave de acesso e
   o bucket (RN-01, RN-06).
3. A API sobe depois que o Garage está saudável e confere o acesso ao bucket
   (RN-08).

3a. A API não consegue acessar o bucket: registra
`storage_startup_check_failed` e sobe mesmo assim (RN-08). O smoke test do CI
trata essa falha como erro.

### Fluxo principal: uma funcionalidade guarda um arquivo

1. A funcionalidade monta a chave com o `storageKeys` (RN-10, RN-11, RN-12).
2. O `ObjectStorageService` guarda o arquivo no bucket com o tipo de conteúdo
   informado (RN-05).

1a. O identificador tem caracteres fora do permitido: o `storageKeys` lança um
erro e nada é guardado (RN-12).

## Contrato HTTP

Não se aplica. Esta spec não cria nem altera rotas.

## Configuração

Novas variáveis de ambiente da API, validadas no boot por `src/config`. Elas
entram em `.env.example`, em `deploy/env.production.example`, no smoke test e
nos testes de integração.

| Variável | Uso | Regra |
|---|---|---|
| `STORAGE_ENDPOINT` | URL do S3 do Garage (RN-05) | Obrigatória, URL `http` ou `https`. Barra final removida. Produção: `http://garage:3900` |
| `STORAGE_REGION` | Região S3 | Obrigatória. Valor `garage` |
| `STORAGE_BUCKET` | Bucket dos arquivos (RN-06) | Obrigatória. Valor `bookmatch` |
| `STORAGE_ACCESS_KEY_ID` | Chave de acesso (RN-06) | Obrigatória. `GK` seguido de 24 caracteres hexadecimais |
| `STORAGE_SECRET_ACCESS_KEY` | Segredo da chave (RN-06) | Obrigatória. 64 caracteres hexadecimais |

Variáveis lidas só pelo container do Garage:

| Variável | Uso | Regra |
|---|---|---|
| `GARAGE_RPC_SECRET` | Segredo interno do Garage | 64 caracteres hexadecimais. Obrigatória em produção |
| `GARAGE_ADMIN_TOKEN` | Token da API de administração do Garage | Obrigatória em produção |

Em produção, o `compose.prod.yaml` define `STORAGE_ENDPOINT` e
`STORAGE_REGION` e repassa a chave, o segredo e o bucket ao Garage como
`GARAGE_DEFAULT_ACCESS_KEY`, `GARAGE_DEFAULT_SECRET_KEY` e
`GARAGE_DEFAULT_BUCKET`. Depois da primeira subida, a chave, o segredo e o
bucket não podem mudar: o Garage não os recria.

Ambientes:

- **Local:** o serviço `garage` do `compose.yaml` sobe com o `npm run db:up`,
  na porta 3900.
- **Testes de integração:** o serviço `garage-test` (profile `test`), na porta
  3910, com dados em memória. Sobe com `npm run storage:test:up`, inclusive no
  CI.
- **Produção:** o serviço `garage` do `compose.prod.yaml`. O CD envia o
  `garage.toml` junto com o `compose.prod.yaml`, e o `deploy.sh` sobe o Garage
  junto com o banco.

Nova dependência: `@aws-sdk/client-s3`, o cliente S3 usado para falar com o
Garage. Com ele, trocar o Garage por outro serviço compatível com S3 exige só
configuração.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Volumes vazios | O Garage sobe | O cluster de um nó, a chave e o bucket são criados e o healthcheck passa | RN-01, RN-06 |
| CA-02 | Um arquivo guardado | O Garage reinicia | O arquivo continua lá e nada é recriado | RN-01, RN-03 |
| CA-03 | O Compose de produção | A configuração é lida | O Garage não publica portas e não está na rede `bookmatch-edge` | RN-02 |
| CA-04 | Variáveis `STORAGE_*` ausentes ou fora do formato | A API sobe | A API não sobe e lista os problemas | Configuração |
| CA-05 | O Garage no ar | A API guarda, lê e apaga um arquivo | O conteúdo lido é igual ao guardado e, depois de apagado, a leitura devolve "nenhum arquivo" | RN-05, RN-09 |
| CA-06 | Um arquivo que não existe | A API o lê e o apaga | A leitura devolve "nenhum arquivo" e a remoção não dá erro | RN-09 |
| CA-07 | O bucket acessível | A API sobe | O log registra `storage_startup_check_succeeded` | RN-08 |
| CA-08 | O bucket inacessível | A API sobe | O log registra `storage_startup_check_failed` e a API sobe | RN-08 |
| CA-09 | Um usuário e uma foto | Monta a chave da foto de perfil | `users/<userId>/profile-photo/<photoId>.webp` | RN-10 |
| CA-10 | Um livro e uma foto | Monta a chave da foto do livro | `books/<bookId>/photos/<photoId>.webp` | RN-10 |
| CA-11 | Um identificador vazio, com `/`, `..`, espaço ou acento | Monta qualquer chave | Erro, nenhuma chave é devolvida | RN-12 |
| CA-12 | O pacote de produção | O smoke test roda | Banco, Garage e API sobem e a API acessa o bucket | RN-01, RN-08 |

## Modelo de dados

**Estado atual:** existem as tabelas `users`, `terms_acceptances` e
`verification_codes`. Os detalhes estão em `docs/modelos-tabelas.md`.

**O que esta spec cria ou altera:** nada no banco. As colunas que apontam para
arquivos (como a foto atual de um usuário) entram com as specs que as usam.

**Migration:** não se aplica.
