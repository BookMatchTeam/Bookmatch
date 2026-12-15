# Registros de decisões de arquitetura (ADRs)

Um ADR (Architecture Decision Record) registra **uma** decisão de arquitetura:
o contexto, o que foi decidido, as alternativas descartadas e as
consequências. O código mostra *o que* foi feito; o ADR preserva *por quê*.

O [`ARCHITECTURE.md`](../../ARCHITECTURE.md) descreve a arquitetura vigente.
Os ADRs contam como se chegou a ela.

## Índice

| ADR | Decisão | Status |
|---|---|---|
| [001](001-arquitetura-em-camadas-por-dominio.md) | Arquitetura em camadas por domínio | Aceito |
| [002](002-ids-uuid-v7.md) | IDs UUID v7 gerados pela aplicação | Aceito |
| [003](003-formato-unico-de-erro.md) | Formato único de erro da API | Aceito |
| [004](004-prefixo-de-rotas-api.md) | Prefixo `/api` nas rotas da aplicação | Aceito |
| [005](005-sessao-jwt-em-cookie.md) | Sessão JWT em cookie HttpOnly | Aceito |
| [006](006-armazenamento-de-arquivos-no-garage.md) | Armazenamento de arquivos no Garage, em pastas por dono | Aceito |
| [007](007-login-google-pelo-backend.md) | Login Google com Authorization Code e PKCE no backend | Aceito |
| [008](008-localidades-com-codigos-do-ibge.md) | Estados e cidades com os códigos do IBGE, populados por migration | Aceito |
| [009](009-dominio-locations.md) | Domínio `locations` e a leitura de cidades pelo `auth` | Aceito |
| [010](010-dominio-books.md) | Domínio `books` para os livros da estante | Proposto |
| [011](011-dominio-profiles.md) | Domínio `profiles` e o módulo técnico `image` | Proposto |
| [012](012-dominio-loans.md) | Domínio `loans` e aprovação transacional de empréstimos | Proposto |
| [013](013-dominio-chat.md) | Domínio `chat`, participantes, mensagens e leitura | Proposto |
| [014](014-tempo-real-por-websocket.md) | Conversas e mensagens em tempo real por WebSocket | Proposto |
| [015](015-exclusao-de-conta.md) | Exclusão da conta pelo `auth`, com cascata no banco | Proposto |
| [016](016-dominio-trades.md) | Domínio `trades`, curtidas de troca, match e conversa | Proposto |

## Quando escrever um ADR

Quando a decisão:

- é difícil ou cara de reverter;
- afeta mais de um domínio ou o contrato com o frontend;
- teve alternativas discutidas e descartadas.

Escolhas locais, como o nome de uma variável ou a organização interna de um
caso de uso, não precisam de ADR.

## Como escrever

1. Copie o [`modelo.md`](modelo.md) para `NNN-titulo-curto.md`, com o próximo
   número da sequência.
2. Preencha contexto, decisão, alternativas e consequências.
3. Inclua o ADR no **mesmo pull request** da implementação, para que a decisão
   seja revisada junto com o código.
4. Atualize o índice acima e, se a decisão mudar a arquitetura vigente, o
   `ARCHITECTURE.md`.

## Ciclo de vida

- **Proposto:** em discussão, ainda no pull request.
- **Aceito:** em vigor.
- **Substituído:** trocado por um ADR mais novo, indicado no próprio documento.

Um ADR aceito não é reescrito. Se a decisão mudar, um novo ADR é criado
referenciando o anterior, e o anterior passa a "Substituído por ADR-NNN". O
histórico das decisões fica preservado.
