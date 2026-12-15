export function formatarNumeroDecimal(valor, casas = 1) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return (0).toFixed(casas).replace(".", ",");
  }
  const limpo = Object.is(numero, -0) ? 0 : numero;
  return limpo.toFixed(casas).replace(".", ",");
}

export function formatarAltura(alturaCm) {
  const cm = Number(alturaCm);
  if (!Number.isFinite(cm) || cm < 0) {
    return "0,0 cm";
  }

  if (cm < 100) {
    return `${formatarNumeroDecimal(cm, 1)} cm`;
  }

  const metros = cm / 100;
  return `${formatarNumeroDecimal(metros, 2)} m`;
}

export function formatarPercentual(valor) {
  return `${formatarNumeroDecimal(valor, 1)}%`;
}

export function formatarPontos(valor) {
  return formatarNumeroDecimal(valor, 1);
}
