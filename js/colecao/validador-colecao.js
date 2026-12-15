const EXTENSOES_IMAGEM = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

export function caminhoRelativoSeguro(caminho) {
  if (typeof caminho !== "string") {
    return false;
  }

  const limpo = caminho.trim();
  if (!limpo) {
    return false;
  }

  if (
    limpo.startsWith("/") ||
    limpo.startsWith("\\") ||
    limpo.includes("\\") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(limpo)
  ) {
    return false;
  }

  const segmentos = limpo.split("/");
  return segmentos.every(
    (seg) => seg.length > 0 && seg !== "." && seg !== "..",
  );
}

export function unirCaminhoRelativo(...partes) {
  return partes
    .filter((parte) => typeof parte === "string" && parte.trim().length > 0)
    .map((parte) => parte.trim().replace(/^\/+|\/+$/g, ""))
    .join("/");
}

export function svgConteudoSeguro(conteudo) {
  if (typeof conteudo !== "string") {
    return false;
  }

  const texto = conteudo.trim();
  if (!/<svg[\s>]/i.test(texto) || !/<\/svg>/i.test(texto)) {
    return false;
  }

  if (/<script[\s>]/i.test(texto)) {
    return false;
  }

  if (/\son[a-z]+\s*=/i.test(texto)) {
    return false;
  }

  if (/javascript:/i.test(texto)) {
    return false;
  }

  return true;
}

export function anoValido(ano) {
  if (typeof ano === "number") {
    return Number.isInteger(ano) && ano !== 0;
  }

  const texto = String(ano ?? "").trim();
  if (!texto || texto.length > 30) {
    return false;
  }

  return /\d/.test(texto);
}

function normalizarChaveComparacao(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function extensaoArquivo(caminho) {
  const ponto = caminho.lastIndexOf(".");
  return ponto >= 0 ? caminho.slice(ponto).toLowerCase() : "";
}

export async function validarColecao(entradasPacotes, opcoes = {}) {
  const { verificarSvg = null, verificarImagem = null } = opcoes;

  const colecao = [];
  const descartados = [];
  const avisos = [];
  const idsVistos = new Set();
  const nomesVistos = new Set();

  for (const entrada of entradasPacotes ?? []) {
    const pacote = entrada?.pacote ?? {
      id: "desconhecido",
      pastaSvg: "",
      pastaImagens: "",
    };
    const itens = Array.isArray(entrada?.itens) ? entrada.itens : [];

    for (const item of itens) {
      const itemId = item?.id || item?.nome || "sem-identificador";
      const nome = String(item?.nome ?? "").trim();
      const motivos = [];

      if (!nome) {
        motivos.push("nome ausente");
      }

      if (!item?.id || !/^[a-z0-9-]+$/.test(String(item.id))) {
        motivos.push("identificador inválido");
      }

      if (
        typeof item?.alturaCm !== "number" ||
        !Number.isFinite(item.alturaCm) ||
        item.alturaCm <= 0
      ) {
        motivos.push("altura positiva ausente ou inválida");
      }

      if (!anoValido(item?.ano)) {
        motivos.push("ano de invenção ausente ou inválido");
      }

      if (!String(item?.descricao ?? "").trim()) {
        motivos.push("descrição ausente");
      }

      if (!String(item?.contexto ?? "").trim()) {
        motivos.push("contexto histórico ausente");
      }

      if (!String(item?.fonte ?? "").trim()) {
        motivos.push("fonte da altura ausente");
      }

      const svgBruto = String(item?.svg ?? "").trim();
      if (
        !svgBruto ||
        !caminhoRelativoSeguro(svgBruto) ||
        extensaoArquivo(svgBruto) !== ".svg"
      ) {
        motivos.push("desenho SVG ausente ou com caminho inválido");
      }

      if (motivos.length > 0) {
        descartados.push({
          pacoteId: pacote.id,
          itemId,
          nome,
          motivo: `Campos obrigatórios inválidos: ${motivos.join(", ")}.`,
        });
        continue;
      }

      const nomeNormalizado = normalizarChaveComparacao(nome);
      if (idsVistos.has(item.id) || nomesVistos.has(nomeNormalizado)) {
        descartados.push({
          pacoteId: pacote.id,
          itemId: item.id,
          nome,
          motivo: "Objeto duplicado (identificador ou nome já carregado anteriormente).",
        });
        continue;
      }

      const baseSvg = item?.pastaObjeto || pacote.pastaSvg;
      const caminhoSvg = unirCaminhoRelativo(baseSvg, svgBruto);
      if (!caminhoRelativoSeguro(caminhoSvg)) {
        descartados.push({
          pacoteId: pacote.id,
          itemId: item.id,
          nome,
          motivo: "Caminho do arquivo SVG fora dos limites relativos permitidos.",
        });
        continue;
      }

      if (typeof verificarSvg === "function") {
        const checagemSvg = await verificarSvg(caminhoSvg);
        if (!checagemSvg?.ok) {
          descartados.push({
            pacoteId: pacote.id,
            itemId: item.id,
            nome,
            motivo:
              checagemSvg?.motivo || `Desenho SVG inacessível (${caminhoSvg}).`,
          });
          continue;
        }
        if (
          typeof checagemSvg.conteudo === "string" &&
          !svgConteudoSeguro(checagemSvg.conteudo)
        ) {
          descartados.push({
            pacoteId: pacote.id,
            itemId: item.id,
            nome,
            motivo: `Arquivo SVG inválido ou inseguro (${caminhoSvg}).`,
          });
          continue;
        }
      }

      let imagemReal = null;
      const imagemBruta = String(item?.imagem ?? "").trim();
      if (imagemBruta) {
        if (
          !caminhoRelativoSeguro(imagemBruta) ||
          !EXTENSOES_IMAGEM.has(extensaoArquivo(imagemBruta))
        ) {
          avisos.push({
            pacoteId: pacote.id,
            itemId: item.id,
            nome,
            motivo: `Imagem opcional ignorada por caminho ou extensão inválida (${imagemBruta}).`,
          });
        } else {
          const baseImagem = item?.pastaObjeto || pacote.pastaImagens;
          const caminhoImagem = unirCaminhoRelativo(baseImagem, imagemBruta);
          if (!caminhoRelativoSeguro(caminhoImagem)) {
            avisos.push({
              pacoteId: pacote.id,
              itemId: item.id,
              nome,
              motivo: `Imagem opcional ignorada por caminho fora dos limites relativos (${caminhoImagem}).`,
            });
          } else if (typeof verificarImagem === "function") {
            const checagemImg = await verificarImagem(caminhoImagem);
            if (checagemImg?.ok) {
              imagemReal = caminhoImagem;
            } else {
              avisos.push({
                pacoteId: pacote.id,
                itemId: item.id,
                nome,
                motivo:
                  checagemImg?.motivo ||
                  `Imagem opcional inacessível (${caminhoImagem}); objeto mantido sem foto.`,
              });
            }
          } else {
            imagemReal = caminhoImagem;
          }
        }
      }

      const imagensReais = [];
      if (imagemReal) {
        imagensReais.push(imagemReal);
      }

      const listaExtra = Array.isArray(item?.imagens) ? item.imagens : [];
      const baseImagemExtra = item?.pastaObjeto || pacote.pastaImagens;
      for (const extraBruta of listaExtra) {
        const limpa = String(extraBruta ?? "").trim();
        if (
          !limpa ||
          !caminhoRelativoSeguro(limpa) ||
          !EXTENSOES_IMAGEM.has(extensaoArquivo(limpa))
        ) {
          continue;
        }
        const caminhoExtra = unirCaminhoRelativo(baseImagemExtra, limpa);
        if (!caminhoRelativoSeguro(caminhoExtra) || imagensReais.includes(caminhoExtra)) {
          continue;
        }
        if (typeof verificarImagem === "function") {
          const checagemExtra = await verificarImagem(caminhoExtra);
          if (checagemExtra?.ok) {
            imagensReais.push(caminhoExtra);
          }
        } else {
          imagensReais.push(caminhoExtra);
        }
      }

      idsVistos.add(item.id);
      nomesVistos.add(nomeNormalizado);

      colecao.push({
        id: item.id,
        pacoteId: pacote.id,
        nome,
        alturaCm: item.alturaCm,
        ano: String(item.ano).trim(),
        descricao: String(item.descricao).trim(),
        contexto: String(item.contexto).trim(),
        fonte: String(item.fonte).trim(),
        caminhoSvg,
        imagemReal,
        imagensReais,
        creditoImagem: imagemReal ? String(item.creditoImagem ?? "").trim() : "",
      });
    }
  }

  return { colecao, descartados, avisos };
}
