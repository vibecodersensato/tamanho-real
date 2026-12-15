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
  let ultimaChave = null;

  function finalizarAtual() {
    if (!atual) {
      return;
    }

    const idDerivado = atual.campos.id || gerarIdObjeto(atual.nome);
    itens.push({
      pacoteId,
      id: idDerivado,
      nome: atual.nome,
      alturaCmBruta: atual.campos.altura_cm ?? "",
      alturaCm: parsearAlturaCm(atual.campos.altura_cm),
      ano: atual.campos.ano ?? "",
      descricao: atual.campos.descricao ?? "",
      contexto: atual.campos.contexto ?? "",
      fonte: atual.campos.fonte ?? "",
      svg: atual.campos.svg ?? "",
      imagem: atual.campos.imagem ?? "",
      creditoImagem: atual.campos.credito_imagem ?? "",
    });
  }

  for (const linha of linhas) {
    const tituloMatch = linha.match(/^##\s+(.+?)\s*$/);
    if (tituloMatch) {
      finalizarAtual();
      atual = {
        nome: tituloMatch[1].trim(),
        campos: {},
      };
      ultimaChave = null;
      continue;
    }

    if (!atual) {
      continue;
    }

    const campoMatch = linha.match(/^\s*[-*]\s+([^:]+):\s*(.*)$/);
    if (campoMatch) {
      const chaveNormalizada = normalizarTextoChave(campoMatch[1]);
      const chaveCanonica = MAPA_CHAVES[chaveNormalizada];
      if (chaveCanonica) {
        atual.campos[chaveCanonica] = campoMatch[2].trim();
        ultimaChave = chaveCanonica;
      } else {
        ultimaChave = null;
      }
      continue;
    }

    if (ultimaChave && /^\s{2,}\S/.test(linha)) {
      const trecho = linha.trim();
      atual.campos[ultimaChave] = atual.campos[ultimaChave]
        ? `${atual.campos[ultimaChave]} ${trecho}`
        : trecho;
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
