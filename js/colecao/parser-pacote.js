const MAPA_CHAVES = {
  id: "id",
  altura_cm: "altura_cm",
  alturacm: "altura_cm",
  altura: "altura_cm",
  ano: "ano",
  ano_invencao: "ano",
  descricao: "descricao",
  contexto: "contexto",
  contexto_historico: "contexto",
  fonte: "fonte",
  fonte_altura: "fonte",
  svg: "svg",
  arquivo_svg: "svg",
  imagem: "imagem",
  imagem_real: "imagem",
  imagens: "imagens",
  credito_imagem: "credito_imagem",
  credito: "credito_imagem",
};

function normalizarTextoChave(chave) {
  return String(chave ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

export function gerarIdObjeto(nome) {
  return String(nome ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parsearAlturaCm(valor) {
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  }

  const texto = String(valor ?? "").trim();
  if (!texto) {
    return null;
  }

  if (!/^\d+(?:[.,]\d+)?$/.test(texto)) {
    return null;
  }

  const numero = Number(texto.replace(",", "."));
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

function extrairCampos(linhas) {
  const campos = {};
  let ultimaChave = null;

  for (const linha of linhas) {
    const campoMatch = linha.match(/^\s*[-*]\s+([^:]+):\s*(.*)$/);
    if (campoMatch) {
      const chaveNormalizada = normalizarTextoChave(campoMatch[1]);
      const chaveCanonica = MAPA_CHAVES[chaveNormalizada];
      if (chaveCanonica) {
        campos[chaveCanonica] = campoMatch[2].trim();
        ultimaChave = chaveCanonica;
      } else {
        ultimaChave = null;
      }
      continue;
    }

    if (ultimaChave && /^\s{2,}\S/.test(linha)) {
      const trecho = linha.trim();
      campos[ultimaChave] = campos[ultimaChave]
        ? `${campos[ultimaChave]} ${trecho}`
        : trecho;
    }
  }

  return campos;
}

function montarObjetoBruto({ nome, campos, pacoteId, idPadrao = "", svgPadrao = "" }) {
  return {
    pacoteId,
    id: campos.id || idPadrao || gerarIdObjeto(nome),
    nome,
    alturaCmBruta: campos.altura_cm ?? "",
    alturaCm: parsearAlturaCm(campos.altura_cm),
    ano: campos.ano ?? "",
    descricao: campos.descricao ?? "",
    contexto: campos.contexto ?? "",
    fonte: campos.fonte ?? "",
    svg: campos.svg || svgPadrao,
    imagem: campos.imagem ?? "",
    imagens: String(campos.imagens ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    creditoImagem: campos.credito_imagem ?? "",
  };
}

export function parsearDetalhesObjetoMarkdown(
  textoMarkdown,
  pacoteId = "desconhecido",
  pastaObjetoId = "",
) {
  if (typeof textoMarkdown !== "string" || !textoMarkdown.trim()) {
    return {
      item: null,
      erro: {
        pacoteId,
        itemId: pastaObjetoId || null,
        motivo: "Arquivo detalhes.md vazio ou ilegível.",
      },
    };
  }

  const linhas = textoMarkdown.replace(/\r\n?/g, "\n").split("\n");
  let indiceTitulo = -1;
  let nome = "";

  for (let i = 0; i < linhas.length; i++) {
    const match = linhas[i].match(/^#{1,2}\s+(.+?)\s*$/);
    if (match) {
      indiceTitulo = i;
      nome = match[1].trim();
      break;
    }
  }

  if (indiceTitulo < 0 || !nome) {
    return {
      item: null,
      erro: {
        pacoteId,
        itemId: pastaObjetoId || null,
        motivo: "Arquivo detalhes.md sem título de objeto (esperado '# Nome').",
      },
    };
  }

  const campos = extrairCampos(linhas.slice(indiceTitulo + 1));
  const item = montarObjetoBruto({
    nome,
    campos,
    pacoteId,
    idPadrao: pastaObjetoId,
    svgPadrao: "contorno.svg",
  });

  return { item, erro: null };
}

export function parsearPacoteMarkdown(textoMarkdown, pacoteId = "desconhecido") {
  if (typeof textoMarkdown !== "string" || !textoMarkdown.trim()) {
    return {
      itens: [],
      erros: [
        {
          pacoteId,
          itemId: null,
          motivo: "Arquivo do pacote vazio ou ilegível.",
        },
      ],
    };
  }

  const linhas = textoMarkdown.replace(/\r\n?/g, "\n").split("\n");
  const itens = [];
  const erros = [];

  let atual = null;

  function finalizarAtual() {
    if (!atual) {
      return;
    }
    const campos = extrairCampos(atual.linhas);
    itens.push(
      montarObjetoBruto({
        nome: atual.nome,
        campos,
        pacoteId,
      }),
    );
  }

  for (const linha of linhas) {
    const tituloMatch = linha.match(/^##\s+(.+?)\s*$/);
    if (tituloMatch) {
      finalizarAtual();
      atual = { nome: tituloMatch[1].trim(), linhas: [] };
      continue;
    }

    if (atual) {
      atual.linhas.push(linha);
    }
  }

  finalizarAtual();

  if (itens.length === 0) {
    erros.push({
      pacoteId,
      itemId: null,
      motivo: "Nenhum objeto encontrado no arquivo do pacote (esperado formato '## Nome').",
    });
  }

  return { itens, erros };
}
