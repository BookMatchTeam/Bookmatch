# ADR-006: Armazenamento de arquivos no Garage, em pastas por dono

- **Status:** Aceito
- **Data:** 2026-12-09

## Contexto

O BookMatch vai guardar imagens enviadas pelas pessoas: a foto de perfil e,
depois, fotos de livros (spec `docs/specs/armazenamento-arquivos`). Guardar
os arquivos no MariaDB deixaria o banco e os backups pesados. Guardar no disco
do container da API faria os arquivos sumirem a cada deploy, e um volume
montado direto na API prenderia o código ao sistema de arquivos.

Restrições: o projeto roda numa única VPS com Docker Compose, sem orçamento
para serviços pagos, e a API já é a única porta de entrada para dados das
pessoas.

## Decisão

- Guardar os arquivos num **Garage** (`dxflrs/garage`, licença AGPLv3), um
  servidor de arquivos compatível com S3, rodando como mais um container do
  backend. Ele fica num nó único, sem replicação, com volumes próprios para
  metadados e dados, e não tem portas abertas na VPS.
- A API fala com o Garage pelo protocolo S3 (`@aws-sdk/client-s3`), por um
  módulo técnico (`src/storage`). Nenhum código depende de algo específico do
  Garage.
- **Os arquivos ficam em pastas por dono:**
  `users/<userId>/profile-photo/<photoId>.webp` e
  `books/<bookId>/photos/<photoId>.webp`. Toda chave é montada num único
  lugar, o `storageKeys`.
- **As imagens serão entregues pela API**, em rotas que exigem sessão. O
  Garage não é exposto ao navegador, nem por subdomínio no Caddy de borda, nem
  por URLs assinadas.

## Alternativas consideradas

- **MinIO:** era a opção mais conhecida, mas a edição gratuita foi abandonada.
  As imagens oficiais pararam de sair em outubro de 2025 e o repositório foi
  arquivado em abril de 2026, sem correções de segurança.
- **SeaweedFS:** também é livre (Apache 2.0) e compatível com S3, mas é mais
  pesado e tem mais peças para operar do que o necessário para uma VPS só.
- **Cloudflare R2 ou outro serviço gerenciado:** não ocupa o disco da VPS e
  dispensa backup próprio, mas cobra acima da cota grátis e exige conta num
  serviço externo. Como o acesso é por S3, a troca continua possível no
  futuro, só com configuração.
- **Pastas por tipo de arquivo** (`profile-photos/`, `book-photos/`): mais
  simples, mas para achar os arquivos de um usuário seria preciso consultar o
  banco. Por dono, um prefixo basta, o que ajuda a apagar os dados de uma
  conta. A foto de livro fica na pasta do livro, e não na do usuário, porque
  um livro pode trocar de dono.
- **Entregar as imagens por um subdomínio do Caddy:** tira carga da API, mas
  exige um bucket público, um domínio e um registro DNS a mais, e qualquer
  pessoa com o link veria a imagem. Pela API, as imagens exigem sessão e a
  infraestrutura não muda.
- **Pasta num volume montado na API:** mais simples no começo, mas prende o
  código ao disco local e dificulta mudar o armazenamento depois.

## Consequências

- O backend ganha um serviço a mais no Compose local, no de testes e no de
  produção, com variáveis próprias (`STORAGE_*` e `GARAGE_*`). O `.env` da VPS
  precisa recebê-las antes do primeiro deploy com o Garage.
- Os arquivos ocupam o disco da VPS. Como não podem ser recriados, os volumes
  do Garage precisam entrar na rotina de backup da VPS.
- Com um nó só, não há redundância: se o disco da VPS for perdido, só o
  backup recupera os arquivos.
- Toda leitura de imagem vai passar pela API. Para compensar, as imagens
  deverão ter identificador imutável e cache longo no navegador.
- Nova dependência: `@aws-sdk/client-s3`.
