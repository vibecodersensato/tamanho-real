import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CHAVE_RANKING,
  formatarDataBr,
  inserirNoRanking,
  lerRankingLocal,
  qualificaParaRanking,
  salvarRankingLocal,
  validarApelido,
} from "../js/armazenamento/ranking.js";
import {
  CHAVE_PARTIDA,
  instrucoesJaVistas,
  lerTemaPreferido,
  limparPartidaEmAndamento,
  marcarInstrucoesVistas,
  proximoTema,
  resolverTemaEfetivo,
  restaurarPartidaEmAndamento,
  salvarPartidaEmAndamento,
  salvarSomAtivo,
  salvarTemaPreferido,
  somEstaAtivo,
} from "../js/armazenamento/preferencias.js";

function criarStorageMemoria(inicial = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    mapa,
    getItem(k) {
      return mapa.has(k) ? mapa.get(k) : null;
    },
    setItem(k, v) {
      mapa.set(k, String(v));
    },
    removeItem(k) {
      mapa.delete(k);
    },
  };
}

describe("ranking", () => {
  it("valida apelidos de 1 a 10 letras com ou sem acento e recusa inválidos", () => {
    assert.equal(validarApelido("Ana").ok, true);
    assert.equal(validarApelido("João").ok, true);
    assert.equal(validarApelido("Conceição").ok, true);

    const vazio = validarApelido("   ");
    assert.equal(vazio.ok, false);
    assert.equal(vazio.vazio, true);

    assert.equal(validarApelido("Ana Maria").ok, false);
    assert.equal(validarApelido("Ana123").ok, false);
    assert.equal(validarApelido("Ana!").ok, false);
    assert.equal(validarApelido("Abcdefghijk").ok, false);
  });

  it("ordena pelas 10 menores pontuações e desempata por ordem cronológica", () => {
    let lista = [];
    ({ lista } = inserirNoRanking(lista, {
      apelido: "Primeiro",
      pontuacao: 50.0,
      dataIso: "2026-12-10",
      ordemChegada: 100,
    }));
    ({ lista } = inserirNoRanking(lista, {
      apelido: "Segundo",
      pontuacao: 50.0,
      dataIso: "2026-12-11",
      ordemChegada: 200,
    }));
    const { lista: final, posicao } = inserirNoRanking(lista, {
      apelido: "Líder",
      pontuacao: 12.5,
      dataIso: "2026-12-15",
      ordemChegada: 300,
    });

    assert.equal(posicao, 1);
    assert.deepEqual(
      final.map((r) => r.apelido),
      ["Líder", "Primeiro", "Segundo"],
    );
    assert.equal(formatarDataBr("2026-12-15"), "15/12/2026");
  });

  it("não qualifica pontuação fora do top 10 nem empate exato com a 10ª vaga ocupada", () => {
    const top10 = Array.from({ length: 10 }, (_, i) => ({
      apelido: "Jogador",
      pontuacao: (i + 1) * 10,
      dataIso: "2026-12-15",
      ordemChegada: i + 1,
    }));

    assert.equal(qualificaParaRanking(99.9, top10), true);
    assert.equal(qualificaParaRanking(100.0, top10), false);
    assert.equal(qualificaParaRanking(150.0, top10), false);
  });

  it("preserva dados corrompidos no armazenamento sem sobrescrever por erro interno", () => {
    const storage = criarStorageMemoria({
      [CHAVE_RANKING]: "{json-quebrado",
    });
    const avisos = [];
    const logger = { warn: (m) => avisos.push(m) };

    const leitura = lerRankingLocal(storage, logger);
    assert.equal(leitura.ok, false);
    assert.equal(leitura.corrompido, true);
    assert.equal(storage.getItem(CHAVE_RANKING), "{json-quebrado");
    assert.ok(avisos.length >= 1);

    const gravacao = salvarRankingLocal([], {
      storage,
      logger,
      bloqueadoPorCorrupcao: leitura.corrompido,
    });
    assert.equal(gravacao.ok, false);
    assert.equal(storage.getItem(CHAVE_RANKING), "{json-quebrado");
  });

  it("avisa claramente quando o armazenamento local bloqueia a gravação", () => {
    const storageBloqueado = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    const avisos = [];
    const res = salvarRankingLocal(
      [{ apelido: "Ana", pontuacao: 20, dataIso: "2026-12-15", ordemChegada: 1 }],
      { storage: storageBloqueado, logger: { warn: (m) => avisos.push(m) } },
    );

    assert.equal(res.ok, false);
    assert.match(res.erro, /não será lembrada/i);
    assert.ok(avisos.length >= 1);
  });
});

describe("preferencias", () => {
  it("lembra que as instruções foram vistas e tolera falha do armazenamento sem travar", () => {
    const storage = criarStorageMemoria();
    assert.equal(instrucoesJaVistas(storage), false);
    assert.equal(marcarInstrucoesVistas(storage).ok, true);
    assert.equal(instrucoesJaVistas(storage), true);

    const storageQuebrado = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
    };
    const logger = { warn() {} };
    assert.equal(instrucoesJaVistas(storageQuebrado, logger), false);
    assert.equal(marcarInstrucoesVistas(storageQuebrado, logger).ok, false);
  });

  it("salva preferência de som ligado por padrão e tolera falha do armazenamento", () => {
    const storage = criarStorageMemoria();
    assert.equal(somEstaAtivo(storage), true);
    assert.equal(salvarSomAtivo(false, storage).ok, true);
    assert.equal(somEstaAtivo(storage), false);
    assert.equal(salvarSomAtivo(true, storage).ok, true);
    assert.equal(somEstaAtivo(storage), true);

    const storageQuebrado = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
    };
    const logger = { warn() {} };
    assert.equal(somEstaAtivo(storageQuebrado, logger), true);
    assert.equal(salvarSomAtivo(false, storageQuebrado, logger).ok, false);
  });

  it("persiste preferência de tema com modo automático seguindo o sistema operacional", () => {
    const storage = criarStorageMemoria();
    assert.equal(lerTemaPreferido(storage), "auto");
    assert.equal(resolverTemaEfetivo("auto", false), "claro");
    assert.equal(resolverTemaEfetivo("auto", true), "escuro");
    assert.equal(resolverTemaEfetivo("claro", true), "claro");
    assert.equal(resolverTemaEfetivo("escuro", false), "escuro");

    assert.equal(proximoTema("auto"), "claro");
    assert.equal(proximoTema("claro"), "escuro");
    assert.equal(proximoTema("escuro"), "auto");

    assert.equal(salvarTemaPreferido("escuro", storage).ok, true);
    assert.equal(lerTemaPreferido(storage), "escuro");
  });

  it("salva e restaura o andamento da partida atual e descarta estado inválido ou incompatível", () => {
    const storage = criarStorageMemoria();
    const colecao = [
      { id: "eniac", nome: "ENIAC", alturaCm: 240 },
      { id: "cray-1", nome: "Cray-1", alturaCm: 195 },
    ];

    const estadoSalvo = {
      indiceRodada: 0,
      revelado: true,
      posicaoRegua: 0.42,
      pontuacaoTotal: 15.2,
      rodadas: [
        {
          referencia: colecao[0],
          alvo: colecao[1],
          palpiteCm: 224.6,
          diferencaPercentual: 15.2,
          pontuacao: 15.2,
          acertouExato: false,
          atingiuTeto: false,
        },
      ],
    };

    assert.equal(salvarPartidaEmAndamento(estadoSalvo, storage).ok, true);
    const restaurada = restaurarPartidaEmAndamento(colecao, storage);
    assert.ok(restaurada);
    assert.equal(restaurada.indiceRodada, 0);
    assert.equal(restaurada.revelado, true);
    assert.equal(restaurada.posicaoRegua, 0.42);
    assert.equal(restaurada.pontuacaoTotal, 15.2);
    assert.equal(restaurada.rodadas[0].referencia.id, "eniac");
    assert.equal(restaurada.rodadas[0].alvo.id, "cray-1");

    // Se algum objeto salvo não existir mais na coleção, retorna null sem travar
    assert.equal(restaurarPartidaEmAndamento([colecao[0]], storage), null);

    // JSON corrompido não trava
    storage.setItem(CHAVE_PARTIDA, "{quebrado");
    assert.equal(restaurarPartidaEmAndamento(colecao, storage, { warn() {} }), null);

    // Limpeza remove a chave
    assert.equal(limparPartidaEmAndamento(storage).ok, true);
    assert.equal(storage.getItem(CHAVE_PARTIDA), null);
  });
});
