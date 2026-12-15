import { parsearPacoteMarkdown } from "./parser-pacote.js";
import {
  caminhoRelativoSeguro,
  validarColecao,
} from "./validador-colecao.js";

function resolverUrlRelativa(baseUrl, caminhoRelativo) {
  const baseLimpa = String(baseUrl ?? "./pacotes").replace(/\/+$/, "");
  const caminhoLimpo = String(caminhoRelativo ?? "").replace(/^\/+/, "");
  return `${baseLimpa}/${caminhoLimpo}`;
}

function registrarAviso(logger, prefixo, detalhe) {
  if (logger && typeof logger.warn === "function") {
    logger.warn(`[colecao] ${prefixo}: ${detalhe}`);
  }
}

export async function carregarColecao(opcoes = {}) {
  const {
    baseUrl = "./pacotes",
    fetchFn = globalThis.fetch,
    logger = console,
    verificarImagens = false,
  } = opcoes;

  if (typeof fetchFn !== "function") {
    const erro = "Função de carregamento indisponível neste ambiente.";
    registrarAviso(logger, "erro-inicial", erro);
    return { ok: false, colecao: [], descartados: [], avisos: [], erro };
  }

  const urlManifesto = resolverUrlRelativa(baseUrl, "pacotes.json");
  let manifesto;

  try {
    const resposta = await fetchFn(urlManifesto);
    if (!resposta || !resposta.ok) {
      throw new Error(`HTTP ${resposta?.status ?? "desconhecido"}`);
    }
    manifesto = await resposta.json();
  } catch (falha) {
    const motivo = falha instanceof Error ? falha.message : String(falha);
    registrarAviso(logger, "pacotes.json", `Falha ao carregar lista de pacotes (${motivo}).`);
    return {
      ok: false,
      colecao: [],
      descartados: [],
      avisos: [{ pacoteId: null, itemId: null, motivo: `Lista de pacotes indisponível: ${motivo}` }],
      erro: "Não foi possível carregar a coleção de objetos. Tente recarregar a página.",
    };
  }

  if (!manifesto || !Array.isArray(manifesto.pacotes) || manifesto.pacotes.length === 0) {
    registrarAviso(logger, "pacotes.json", "Lista de pacotes vazia ou malformada.");
    return {
      ok: false,
      colecao: [],
      descartados: [],
      avisos: [{ pacoteId: null, itemId: null, motivo: "Lista de pacotes vazia ou malformada." }],
      erro: "A lista de pacotes da coleção está vazia ou em formato inválido.",
    };
  }

  const entradasPacotes = [];
  const avisosCarregamento = [];

  for (const entrada of manifesto.pacotes) {
    const pacoteId = String(entrada?.id ?? "").trim() || "sem-id";
    const arquivo = String(entrada?.arquivo ?? "").trim();
    const pastaSvg = String(entrada?.pastaSvg ?? "").trim();
    const pastaImagens = String(entrada?.pastaImagens ?? "").trim();

    if (
      !entrada?.id ||
      !caminhoRelativoSeguro(arquivo) ||
      !caminhoRelativoSeguro(pastaSvg) ||
      (pastaImagens && !caminhoRelativoSeguro(pastaImagens))
    ) {
      const motivo = "Metadados do pacote inválidos ou com caminhos inseguros.";
      registrarAviso(logger, `pacote:${pacoteId}`, motivo);
      avisosCarregamento.push({ pacoteId, itemId: null, motivo });
      continue;
    }

    const urlPacote = resolverUrlRelativa(baseUrl, arquivo);
    let textoMarkdown;

    try {
      const resposta = await fetchFn(urlPacote);
      if (!resposta || !resposta.ok) {
        throw new Error(`HTTP ${resposta?.status ?? "desconhecido"}`);
      }
      textoMarkdown = await resposta.text();
    } catch (falha) {
      const motivo = `Não foi possível carregar o arquivo do pacote (${falha instanceof Error ? falha.message : String(falha)}).`;
      registrarAviso(logger, `pacote:${pacoteId}`, motivo);
      avisosCarregamento.push({ pacoteId, itemId: null, motivo });
      continue;
    }

    const parseado = parsearPacoteMarkdown(textoMarkdown, pacoteId);
    for (const erroParse of parseado.erros) {
      registrarAviso(logger, `pacote:${pacoteId}`, erroParse.motivo);
      avisosCarregamento.push(erroParse);
    }

    if (parseado.itens.length > 0) {
      entradasPacotes.push({
        pacote: {
          id: pacoteId,
          titulo: String(entrada.titulo ?? pacoteId).trim(),
          pastaSvg,
          pastaImagens,
        },
        itens: parseado.itens,
      });
    }
  }

  const verificarSvg = async (caminhoSvg) => {
    const urlSvg = resolverUrlRelativa(baseUrl, caminhoSvg);
    try {
      const resposta = await fetchFn(urlSvg);
      if (!resposta || !resposta.ok) {
        return {
          ok: false,
          motivo: `Desenho SVG inacessível (${caminhoSvg}, HTTP ${resposta?.status ?? "erro"}).`,
        };
      }
      const conteudo = await resposta.text();
      return { ok: true, conteudo };
    } catch (falha) {
      return {
        ok: false,
        motivo: `Erro ao ler desenho SVG (${caminhoSvg}): ${falha instanceof Error ? falha.message : String(falha)}.`,
      };
    }
  };

  const verificarImagem = verificarImagens
    ? async (caminhoImagem) => {
        const urlImagem = resolverUrlRelativa(baseUrl, caminhoImagem);
        try {
          const resposta = await fetchFn(urlImagem, { method: "HEAD" });
          if (resposta && resposta.ok) {
            return { ok: true };
          }
          return {
            ok: false,
            motivo: `Imagem opcional inacessível (${caminhoImagem}, HTTP ${resposta?.status ?? "erro"}).`,
          };
        } catch (falha) {
          return {
            ok: false,
            motivo: `Erro ao verificar imagem opcional (${caminhoImagem}): ${falha instanceof Error ? falha.message : String(falha)}.`,
          };
        }
      }
    : null;

  const validacao = await validarColecao(entradasPacotes, {
    verificarSvg,
    verificarImagem,
  });

  for (const descarte of validacao.descartados) {
    registrarAviso(
      logger,
      `descartado:${descarte.pacoteId}/${descarte.itemId}`,
      descarte.motivo,
    );
  }

  for (const aviso of validacao.avisos) {
    registrarAviso(
      logger,
      `aviso:${aviso.pacoteId}/${aviso.itemId}`,
      aviso.motivo,
    );
  }

  const todosAvisos = [...avisosCarregamento, ...validacao.avisos];
  const colecaoResolvida = validacao.colecao.map((objeto) => ({
    ...objeto,
    caminhoSvg: resolverUrlRelativa(baseUrl, objeto.caminhoSvg),
    imagemReal: objeto.imagemReal
      ? resolverUrlRelativa(baseUrl, objeto.imagemReal)
      : null,
  }));

  if (colecaoResolvida.length === 0) {
    return {
      ok: false,
      colecao: [],
      descartados: validacao.descartados,
      avisos: todosAvisos,
      erro: "Nenhum objeto válido pôde ser carregado da coleção.",
    };
  }

  return {
    ok: true,
    colecao: colecaoResolvida,
    descartados: validacao.descartados,
    avisos: todosAvisos,
    erro: null,
  };
}
