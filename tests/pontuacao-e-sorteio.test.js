import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  calcularPontuacaoPartida,
  calcularResultadoRodada,
} from "../js/jogo/pontuacao.js";
import {
  MAX_USO_COMO_ALVO,
  MAX_USO_TOTAL,
  parDentroDaRazao,
  sortearPartida,
} from "../js/jogo/sorteio.js";
import { carregarColecao } from "../js/colecao/carregador-colecao.js";

const DIR_APP = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");

describe("pontuacao", () => {
  it("calcula exatamente 25,0 pontos para palpite de 50 cm ou 30 cm sobre real de 40 cm", () => {
    const acima = calcularResultadoRodada(50, 40);
    assert.equal(acima.diferencaPercentual, 25);
    assert.equal(acima.pontuacao, 25);
    assert.equal(acima.acertouExato, false);
    assert.equal(acima.atingiuTeto, false);

    const abaixo = calcularResultadoRodada(30, 40);
    assert.equal(abaixo.diferencaPercentual, 25);
    assert.equal(abaixo.pontuacao, 25);
  });

  it("limita a pontuação da rodada ao teto de 100,0 quando o erro passa de 100%", () => {
    const res = calcularResultadoRodada(100, 40);
    assert.equal(res.diferencaPercentual, 150);
    assert.equal(res.pontuacao, 100);
    assert.equal(res.atingiuTeto, true);
    assert.equal(res.acertouExato, false);
  });

  it("calcula 0,0 pontos e marca acerto exato quando palpite é igual à altura real", () => {
    const res = calcularResultadoRodada(40, 40);
    assert.equal(res.diferencaPercentual, 0);
    assert.equal(res.pontuacao, 0);
    assert.equal(res.acertouExato, true);
    assert.equal(res.atingiuTeto, false);
  });

  it("soma exatamente as 10 rodadas da partida com 1 casa decimal", () => {
    const total = calcularPontuacaoPartida([
      12.5, 0.0, 30.2, 8.0, 100.0, 4.4, 15.0, 22.1, 9.9, 3.0,
    ]);
    assert.equal(total, 205.1);
  });
});

describe("sorteio", () => {
  it("retorna erro claro quando a coleção não tem objetos ou pares suficientes", () => {
    const poucos = sortearPartida([
      { id: "a", alturaCm: 10 },
      { id: "b", alturaCm: 20 },
    ]);
    assert.equal(poucos.ok, false);
    assert.ok(poucos.erro.length > 10);

    // 10 objetos mas com razões > 10x entre si (1, 20, 400, ...)
    const incompativeis = Array.from({ length: 10 }, (_, i) => ({
      id: `obj-${i}`,
      alturaCm: Math.pow(20, i),
    }));
    const semPares = sortearPartida(incompativeis);
    assert.equal(semPares.ok, false);
    assert.ok(semPares.erro.length > 10);
  });

  it("sorteia 10 rodadas válidas sobre a coleção inicial real respeitando razão <= 10x e limites de repetição (50 execuções)", async () => {
    const fetchLocal = async (url) => {
      const relativo = url.replace(/^\.\//, "");
      try {
        const conteudo = await readFile(join(DIR_APP, relativo), "utf8");
        return {
          ok: true,
          status: 200,
          text: async () => conteudo,
          json: async () => JSON.parse(conteudo),
        };
      } catch {
        return { ok: false, status: 404, text: async () => "", json: async () => null };
      }
    };

    const { ok, colecao } = await carregarColecao({
      baseUrl: "./pacotes",
      fetchFn: fetchLocal,
      logger: { warn() {} },
    });
    assert.equal(ok, true);

    for (let tentativa = 0; tentativa < 50; tentativa++) {
      const resultado = sortearPartida(colecao);
      assert.equal(resultado.ok, true, `Falhou na tentativa ${tentativa}: ${resultado.erro}`);
      assert.equal(resultado.rodadas.length, 10);

      const usoAlvo = new Map();
      const usoTotal = new Map();

      for (const rodada of resultado.rodadas) {
        assert.equal(
          parDentroDaRazao(rodada.referencia, rodada.alvo, 10),
          true,
          `Par fora da razão 10x: ${rodada.referencia.id} vs ${rodada.alvo.id}`,
        );
        usoAlvo.set(rodada.alvo.id, (usoAlvo.get(rodada.alvo.id) ?? 0) + 1);
        usoTotal.set(rodada.referencia.id, (usoTotal.get(rodada.referencia.id) ?? 0) + 1);
        usoTotal.set(rodada.alvo.id, (usoTotal.get(rodada.alvo.id) ?? 0) + 1);
      }

      for (const [id, qtd] of usoAlvo.entries()) {
        assert.ok(qtd <= MAX_USO_COMO_ALVO, `Objeto ${id} repetido como alvo ${qtd}x`);
      }
      for (const [id, qtd] of usoTotal.entries()) {
        assert.ok(qtd <= MAX_USO_TOTAL, `Objeto ${id} repetido no total ${qtd}x`);
      }
    }
  });
});
