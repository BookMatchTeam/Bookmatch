# Relatório: Armazenamento de arquivos

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend
- **Status:** concluída
- **Branch:** feat/armazenamento-arquivos

## Resumo

O Garage roda no Compose local (`garage`), nos testes (`garage-test`) e na
produção, e a API tem o módulo técnico `src/storage`: `ObjectStorageService`
(`put`, `get`, `delete`) e `storageKeys`, que monta as chaves nas pastas por
dono. Nenhuma rota nem tabela mudou.

## Desvios da spec

Nenhum.

## Decisões fora da spec

- O `ObjectStorageService` é exportado pelo `StorageModule`, que já está no
  `AppModule`. Um domínio que precise guardar arquivos importa o
  `StorageModule` e cria o seu próprio adaptador sobre o serviço, como o
  `auth` faz com o `EmailService`.
- Nos testes e2e, o `createTestApp` troca o `ObjectStorageService` por um
  objeto vazio, só para pular a conferência do bucket na subida. Uma spec que
  use o armazenamento deve trocar o seu adaptador por um em memória.
- Os testes de integração precisam do `garage-test` no ar
  (`npm run storage:test:up`). No CI, ele sobe por esse script, porque um
  container de `services` do GitHub Actions não recebe comando nem arquivo de
  configuração.
- O `.env` de produção precisa das variáveis `STORAGE_*` e `GARAGE_*` **antes
  do merge**. O passo está em `backend/docs/deploy.md`, seção "Armazenamento
  de arquivos (uma vez)".

## Critérios de aceite

| CA | Situação | Teste |
|---|---|---|
| CA-01 | coberto | `backend/deploy/smoke-test.sh` (sobe o Garage com volumes vazios e espera o healthcheck) |
| CA-02 | coberto manualmente | Conferido com o Garage v2.6.0 no Docker: arquivo guardado, container reiniciado, arquivo lido de novo, sem recriar chave nem bucket |
| CA-03 | coberto | Leitura do `backend/deploy/compose.prod.yaml`: o serviço `garage` não tem `ports` nem a rede `edge` |
| CA-04 | coberto | `src/config/environment.spec.ts` › "rejeita STORAGE_* ausente" e "armazenamento de arquivos" |
| CA-05 | coberto | `src/storage/object-storage.service.int-spec.ts` › "guarda, lê e apaga um arquivo numa pasta" |
| CA-06 | coberto | `src/storage/object-storage.service.int-spec.ts` › "devolve null para um arquivo que não existe e apaga sem erro" |
| CA-07 | coberto | `src/storage/object-storage.service.int-spec.ts` › "confere o bucket na subida" |
| CA-08 | coberto | `src/storage/object-storage.service.int-spec.ts` › "registra a falha na subida quando o bucket não existe" |
| CA-09 | coberto | `src/storage/storage-keys.spec.ts` › "guarda a foto de perfil na pasta do usuário" |
| CA-10 | coberto | `src/storage/storage-keys.spec.ts` › "guarda a foto de livro na pasta do livro" |
| CA-11 | coberto | `src/storage/storage-keys.spec.ts` › "recusa identificador que sairia da pasta ou criaria pastas novas" |
| CA-12 | coberto | `backend/deploy/smoke-test.sh` › "Conferindo o acesso da API ao Garage" |
