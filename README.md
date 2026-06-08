# Proxy Datajud — TJRS

Function serverless que repassa consultas do app de busca de processos para a
API Pública do Datajud (CNJ), resolvendo dois problemas:

1. **CORS**: a API do Datajud não aceita chamadas diretas do navegador.
2. **Segurança**: a APIKey fica em variável de ambiente no servidor — nunca
   exposta no código do front, visível a qualquer usuário.

## Deploy na Vercel (gratuito, ~5 minutos)

1. Crie uma conta em https://vercel.com (pode entrar com GitHub/Google).
2. Instale a CLI da Vercel ou suba esta pasta `proxy-datajud` para um
   repositório no GitHub e importe o projeto pelo painel da Vercel
   ("Add New Project" → selecione o repositório).
3. **Antes do primeiro deploy**, configure a variável de ambiente:
   - No painel do projeto: Settings → Environment Variables
   - Nome: `DATAJUD_API_KEY`
   - Valor: `APIKey cDZHYzlZa0JadVREZDJCendQbXY6SkJlTzNjLV9TRENyQk1RdnFKZGRQdw==`
     (sim, inclua a palavra "APIKey " antes da chave — é o formato exigido
     pelo header `Authorization`)
   - Marque para os ambientes Production, Preview e Development
4. Clique em Deploy.
5. Ao final, a Vercel vai gerar uma URL como:
   `https://proxy-datajud-tjrs-SEUUSUARIO.vercel.app`
   O endpoint do proxy será:
   `https://proxy-datajud-tjrs-SEUUSUARIO.vercel.app/api/consulta-tjrs`

## Conectando ao app de consulta

No arquivo `consulta-processos-tjrs.html`, defina:

```js
const PROXY_URL = "https://proxy-datajud-tjrs-SEUUSUARIO.vercel.app/api/consulta-tjrs";
```

## Testando o proxy isoladamente

```bash
curl -X POST https://SEU-PROXY.vercel.app/api/consulta-tjrs \
  -H "Content-Type: application/json" \
  -d '{
    "alias": "api_publica_tjrs",
    "query": { "size": 1, "query": { "match": { "numeroProcesso": "50012345620238210001" } } }
  }'
```

Resposta esperada: JSON com `hits.hits` contendo os dados do processo
(ou array vazio se o número não existir na base do TJRS).

## Manutenção

- **A APIKey pública do Datajud pode mudar a qualquer momento** (o CNJ
  alerta sobre isso na documentação oficial). Se a consulta passar a
  retornar 401/403, confira a chave vigente em
  https://datajud-wiki.cnj.jus.br/api-publica/acesso e atualize apenas
  a variável de ambiente `DATAJUD_API_KEY` — sem precisar mexer no código
  ou refazer o deploy manualmente (a Vercel reaplica automaticamente).
- Para liberar consulta a outros tribunais no futuro, adicione o alias
  correspondente (ex: `api_publica_tjsp`) ao conjunto `ALIASES_PERMITIDOS`
  em `api/consulta-tjrs.js`.
