const REGEX_ANO_AC = /\b(\d{1,4})\s*a\.?\s*C\.?/i;
const REGEX_ANO_DIGITOS = /\b(\d{3,4})\b/;

export function extrairAnoNumerico(textoAno) {
  if (typeof textoAno === "number" && Number.isInteger(textoAno) && textoAno >= -5000 && textoAno <= 9999) {
    return textoAno;
  }
  if (typeof textoAno !== "string") {
    return null;
  }
  const matchAc = textoAno.match(REGEX_ANO_AC);
  if (matchAc) {
    const valor = Number.parseInt(matchAc[1], 10);
    return Number.isFinite(valor) ? -Math.abs(valor) : null;
  }
  const match = textoAno.match(REGEX_ANO_DIGITOS);
  if (!match) {
    return null;
  }
  const valor = Number.parseInt(match[1], 10);
  return Number.isFinite(valor) ? valor : null;
}

function formatarAnoResumo(ano) {
  return ano < 0 ? `${Math.abs(ano)} a.C.` : String(ano);
}

export function selecionarPreviasPacote(objetos, limite = 4) {
  if (!Array.isArray(objetos) || objetos.length === 0 || limite <= 0) {
    return [];
  }

  const comSvg = objetos.filter((item) => item && typeof item.caminhoSvg === "string" && item.caminhoSvg.trim() !== "");
  if (comSvg.length === 0) {
    return [];
  }

  const ordenados = [...comSvg].sort((a, b) => {
    const altA = Number.isFinite(a.alturaCm) ? a.alturaCm : 0;
    const altB = Number.isFinite(b.alturaCm) ? b.alturaCm : 0;
    if (altA !== altB) return altA - altB;
    return String(a.id ?? "").localeCompare(String(b.id ?? ""));
  });

  if (ordenados.length <= limite) {
    return ordenados.map((item) => ({
      id: item.id,
      nome: item.nome,
      caminhoSvg: item.caminhoSvg,
      alturaCm: item.alturaCm,
    }));
  }

  const selecionados = [];
  const usados = new Set();
  const ultimo = ordenados.length - 1;

  for (let i = 0; i < limite; i += 1) {
    const indice = Math.round((i * ultimo) / (limite - 1));
    if (!usados.has(indice)) {
      usados.add(indice);
      const item = ordenados[indice];
      selecionados.push({
        id: item.id,
        nome: item.nome,
        caminhoSvg: item.caminhoSvg,
        alturaCm: item.alturaCm,
      });
    }
  }

  return selecionados;
}

export function construirResumoPacotes(pacotes, colecao, opcoes = {}) {
  const { limitePrevias = 4 } = opcoes;
  if (!Array.isArray(pacotes) || pacotes.length === 0) {
    return [];
  }

  const itensPorPacote = new Map();
  if (Array.isArray(colecao)) {
    for (const item of colecao) {
      if (!item || !item.pacoteId) continue;
      if (!itensPorPacote.has(item.pacoteId)) {
        itensPorPacote.set(item.pacoteId, []);
      }
      itensPorPacote.get(item.pacoteId).push(item);
    }
  }

  return pacotes.map((pacote) => {
    const itens = itensPorPacote.get(pacote.id) ?? [];
    const anos = itens
      .map((item) => extrairAnoNumerico(item.ano))
      .filter((ano) => ano !== null);

    const anoMin = anos.length > 0 ? Math.min(...anos) : null;
    const anoMax = anos.length > 0 ? Math.max(...anos) : null;
    let faixaAnos = null;
    if (anoMin !== null && anoMax !== null) {
      faixaAnos =
        anoMin === anoMax
          ? formatarAnoResumo(anoMin)
          : `${formatarAnoResumo(anoMin)}–${formatarAnoResumo(anoMax)}`;
    }

    return {
      id: pacote.id,
      titulo: pacote.titulo || pacote.id,
      quantidadeObjetos: itens.length,
      anoMin,
      anoMax,
      faixaAnos,
      previas: selecionarPreviasPacote(itens, limitePrevias),
    };
  });
}
