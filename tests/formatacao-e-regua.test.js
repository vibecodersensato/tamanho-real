import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatarAltura,
  formatarPercentual,
  formatarPontos,
} from "../js/jogo/formatacao.js";
import {
  alturaCmParaPosicao,
  aplicarPassoRegua,
  obterLimitesRodada,
  PASSO_PADRAO,
  PASSO_RAPIDO,
  POSICAO_INICIAL,
  posicaoParaAlturaCm,
} from "../js/jogo/regua.js";
import {
  calcularAlturasPalcoPx,
  calcularDimensoesPalcoPx,
} from "../js/jogo/escala.js";

describe("formatacao", () => {
  it("formata alturas abaixo de 1 m em centímetros com 1 casa decimal", () => {
    assert.equal(formatarAltura(40), "40,0 cm");
    assert.equal(formatarAltura(14.8), "14,8 cm");
    assert.equal(formatarAltura(99.9), "99,9 cm");
  });

  it("formata alturas a partir de 1 m em metros com 2 casas decimais", () => {
    assert.equal(formatarAltura(100), "1,00 m");
    assert.equal(formatarAltura(150), "1,50 m");
    assert.equal(formatarAltura(240), "2,40 m");
    assert.equal(formatarAltura(1500), "15,00 m");
  });

  it("formata percentuais e pontos com vírgula decimal", () => {
    assert.equal(formatarPercentual(25), "25,0%");
    assert.equal(formatarPontos(0), "0,0");
    assert.equal(formatarPontos(205.1), "205,1");
  });
});

describe("regua", () => {
  it("calcula escala de 0,1x a 10x a altura do primeiro objeto (ex.: 1,50 m -> 15,0 cm a 15,00 m)", () => {
    const limites = obterLimitesRodada(150);
    assert.equal(formatarAltura(limites.minimoCm), "15,0 cm");
    assert.equal(formatarAltura(limites.maximoCm), "15,00 m");

    assert.ok(Math.abs(posicaoParaAlturaCm(0, 150) - 15) < 0.001);
    assert.ok(Math.abs(posicaoParaAlturaCm(POSICAO_INICIAL, 150) - 150) < 0.001);
    assert.ok(Math.abs(posicaoParaAlturaCm(1, 150) - 1500) < 0.001);
  });

  it("converte altura de volta para posição normalizada na escala logarítmica", () => {
    assert.ok(Math.abs(alturaCmParaPosicao(150, 150) - 0.5) < 0.0001);
    assert.equal(alturaCmParaPosicao(15, 150), 0);
    assert.equal(alturaCmParaPosicao(1500, 150), 1);
  });

  it("aplica passos finos e rápidos e trava indicando limite mínimo e máximo", () => {
    const subiu = aplicarPassoRegua(0.5, 1, PASSO_PADRAO);
    assert.equal(subiu.posicao, 0.51);
    assert.equal(subiu.noLimite, null);

    const rapido = aplicarPassoRegua(0.5, -1, PASSO_RAPIDO);
    assert.equal(rapido.posicao, 0.45);
    assert.equal(rapido.noLimite, null);

    const limiteMin = aplicarPassoRegua(0.005, -1, PASSO_PADRAO);
    assert.equal(limiteMin.posicao, 0);
    assert.equal(limiteMin.noLimite, "min");

    const limiteMax = aplicarPassoRegua(0.995, 1, PASSO_PADRAO);
    assert.equal(limiteMax.posicao, 1);
    assert.equal(limiteMax.noLimite, "max");
  });
});

describe("escala", () => {
  it("mantém a proporção exata entre objetos sobre a mesma linha de chão", () => {
    const [hRef, hAlvo] = calcularAlturasPalcoPx([100, 50], 200);
    assert.equal(hRef, 200);
    assert.equal(hAlvo, 100);
  });

  it("garante altura mínima visível para objetos muito menores", () => {
    const [hMaior, hMenor] = calcularAlturasPalcoPx([1000, 10], 200, 12);
    assert.equal(hMaior, 200);
    assert.equal(hMenor, 12);
  });

  it("limita a escala pela largura da coluna para objetos largos sem quebrar a proporção", () => {
    const proporcaoAppleII = 160 / 48;
    const proporcaoGameBoy = 74 / 120;
    const larguraColunaPx = 200;

    const [hRef, hPalpite, hReal] = calcularAlturasPalcoPx(
      [11.4, 11.4, 14.8],
      240,
      12,
      {
        larguraMaximaPx: larguraColunaPx,
        proporcoes: [proporcaoAppleII, proporcaoGameBoy, proporcaoGameBoy],
      },
    );

    assert.ok(
      hRef * proporcaoAppleII <= larguraColunaPx + 0.5,
      `Largura do objeto largo (${(hRef * proporcaoAppleII).toFixed(1)}px) estourou a coluna (${larguraColunaPx}px)`,
    );
    assert.equal(hRef, hPalpite);
    assert.ok(Math.abs(hReal / hPalpite - 14.8 / 11.4) < 0.02);
  });

  it("calcula altura e largura explícitas fiéis ao viewBox para evitar distorção em contêineres sobrepostos", () => {
    const proporcaoAppleII = 160 / 48;
    const proporcaoGameBoy = 74 / 120;
    const [dimRef, dimPalpite, dimReal] = calcularDimensoesPalcoPx(
      [11.4, 11.4, 14.8],
      [proporcaoAppleII, proporcaoGameBoy, proporcaoGameBoy],
      240,
      200,
    );

    assert.equal(dimRef.alturaPx, dimPalpite.alturaPx);
    assert.ok(dimRef.larguraPx <= 200.5);
    assert.ok(Math.abs(dimPalpite.larguraPx / dimPalpite.alturaPx - proporcaoGameBoy) < 0.02);
    assert.ok(Math.abs(dimReal.alturaPx / dimPalpite.alturaPx - 14.8 / 11.4) < 0.02);
  });
});
