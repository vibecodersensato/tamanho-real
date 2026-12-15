export const CHAVE_INSTRUCOES = "tamanho_real_instrucoes_vistas_v1";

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
