export const CHAVE_RANKING = "tamanho_real_ranking_v1";
export const MAX_POSICOES_RANKING = 10;

const REGEX_APELIDO = /^\p{L}{1,10}$/u;

export function validarApelido(texto) {
  const bruto = String(texto ?? "");
  if (bruto.trim().length === 0) {
    return {
      ok: false,
      valor: "",
      vazio: true,
      motivo: "Informe um apelido para entrar no ranking.",
    };
  }

  if (!REGEX_APELIDO.test(bruto)) {
    return {
      ok: false,
      valor: "",
      vazio: false,
      motivo:
        "Use de 1 a 10 letras (com ou sem acento), sem espaços, números ou símbolos.",
    };
  }

  return {
    ok: true,
    valor: bruto,
    vazio: false,
    motivo: null,
  };
}

export function ordenarRanking(lista) {
  return [...(Array.isArray(lista) ? lista : [])]
    .sort((a, b) => {
      if (a.pontuacao !== b.pontuacao) {
        return a.pontuacao - b.pontuacao;
      }
      return (a.ordemChegada ?? 0) - (b.ordemChegada ?? 0);
    })
    .slice(0, MAX_POSICOES_RANKING);
}

export function qualificaParaRanking(pontuacaoTotal, listaAtual) {
  const pontos = Number(pontuacaoTotal);
  if (!Number.isFinite(pontos) || pontos < 0) {
    return false;
  }

  const ordenada = ordenarRanking(listaAtual);
  if (ordenada.length < MAX_POSICOES_RANKING) {
    return true;
  }

  // Empate exato com a 10ª vaga já ocupada não entra (quem chegou primeiro mantém a vaga)
  const decimo = ordenada[MAX_POSICOES_RANKING - 1];
  return pontos < decimo.pontuacao;
}

export function inserirNoRanking(listaAtual, novoRegistro) {
  const validacao = validarApelido(novoRegistro?.apelido);
  if (!validacao.ok) {
    throw new Error(validacao.motivo);
  }

  const pontuacao = Math.round((Number(novoRegistro.pontuacao) + Number.EPSILON) * 10) / 10;
  const dataIso =
    typeof novoRegistro.dataIso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(novoRegistro.dataIso)
      ? novoRegistro.dataIso
      : new Date().toISOString().slice(0, 10);
  const ordemChegada = Number.isFinite(novoRegistro.ordemChegada)
    ? novoRegistro.ordemChegada
    : Date.now();

  const item = {
    apelido: validacao.valor,
    pontuacao,
    dataIso,
    ordemChegada,
  };

  const ordenada = ordenarRanking([...(Array.isArray(listaAtual) ? listaAtual : []), item]);
  const indice = ordenada.findIndex((r) => r === item);

  return {
    lista: ordenada,
    posicao: indice >= 0 ? indice + 1 : null,
  };
}

export function formatarDataBr(dataIso) {
  const match = String(dataIso ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return String(dataIso ?? "");
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function registroValido(item) {
  return (
    item &&
    typeof item === "object" &&
    validarApelido(item.apelido).ok &&
    typeof item.pontuacao === "number" &&
    Number.isFinite(item.pontuacao) &&
    item.pontuacao >= 0 &&
    typeof item.dataIso === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.dataIso)
  );
}

export function lerRankingLocal(storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.getItem !== "function") {
    return {
      ok: false,
      lista: [],
      corrompido: false,
      erro: "O armazenamento local não está disponível neste navegador.",
    };
  }

  try {
    const bruto = storage.getItem(CHAVE_RANKING);
    if (bruto === null || bruto === "") {
      return { ok: true, lista: [], corrompido: false, erro: null };
    }

    const dados = JSON.parse(bruto);
    if (!Array.isArray(dados) || !dados.every(registroValido)) {
      logger?.warn?.("[ranking] Dados salvos no armazenamento local estão em formato inválido.");
      return {
        ok: false,
        lista: [],
        corrompido: true,
        erro: "Não foi possível ler o ranking salvo neste aparelho; os dados existentes foram preservados.",
      };
    }

    return {
      ok: true,
      lista: ordenarRanking(dados),
      corrompido: false,
      erro: null,
    };
  } catch (falha) {
    logger?.warn?.(
      `[ranking] Falha ao ler o armazenamento local: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return {
      ok: false,
      lista: [],
      corrompido: true,
      erro: "Não foi possível ler o ranking salvo neste aparelho; os dados existentes foram preservados.",
    };
  }
}

export function salvarRankingLocal(
  lista,
  {
    storage = globalThis.localStorage,
    logger = console,
    bloqueadoPorCorrupcao = false,
  } = {},
) {
  if (bloqueadoPorCorrupcao) {
    return {
      ok: false,
      erro: "O ranking anterior não pôde ser lido, por isso não foi sobrescrito. Esta pontuação não será lembrada.",
    };
  }

  if (!storage || typeof storage.setItem !== "function") {
    return {
      ok: false,
      erro: "Não foi possível salvar o ranking neste aparelho; sua pontuação não será lembrada.",
    };
  }

  try {
    storage.setItem(CHAVE_RANKING, JSON.stringify(ordenarRanking(lista)));
    return { ok: true, erro: null };
  } catch (falha) {
    logger?.warn?.(
      `[ranking] Falha ao gravar no armazenamento local: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return {
      ok: false,
      erro: "Não foi possível salvar o ranking neste aparelho; sua pontuação não será lembrada.",
    };
  }
}
