export const TETO_RODADA = 100;
export const TOTAL_RODADAS = 10;

function arredondar1Casa(valor) {
  return Math.round((valor + Number.EPSILON) * 10) / 10;
}

export function calcularResultadoRodada(palpiteCm, realCm) {
  const palpite = Number(palpiteCm);
  const real = Number(realCm);

  if (!Number.isFinite(palpite) || !Number.isFinite(real) || real <= 0) {
    throw new RangeError("Alturas de palpite e gabarito devem ser números válidos com gabarito positivo.");
  }

  const erroBruto = (Math.abs(palpite - real) / real) * 100;
  const diferencaPercentual = arredondar1Casa(erroBruto);
  const atingiuTeto = diferencaPercentual > TETO_RODADA;
  const pontuacao = atingiuTeto ? TETO_RODADA : diferencaPercentual;

  return {
    diferencaPercentual,
    pontuacao,
    acertouExato: pontuacao === 0,
    atingiuTeto,
  };
}

export function calcularPontuacaoPartida(pontuacoesRodadas) {
  const lista = Array.isArray(pontuacoesRodadas) ? pontuacoesRodadas : [];
  let soma = 0;
  for (const valor of lista) {
    const num = Number(valor);
    if (Number.isFinite(num) && num > 0) {
      soma += num;
    }
  }
  const total = arredondar1Casa(soma);
  return Math.min(TETO_RODADA * TOTAL_RODADAS, Math.max(0, total));
}
