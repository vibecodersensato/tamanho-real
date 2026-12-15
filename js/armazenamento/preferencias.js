export const CHAVE_INSTRUCOES = "tamanho_real_instrucoes_vistas_v1";
export const CHAVE_SOM = "tamanho_real_som_ativo_v1";
export const CHAVE_TEMA = "tamanho_real_tema_v1";
export const CHAVE_PARTIDA = "tamanho_real_partida_v1";

export const TEMAS_VALIDOS = ["auto", "claro", "escuro"];

export function instrucoesJaVistas(storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.getItem !== "function") {
    return false;
  }

  try {
    return storage.getItem(CHAVE_INSTRUCOES) === "1";
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao ler estado das instruções: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return false;
  }
}

export function marcarInstrucoesVistas(storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false };
  }

  try {
    storage.setItem(CHAVE_INSTRUCOES, "1");
    return { ok: true };
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao salvar estado das instruções: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return { ok: false };
  }
}

export function somEstaAtivo(storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.getItem !== "function") {
    return true;
  }

  try {
    const valor = storage.getItem(CHAVE_SOM);
    if (valor === "0") {
      return false;
    }
    return true;
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao ler preferência de som: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return true;
  }
}

export function salvarSomAtivo(ativo, storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false };
  }

  try {
    storage.setItem(CHAVE_SOM, ativo ? "1" : "0");
    return { ok: true };
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao salvar preferência de som: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return { ok: false };
  }
}

export function lerTemaPreferido(storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.getItem !== "function") {
    return "auto";
  }

  try {
    const valor = storage.getItem(CHAVE_TEMA);
    return TEMAS_VALIDOS.includes(valor) ? valor : "auto";
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao ler tema preferido: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return "auto";
  }
}

export function salvarTemaPreferido(tema, storage = globalThis.localStorage, logger = console) {
  const normalizado = TEMAS_VALIDOS.includes(tema) ? tema : "auto";
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false };
  }

  try {
    storage.setItem(CHAVE_TEMA, normalizado);
    return { ok: true };
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao salvar tema preferido: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return { ok: false };
  }
}

export function resolverTemaEfetivo(temaPreferido, sistemaEscuro = false) {
  if (temaPreferido === "escuro") return "escuro";
  if (temaPreferido === "claro") return "claro";
  return sistemaEscuro ? "escuro" : "claro";
}

export function proximoTema(temaAtual) {
  if (temaAtual === "auto") return "claro";
  if (temaAtual === "claro") return "escuro";
  return "auto";
}

export function salvarPartidaEmAndamento(
  partida,
  storage = globalThis.localStorage,
  logger = console,
) {
  if (!storage || typeof storage.setItem !== "function" || !partida) {
    return { ok: false };
  }

  try {
    const payload = {
      indiceRodada: partida.indiceRodada,
      revelado: Boolean(partida.revelado),
      posicaoRegua: partida.posicaoRegua,
      pontuacaoTotal: partida.pontuacaoTotal,
      rodadas: (partida.rodadas || []).map((r) => ({
        refId: r.referencia?.id ?? null,
        alvoId: r.alvo?.id ?? null,
        palpiteCm: r.palpiteCm ?? null,
        diferencaPercentual: r.diferencaPercentual ?? null,
        pontuacao: r.pontuacao ?? null,
        acertouExato: Boolean(r.acertouExato),
        atingiuTeto: Boolean(r.atingiuTeto),
      })),
    };
    storage.setItem(CHAVE_PARTIDA, JSON.stringify(payload));
    return { ok: true };
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao salvar andamento da partida: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return { ok: false };
  }
}

export function limparPartidaEmAndamento(storage = globalThis.localStorage, logger = console) {
  if (!storage || typeof storage.removeItem !== "function") {
    return { ok: false };
  }

  try {
    storage.removeItem(CHAVE_PARTIDA);
    return { ok: true };
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Falha ao limpar andamento da partida: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return { ok: false };
  }
}

export function restaurarPartidaEmAndamento(
  colecao,
  storage = globalThis.localStorage,
  logger = console,
) {
  if (!storage || typeof storage.getItem !== "function" || !Array.isArray(colecao)) {
    return null;
  }

  try {
    const bruto = storage.getItem(CHAVE_PARTIDA);
    if (!bruto) return null;

    const dados = JSON.parse(bruto);
    if (!dados || !Array.isArray(dados.rodadas) || dados.rodadas.length === 0) {
      return null;
    }

    const porId = new Map(colecao.map((obj) => [obj.id, obj]));
    const rodadas = [];

    for (const item of dados.rodadas) {
      const referencia = porId.get(item?.refId);
      const alvo = porId.get(item?.alvoId);
      if (!referencia || !alvo) {
        return null;
      }
      rodadas.push({
        referencia,
        alvo,
        palpiteCm: typeof item.palpiteCm === "number" && Number.isFinite(item.palpiteCm) ? item.palpiteCm : null,
        diferencaPercentual:
          typeof item.diferencaPercentual === "number" && Number.isFinite(item.diferencaPercentual)
            ? item.diferencaPercentual
            : null,
        pontuacao: typeof item.pontuacao === "number" && Number.isFinite(item.pontuacao) ? item.pontuacao : null,
        acertouExato: Boolean(item.acertouExato),
        atingiuTeto: Boolean(item.atingiuTeto),
      });
    }

    const indiceRodada = Number.isInteger(dados.indiceRodada)
      ? Math.max(0, Math.min(rodadas.length - 1, dados.indiceRodada))
      : 0;
    const posicaoRegua =
      typeof dados.posicaoRegua === "number" && Number.isFinite(dados.posicaoRegua)
        ? Math.max(0, Math.min(1, dados.posicaoRegua))
        : 0.5;
    const pontuacaoTotal =
      typeof dados.pontuacaoTotal === "number" && Number.isFinite(dados.pontuacaoTotal) && dados.pontuacaoTotal >= 0
        ? dados.pontuacaoTotal
        : 0;
    const revelado = Boolean(dados.revelado) && rodadas[indiceRodada].palpiteCm !== null;

    return {
      rodadas,
      indiceRodada,
      posicaoRegua,
      pontuacaoTotal,
      revelado,
    };
  } catch (falha) {
    logger?.warn?.(
      `[preferencias] Estado de partida salvo inválido; iniciando nova partida: ${falha instanceof Error ? falha.message : String(falha)}`,
    );
    return null;
  }
}
