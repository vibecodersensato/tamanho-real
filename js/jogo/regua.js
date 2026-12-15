export const FATOR_MINIMO = 0.1;
export const FATOR_MAXIMO = 10;
export const POSICAO_INICIAL = 0.5;
export const PASSO_PADRAO = 0.01;
export const PASSO_RAPIDO = 0.05;
export const TOTAL_MARCACOES_FITA = 100;

export function limitarPosicao(posicao) {
  const num = Number(posicao);
  if (!Number.isFinite(num)) {
    return POSICAO_INICIAL;
  }
  if (num <= 0) {
    return 0;
  }
  if (num >= 1) {
    return 1;
  }
  return num;
}

export function posicaoParaFator(posicao) {
  const pos = limitarPosicao(posicao);
  return Math.pow(10, 2 * pos - 1);
}

export function fatorParaPosicao(fator) {
  const num = Number(fator);
  if (!Number.isFinite(num) || num <= FATOR_MINIMO) {
    return 0;
  }
  if (num >= FATOR_MAXIMO) {
    return 1;
  }
  return limitarPosicao((Math.log10(num) + 1) / 2);
}

export function posicaoParaAlturaCm(posicao, alturaReferenciaCm) {
  const ref = Number(alturaReferenciaCm);
  if (!Number.isFinite(ref) || ref <= 0) {
    return 0;
  }
  return ref * posicaoParaFator(posicao);
}

export function alturaCmParaPosicao(alturaCm, alturaReferenciaCm) {
  const ref = Number(alturaReferenciaCm);
  if (!Number.isFinite(ref) || ref <= 0) {
    return POSICAO_INICIAL;
  }
  return fatorParaPosicao(Number(alturaCm) / ref);
}

export function obterLimitesRodada(alturaReferenciaCm) {
  const ref = Number(alturaReferenciaCm);
  if (!Number.isFinite(ref) || ref <= 0) {
    return { minimoCm: 0, maximoCm: 0 };
  }
  return {
    minimoCm: ref * FATOR_MINIMO,
    maximoCm: ref * FATOR_MAXIMO,
  };
}

export function aplicarPassoRegua(posicaoAtual, direcao, passo = PASSO_PADRAO) {
  const pos = limitarPosicao(posicaoAtual);
  const delta = Math.sign(direcao) * Math.abs(passo);
  const bruta = pos + delta;

  if (bruta <= 0) {
    return { posicao: 0, noLimite: "min" };
  }
  if (bruta >= 1) {
    return { posicao: 1, noLimite: "max" };
  }
  return {
    posicao: Math.round(bruta * 10000) / 10000,
    noLimite: null,
  };
}

export function gerarMarcacoesFita(
  alturaReferenciaCm,
  totalMarcacoes = TOTAL_MARCACOES_FITA,
) {
  const total = Math.max(10, Math.round(Number(totalMarcacoes) || TOTAL_MARCACOES_FITA));
  const marcacoes = [];

  for (let i = 0; i <= total; i += 1) {
    const posicao = i / total;
    const tipo = i % 10 === 0 ? "principal" : i % 5 === 0 ? "media" : "menor";
    marcacoes.push({
      indice: i,
      posicao,
      alturaCm: posicaoParaAlturaCm(posicao, alturaReferenciaCm),
      tipo,
    });
  }

  return marcacoes;
}

export function calcularPosicaoPorDeslocamento(
  posicaoInicial,
  deltaPx,
  larguraTotalPx,
) {
  const largura = Number(larguraTotalPx);
  if (!Number.isFinite(largura) || largura <= 0) {
    return { posicao: limitarPosicao(posicaoInicial), noLimite: null };
  }

  const bruta = limitarPosicao(posicaoInicial) - Number(deltaPx) / largura;
  if (bruta <= 0) {
    return { posicao: 0, noLimite: "min" };
  }
  if (bruta >= 1) {
    return { posicao: 1, noLimite: "max" };
  }
  return {
    posicao: Math.round(bruta * 10000) / 10000,
    noLimite: null,
  };
}
