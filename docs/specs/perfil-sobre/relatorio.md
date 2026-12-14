# Relatório: Sobre mim, gêneros e convite de perfil

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend e frontend
- **Status:** concluída
- **Branch:** feat/perfil

## Resumo

Perfil persiste bio e até cinco gêneros; a sessão controla o convite opcional.
Ajustes permite editar foto, nome e Sobre, com atualização do cache e retomada após falha parcial.
Validação: lint, tipos e build nas duas partes; 544 testes unitários, 208 HTTP e 70 de integração no backend. Frontend validado com Playwright em Chromium, em 390 e 1440 px, com API simulada; build também com Node 24.

## Desvios da spec

Nenhum.

## Decisões fora da spec

Nenhuma decisão de produto adicional. A migration foi gerada em banco local separado e aplicada no banco de testes; o catálogo de gêneros é preservado pela limpeza dos testes.

## Critérios de aceite

Referências backend: `backend/test/profiles/profile.e2e-spec.ts` (HTTP perfil), `backend/test/auth/change-name.e2e-spec.ts` (HTTP nome), `backend/src/profiles/infra/persistence/prisma/prisma-profile.gateway.int-spec.ts` (integração). Navegador: verificações Playwright locais, sem adicionar dependências ao projeto.

| CA | Situação | Teste |
|---|---|---|
| CA-01 | coberto | Integração › a migration cria os 12 gêneros esperados em ordem alfabética |
| CA-02 | coberto | HTTP perfil › consulta catálogo ordenado e perfil vazio sem cache |
| CA-03 | coberto | Integração › lê, substitui, ordena e limpa o perfil persistido |
| CA-04 | coberto | HTTP perfil › substitui, normaliza e permite limpar o perfil |
| CA-05 | coberto | HTTP perfil › recusa entrada inválida sem gravar |
| CA-06 | coberto | `profile-bio.vo.spec.ts` › normaliza espaços, preserva linhas e aceita 300 caracteres |
| CA-07 | coberto | HTTP perfil › substitui, normaliza e permite limpar o perfil |
| CA-08 | coberto | Integração › gênero inválido não altera texto nem escolhas existentes |
| CA-09 | coberto | HTTP perfil › recusa conta removida |
| CA-10 | coberto | HTTP perfil › exige sessão; HTTP nome › exige sessão e proteção CSRF |
| CA-11 | coberto | HTTP perfil › exige CSRF |
| CA-12 | coberto | `session.e2e-spec.ts`, `google-auth.e2e-spec.ts` e integração › conta existente tem convite pendente |
| CA-13 | coberto | Migration sem preenchimento retroativo; integração › conta existente tem convite pendente |
| CA-14 | coberto | Integração › conta existente tem convite pendente e avisos preservam a primeira data |
| CA-15 | coberto | Navegador › convite abre e envia um aviso de visto |
| CA-16 | coberto | Navegador › cadastro Google sem foto e convite só depois do obrigatório |
| CA-17 | coberto | Navegador › Agora não, X, Esc, clique fora e recarga sem novo convite |
| CA-18 | coberto | Navegador › Salvar desativado com formulário vazio |
| CA-19 | coberto | Navegador › foto, bio e gêneros salvos com atualização do avatar e perfil |
| CA-20 | coberto | Navegador › foto recusada mantém texto e impede envio do perfil |
| CA-21 | coberto | Navegador › perfil falha após foto salva e nova tentativa não reenvia foto |
| CA-22 | coberto | Navegador › cinco marcados desativam os demais |
| CA-23 | coberto | Navegador › limpar perfil exibe textos vazios e Adicionar/Escolher |
| CA-24 | coberto | Navegador › Adicionar e linha de Ajustes abrem edição; ações usam a mesma rota |
| CA-25 | coberto | Navegador › salvar edição volta à aba Sobre atualizada |
| CA-26 | coberto | Navegador › troca de foto em Foto e nome |
| CA-27 | coberto | Navegador › contagem acompanha a digitação |
| CA-28 | coberto | HTTP nome › normaliza o nome, devolve a sessão e registra só o id no log |
| CA-29 | coberto | HTTP nome › valida o nome |
| CA-30 | coberto | Integração › troca o nome de conta Google e o mantém na consulta seguinte |
| CA-31 | coberto | Navegador › trocar só nome não envia foto e atualiza o perfil |
| CA-32 | coberto | Navegador › Foto e nome sem mudanças desativa Salvar |
| CA-33 | coberto | Navegador › fechamento bloqueado durante foto e perfil, erro visível e fechamento liberado após falha |

## Para quem integra

Sessão agora exige `profilePromptPending`. O convite bloqueia botão, X, Esc e clique fora durante a gravação; os controles voltam ao estado normal após falha. Bio usa pontos de código Unicode no limite e na contagem. Marcar visto ocorre na abertura, é idempotente e sua falha não bloqueia o convite. Foto é enviada antes do perfil/nome; falhas preservam os campos e não repetem foto já salva. As outras seções do perfil continuam com dados de exemplo.

## Pendências

Nenhuma da implementação. O PR precisa passar no CI antes do merge; aplicar a migration acompanha a implantação normal.
