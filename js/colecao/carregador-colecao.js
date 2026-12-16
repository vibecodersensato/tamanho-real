import { parsearDetalhesObjetoMarkdown } from "./parser-pacote.js";
import {
  caminhoRelativoSeguro,
  unirCaminhoRelativo,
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

async function tentarCarregarPorCatalogo({
  baseUrl,
  fetchFn,
  logger,
  notificarProgresso,
}) {
  const urlCatalogo = resolverUrlRelativa(baseUrl, "catalogo.json");
  let catalogo;

  try {
    const resposta = await fetchFn(urlCatalogo);
    if (!resposta || !resposta.ok) {
      return null;
    }
    catalogo = await resposta.json();
  } catch {
    return null;
  }

  if (!catalogo || !Array.isArray(catalogo.pacotes) || catalogo.pacotes.length === 0) {
    return null;
  }

  notificarProgresso(45, "Validando coleção e desenhos…");

  const entradasPacotes = [];
  const avisosCarregamento = [];
  const svgsBrutos = new Map();

  for (const entrada of catalogo.pacotes) {
    const pacoteId = String(entrada?.id ?? "").trim() || "sem-id";
    const pastaPacote = String(entrada?.pasta ?? "").trim();
    const titulo = String(entrada?.titulo ?? pacoteId).trim();

    if (!entrada?.id || !caminhoRelativoSeguro(pastaPacote) || !Array.isArray(entrada?.objetos)) {
      const motivo = "Metadados do pacote inválidos no catálogo compilado.";
      registrarAviso(logger, `pacote:${pacoteId}`, motivo);
      avisosCarregamento.push({ pacoteId, itemId: null, motivo });
      continue;
    }

    const itensPacote = [];
    for (const objBruto of entrada.objetos) {
      const pastaObj = String(objBruto?.pasta ?? "").trim();
      if (!caminhoRelativoSeguro(pastaObj) || pastaObj.includes("/")) {
        const motivo = `Pasta de objeto inválida no pacote (${pastaObj || "vazia"}).`;
        registrarAviso(logger, `pacote:${pacoteId}`, motivo);
        avisosCarregamento.push({ pacoteId, itemId: pastaObj || null, motivo });
        continue;
      }

      const caminhoPastaObj = unirCaminhoRelativo(pastaPacote, pastaObj);
      const { item, erro } = parsearDetalhesObjetoMarkdown(
        String(objBruto?.detalhesMd ?? ""),
        pacoteId,
        pastaObj,
      );
      if (erro || !item) {
        const motivo = erro?.motivo || "Erro ao interpretar detalhes.md.";
        registrarAviso(logger, `objeto:${pacoteId}/${pastaObj}`, motivo);
        avisosCarregamento.push({ pacoteId, itemId: pastaObj, motivo });
        continue;
      }

      const svgRelativo = unirCaminhoRelativo(caminhoPastaObj, item.svg || "contorno.svg");
      if (typeof objBruto?.svgConteudo === "string" && objBruto.svgConteudo.trim() !== "") {
        svgsBrutos.set(svgRelativo, objBruto.svgConteudo);
      }
      itensPacote.push({ ...item, pastaObjeto: caminhoPastaObj });
    }

    if (itensPacote.length > 0) {
      entradasPacotes.push({
        pacote: {
          id: pacoteId,
          titulo,
          pastaSvg: pastaPacote,
          pastaImagens: pastaPacote,
        },
        itens: itensPacote,
      });
    }
  }

  return { entradasPacotes, avisosCarregamento, svgsBrutos };
}

async function carregarPorPastasEmParalelo({
  baseUrl,
  fetchFn,
  logger,
  notificarProgresso,
}) {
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
      erroFatal: {
        ok: false,
        colecao: [],
        pacotes: [],
        svgsEmMemoria: new Map(),
        descartados: [],
        avisos: [{ pacoteId: null, itemId: null, motivo: `Lista de pacotes indisponível: ${motivo}` }],
        erro: "Não foi possível carregar a coleção de objetos. Tente recarregar a página.",
      },
    };
  }

  if (!manifesto || !Array.isArray(manifesto.pacotes) || manifesto.pacotes.length === 0) {
    registrarAviso(logger, "pacotes.json", "Lista de pacotes vazia ou malformada.");
    return {
      erroFatal: {
        ok: false,
        colecao: [],
        pacotes: [],
        svgsEmMemoria: new Map(),
        descartados: [],
        avisos: [{ pacoteId: null, itemId: null, motivo: "Lista de pacotes vazia ou malformada." }],
        erro: "A lista de pacotes da coleção está vazia ou em formato inválido.",
      },
    };
  }

  const avisosCarregamento = [];

  // 1. Lê todos os pacote.json em paralelo
  const indicesResultados = await Promise.all(
    manifesto.pacotes.map(async (entrada) => {
      const pacoteId = String(entrada?.id ?? "").trim() || "sem-id";
      const pastaPacote = String(entrada?.pasta ?? "").trim();

      if (!entrada?.id || !caminhoRelativoSeguro(pastaPacote)) {
        const motivo = "Metadados do pacote inválidos ou com caminho inseguro.";
        registrarAviso(logger, `pacote:${pacoteId}`, motivo);
        avisosCarregamento.push({ pacoteId, itemId: null, motivo });
        return null;
      }

      const urlIndicePacote = resolverUrlRelativa(
        baseUrl,
        unirCaminhoRelativo(pastaPacote, "pacote.json"),
      );

      try {
        const resposta = await fetchFn(urlIndicePacote);
        if (!resposta || !resposta.ok) {
          throw new Error(`HTTP ${resposta?.status ?? "desconhecido"}`);
        }
        const indicePacote = await resposta.json();
        if (!indicePacote || !Array.isArray(indicePacote.objetos) || indicePacote.objetos.length === 0) {
          const motivo = "Índice pacote.json vazio ou sem lista de objetos.";
          registrarAviso(logger, `pacote:${pacoteId}`, motivo);
          avisosCarregamento.push({ pacoteId, itemId: null, motivo });
          return null;
        }
        return { entrada, pacoteId, pastaPacote, indicePacote };
      } catch (falha) {
        const motivo = `Não foi possível carregar o índice do pacote (${falha instanceof Error ? falha.message : String(falha)}).`;
        registrarAviso(logger, `pacote:${pacoteId}`, motivo);
        avisosCarregamento.push({ pacoteId, itemId: null, motivo });
        return null;
      }
    }),
  );

  const pacotesComIndice = indicesResultados.filter(Boolean);
  const totalObjetosParaLer = pacotesComIndice.reduce(
    (acc, p) => acc + p.indicePacote.objetos.length,
    0,
  );
  let detalhesLidos = 0;
  notificarProgresso(12, "Carregando fichas dos objetos…", 0, totalObjetosParaLer);

  // 2. Lê todos os detalhes.md de todos os pacotes em paralelo
  const pacotesLidos = await Promise.all(
    pacotesComIndice.map(async ({ entrada, pacoteId, pastaPacote, indicePacote }) => {
      const resultadosObjetos = await Promise.all(
        indicePacote.objetos.map(async (pastaObjetoBruta) => {
          const pastaObj = String(pastaObjetoBruta ?? "").trim();
          if (!caminhoRelativoSeguro(pastaObj) || pastaObj.includes("/")) {
            const motivo = `Pasta de objeto inválida no pacote (${pastaObj || "vazia"}).`;
            registrarAviso(logger, `pacote:${pacoteId}`, motivo);
            detalhesLidos += 1;
            if (totalObjetosParaLer > 0) {
              notificarProgresso(
                12 + (detalhesLidos / totalObjetosParaLer) * 43,
                `Carregando objetos (${detalhesLidos}/${totalObjetosParaLer})…`,
                detalhesLidos,
                totalObjetosParaLer,
              );
            }
            return { item: null, aviso: { pacoteId, itemId: pastaObj || null, motivo } };
          }

          const caminhoPastaObj = unirCaminhoRelativo(pastaPacote, pastaObj);
          const urlDetalhes = resolverUrlRelativa(
            baseUrl,
            unirCaminhoRelativo(caminhoPastaObj, "detalhes.md"),
          );

          let textoDetalhes;
          try {
            const resposta = await fetchFn(urlDetalhes);
            if (!resposta || !resposta.ok) {
              throw new Error(`HTTP ${resposta?.status ?? "desconhecido"}`);
            }
            textoDetalhes = await resposta.text();
          } catch (falha) {
            const motivo = `Não foi possível carregar detalhes.md (${falha instanceof Error ? falha.message : String(falha)}).`;
            registrarAviso(logger, `objeto:${pacoteId}/${pastaObj}`, motivo);
            detalhesLidos += 1;
            if (totalObjetosParaLer > 0) {
              notificarProgresso(
                12 + (detalhesLidos / totalObjetosParaLer) * 43,
                `Carregando objetos (${detalhesLidos}/${totalObjetosParaLer})…`,
                detalhesLidos,
                totalObjetosParaLer,
              );
            }
            return { item: null, aviso: { pacoteId, itemId: pastaObj, motivo } };
          }

          const { item, erro } = parsearDetalhesObjetoMarkdown(
            textoDetalhes,
            pacoteId,
            pastaObj,
          );
          detalhesLidos += 1;
          if (totalObjetosParaLer > 0) {
            notificarProgresso(
              12 + (detalhesLidos / totalObjetosParaLer) * 43,
              `Carregando objetos (${detalhesLidos}/${totalObjetosParaLer})…`,
              detalhesLidos,
              totalObjetosParaLer,
            );
          }

          if (erro || !item) {
            const motivo = erro?.motivo || "Erro ao interpretar detalhes.md.";
            registrarAviso(logger, `objeto:${pacoteId}/${pastaObj}`, motivo);
            return { item: null, aviso: { pacoteId, itemId: pastaObj, motivo } };
          }

          return { item: { ...item, pastaObjeto: caminhoPastaObj }, aviso: null };
        }),
      );

      const itensPacote = [];
      for (const res of resultadosObjetos) {
        if (res.aviso) avisosCarregamento.push(res.aviso);
        if (res.item) itensPacote.push(res.item);
      }

      if (itensPacote.length === 0) return null;
      return {
        pacote: {
          id: pacoteId,
          titulo: String(indicePacote.titulo ?? entrada.titulo ?? pacoteId).trim(),
          pastaSvg: pastaPacote,
          pastaImagens: pastaPacote,
        },
        itens: itensPacote,
      };
    }),
  );

  const entradasPacotes = pacotesLidos.filter(Boolean);

  // 3. Pré-carrega todos os SVGs em paralelo antes de validar
  const caminhosSvgs = [];
  for (const { pacote, itens } of entradasPacotes) {
    for (const item of itens) {
      const svgBruto = String(item?.svg ?? "").trim();
      const baseSvg = item?.pastaObjeto || pacote.pastaSvg;
      const caminhoSvg = unirCaminhoRelativo(baseSvg, svgBruto);
      if (svgBruto && caminhoRelativoSeguro(caminhoSvg)) {
        caminhosSvgs.push(caminhoSvg);
      }
    }
  }

  const svgsBrutos = new Map();
  const errosSvg = new Map();
  let svgsVerificados = 0;
  const totalSvgs = caminhosSvgs.length;

  await Promise.all(
    caminhosSvgs.map(async (caminhoSvg) => {
      const urlSvg = resolverUrlRelativa(baseUrl, caminhoSvg);
      try {
        const resposta = await fetchFn(urlSvg);
        if (!resposta || !resposta.ok) {
          errosSvg.set(
            caminhoSvg,
            `Desenho SVG inacessível (${caminhoSvg}, HTTP ${resposta?.status ?? "erro"}).`,
          );
        } else {
          svgsBrutos.set(caminhoSvg, await resposta.text());
        }
      } catch (falha) {
        errosSvg.set(
          caminhoSvg,
          `Erro ao ler desenho SVG (${caminhoSvg}): ${falha instanceof Error ? falha.message : String(falha)}.`,
        );
      } finally {
        svgsVerificados += 1;
        if (totalSvgs > 0) {
          notificarProgresso(
            55 + (svgsVerificados / totalSvgs) * 43,
            `Verificando desenhos (${svgsVerificados}/${totalSvgs})…`,
            svgsVerificados,
            totalSvgs,
          );
        }
      }
    }),
  );

  return { entradasPacotes, avisosCarregamento, svgsBrutos, errosSvg };
}

export async function carregarColecao(opcoes = {}) {
  const {
    baseUrl = "./pacotes",
    fetchFn = globalThis.fetch,
    logger = console,
    verificarImagens = false,
    aoProgresso = null,
    usarCatalogo = true,
  } = opcoes;

  let ultimoPercentual = 0;
  function notificarProgresso(percentual, mensagem, atual = null, total = null) {
    if (typeof aoProgresso !== "function") return;
    const limitado = Math.max(ultimoPercentual, Math.min(100, Math.round(percentual)));
    ultimoPercentual = limitado;
    try {
      aoProgresso({ percentual: limitado, mensagem, atual, total });
    } catch {
      // Falha no callback visual não interrompe o carregamento
    }
  }

  if (typeof fetchFn !== "function") {
    const erro = "Função de carregamento indisponível neste ambiente.";
    registrarAviso(logger, "erro-inicial", erro);
    return { ok: false, colecao: [], pacotes: [], svgsEmMemoria: new Map(), descartados: [], avisos: [], erro };
  }

  notificarProgresso(8, "Lendo catálogo de coleções…");

  let carregado = null;
  if (usarCatalogo) {
    carregado = await tentarCarregarPorCatalogo({
      baseUrl,
      fetchFn,
      logger,
      notificarProgresso,
    });
  }

  if (!carregado) {
    carregado = await carregarPorPastasEmParalelo({
      baseUrl,
      fetchFn,
      logger,
      notificarProgresso,
    });
    if (carregado.erroFatal) {
      return carregado.erroFatal;
    }
  }

  const {
    entradasPacotes,
    avisosCarregamento,
    svgsBrutos,
    errosSvg = new Map(),
  } = carregado;

  const verificarSvg = async (caminhoSvg) => {
    if (svgsBrutos.has(caminhoSvg)) {
      return { ok: true, conteudo: svgsBrutos.get(caminhoSvg) };
    }
    if (errosSvg.has(caminhoSvg)) {
      return { ok: false, motivo: errosSvg.get(caminhoSvg) };
    }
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
      svgsBrutos.set(caminhoSvg, conteudo);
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
  const svgsEmMemoria = new Map();
  const colecaoResolvida = validacao.colecao.map((objeto) => {
    const urlSvgResolvida = resolverUrlRelativa(baseUrl, objeto.caminhoSvg);
    const textoSvg = svgsBrutos.get(objeto.caminhoSvg);
    if (typeof textoSvg === "string") {
      svgsEmMemoria.set(urlSvgResolvida, textoSvg);
    }
    return {
      ...objeto,
      caminhoSvg: urlSvgResolvida,
      imagemReal: objeto.imagemReal
        ? resolverUrlRelativa(baseUrl, objeto.imagemReal)
        : null,
      imagensReais: (objeto.imagensReais || []).map((img) =>
        resolverUrlRelativa(baseUrl, img),
      ),
    };
  });

  if (colecaoResolvida.length === 0) {
    return {
      ok: false,
      colecao: [],
      pacotes: [],
      svgsEmMemoria,
      descartados: validacao.descartados,
      avisos: todosAvisos,
      erro: "Nenhum objeto válido pôde ser carregado da coleção.",
    };
  }

  const pacotesDisponiveis = entradasPacotes
    .map(({ pacote }) => ({
      id: pacote.id,
      titulo: pacote.titulo,
      quantidade: colecaoResolvida.filter((o) => o.pacoteId === pacote.id).length,
    }))
    .filter((p) => p.quantidade > 0);

  notificarProgresso(100, "Coleção pronta!", colecaoResolvida.length, colecaoResolvida.length);

  return {
    ok: true,
    colecao: colecaoResolvida,
    pacotes: pacotesDisponiveis,
    svgsEmMemoria,
    descartados: validacao.descartados,
    avisos: todosAvisos,
    erro: null,
  };
}

export function filtrarColecaoPorPacotes(colecao, idsPacotesSelecionados) {
  const selecionados = Array.isArray(idsPacotesSelecionados)
    ? idsPacotesSelecionados.filter((id) => typeof id === "string" && id.trim().length > 0)
    : [];

  if (selecionados.length === 0) {
    return {
      ok: false,
      objetos: [],
      erro: "Escolha pelo menos um pacote para começar a partida.",
    };
  }

  const conjunto = new Set(selecionados);
  const objetos = (Array.isArray(colecao) ? colecao : []).filter((obj) =>
    conjunto.has(obj?.pacoteId),
  );

  if (objetos.length === 0) {
    return {
      ok: false,
      objetos: [],
      erro: "Nenhum objeto válido foi encontrado nos pacotes selecionados.",
    };
  }

  return {
    ok: true,
    objetos,
    erro: null,
  };
}
