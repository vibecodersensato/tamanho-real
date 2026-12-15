export function calcularAlturasPalcoPx(alturasCm, alturaMaximaPx, alturaMinimaPx = 10) {
  const lista = Array.isArray(alturasCm) ? alturasCm : [];
  const teto = Number(alturaMaximaPx);

  if (lista.length === 0 || !Number.isFinite(teto) || teto <= 0) {
    return lista.map(() => 0);
  }

  const maiorCm = Math.max(...lista.map((v) => (Number.isFinite(v) && v > 0 ? v : 0)));
  if (maiorCm <= 0) {
    return lista.map(() => 0);
  }

  const escalaPxPorCm = teto / maiorCm;

  return lista.map((cm) => {
    if (!Number.isFinite(cm) || cm <= 0) {
      return 0;
    }
    const px = cm * escalaPxPorCm;
    return Math.max(alturaMinimaPx, Math.round(px * 10) / 10);
  });
}
