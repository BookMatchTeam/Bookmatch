# ADR-005: Sessão JWT em cookie HttpOnly

- **Status:** Aceito
- **Data:** 2026-12-09

## Contexto

O backend precisa identificar usuários autenticados sem expor o token ao JavaScript do frontend. A aplicação já usa CORS restrito e verificação de CSRF para métodos que alteram estado.

## Decisão

Emitir JWT assinado com HS256, contendo apenas `sub`, `iat` e `exp`, válido por 7 dias. Enviar exclusivamente no cookie `bookmatch_session` com `HttpOnly`, `SameSite=Lax`, `Path=/`, sem `Domain` e `Secure` em produção. A consulta da sessão renova tokens depois de metade da validade. O guard valida assinatura, algoritmo e expiração, e entrega o identificador à rota; a consulta verifica que a conta permanece ativa.

## Alternativas

- Sessão armazenada no banco: permitiria revogação imediata, mas exigiria armazenamento e consulta em cada requisição protegida.
- Token no corpo da resposta: simplificaria clientes não navegador, mas exporia o token ao JavaScript e exigiria armazená-lo no frontend.

## Consequências

O logout apaga o cookie do navegador, mas não revoga um JWT copiado antes do logout. Ele continua válido até o vencimento. Uma futura exigência de revogação pedirá armazenamento ou controle de versão de sessão. O backend deve manter a proteção CSRF nas rotas que alteram estado.
