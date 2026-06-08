/**
 * Proxy serverless para a API Pública do Datajud (CNJ).
 *
 * Por que esse proxy existe:
 * 1. CORS — a API do Datajud não libera chamadas diretas do navegador.
 * 2. Segurança — a APIKey nunca pode aparecer no código do front (visível
 *    a qualquer usuário via "Ver código-fonte"). Aqui ela fica em variável
 *    de ambiente, só acessível no servidor.
 *
 * Deploy: Vercel (gratuito). Veja README.md nesta pasta para o passo a passo.
 *
 * Variável de ambiente necessária no painel da Vercel:
 *   DATAJUD_API_KEY = APIKey cDZHYzlZa0JadVREZDJCendQbXY6SkJlTzNjLV9TRENyQk1RdnFKZGRQdw==
 *   (inclua a palavra "APIKey " antes da chave, exatamente como no header)
 *
 * IMPORTANTE: a chave pública do Datajud pode ser trocada pelo CNJ a
 * qualquer momento. Se a consulta começar a falhar com 401/403, confira
 * a chave vigente em https://datajud-wiki.cnj.jus.br/api-publica/acesso
 * e atualize a variável de ambiente — não precisa mexer no código.
 */

const DATAJUD_BASE_URL = "https://api-publica.datajud.cnj.jus.br";

// Whitelist de aliases permitidos — trava o proxy para não virar
// um "abre-tudo" caso alguém descubra a URL e tente usar para outros fins.
const ALIASES_PERMITIDOS = new Set([
  "api_publica_tjrs",
]);

module.exports = async (req, res) => {
  // Libera CORS apenas para chamadas do front (ajuste o domínio em produção
  // para o endereço final do seu app, em vez de "*", reduzindo superfície de abuso)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ erro: "Método não permitido. Use POST." });
    return;
  }

  const apiKey = process.env.DATAJUD_API_KEY;
  if (!apiKey) {
    console.error("DATAJUD_API_KEY não configurada nas variáveis de ambiente.");
    res.status(500).json({ erro: "Proxy mal configurado: APIKey ausente no servidor." });
    return;
  }

  let corpo;
  try {
    corpo = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch (e) {
    res.status(400).json({ erro: "Corpo da requisição inválido (JSON malformado)." });
    return;
  }

  const { alias, query } = corpo || {};

  if (!alias || !ALIASES_PERMITIDOS.has(alias)) {
    res.status(400).json({ erro: `Alias de tribunal não permitido: "${alias}".` });
    return;
  }

  if (!query || typeof query !== "object") {
    res.status(400).json({ erro: "Campo 'query' ausente ou inválido." });
    return;
  }

  const urlDestino = `${DATAJUD_BASE_URL}/${alias}/_search`;

  try {
    const respostaDatajud = await fetch(urlDestino, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": apiKey, // já deve incluir o prefixo "APIKey "
      },
      body: JSON.stringify(query),
    });

    const textoResposta = await respostaDatajud.text();

    res.status(respostaDatajud.status);
    res.setHeader("Content-Type", "application/json");
    res.send(textoResposta);

  } catch (erro) {
    console.error("Falha ao consultar Datajud:", erro);
    res.status(502).json({ erro: "Falha ao se comunicar com a API do Datajud. Tente novamente em instantes." });
  }
};
