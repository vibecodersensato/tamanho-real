export function calcularAlturasPalcoPx(
  alturasCm,
  alturaMaximaPx,
  alturaMinimaPx = 10,
  opcoes = {},
) {
  const lista = Array.isArray(alturasCm) ? alturasCm : [];
  const teto = Number(alturaMaximaPx);

  if (lista.length === 0 || !Number.isFinite(teto) || teto <= 0) {
    return lista.map(() => 0);
  }

  const maiorCm = Math.max(...lista.map((v) => (Number.isFinite(v) && v > 0 ? v : 0)));
  if (maiorCm <= 0) {
    return lista.map(() => 0);
  }

  let escalaPxPorCm = teto / maiorCm;

  const larguraMaximaPx = Number(opcoes?.larguraMaximaPx);
  const proporcoes = Array.isArray(opcoes?.proporcoes) ? opcoes.proporcoes : [];

  if (Number.isFinite(larguraMaximaPx) && larguraMaximaPx > 0) {
    for (let i = 0; i < lista.length; i += 1) {
      const cm = Number(lista[i]);
      const proporcao = Number(proporcoes[i]);
      if (Number.isFinite(cm) && cm > 0 && Number.isFinite(proporcao) && proporcao > 0) {
        const escalaPorLargura = larguraMaximaPx / (cm * proporcao);
        if (escalaPorLargura < escalaPxPorCm) {
          escalaPxPorCm = escalaPorLargura;
        }
      }
    }
  }

  return lista.map((cm) => {
    if (!Number.isFinite(cm) || cm <= 0) {
      return 0;
    }
    const px = cm * escalaPxPorCm;
    return Math.max(alturaMinimaPx, Math.round(px * 10) / 10);
  });
}

export function calcularDimensoesPalcoPx(
  alturasCm,
  proporcoes,
  alturaMaximaPx,
  larguraMaximaPx,
  alturaMinimaPx = 4,
) {
  const listaProporcoes = Array.isArray(proporcoes) ? proporcoes : [];
  const alturasPx = calcularAlturasPalcoPx(alturasCm, alturaMaximaPx, alturaMinimaPx, {
    larguraMaximaPx,
    proporcoes: listaProporcoes,
  });

  return alturasPx.map((alturaPx, i) => {
    const proporcao = Number(listaProporcoes[i]);
    const fator = Number.isFinite(proporcao) && proporcao > 0 ? proporcao : 1;
    const larguraPx = Math.round(alturaPx * fator * 10) / 10;
    return { alturaPx, larguraPx };
  });
}

export function curvaEaseInOut(progresso) {
  const t = Math.max(0, Math.min(1, Number(progresso) || 0));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function interpolarDimensao(inicio, fim, progresso) {
  const k = curvaEaseInOut(progresso);
  const h0 = Number(inicio?.alturaPx) || 0;
  const h1 = Number(fim?.alturaPx) || 0;
  const w0 = Number(inicio?.larguraPx) || 0;
  const w1 = Number(fim?.larguraPx) || 0;

  return {
    alturaPx: Math.round((h0 + (h1 - h0) * k) * 10) / 10,
    larguraPx: Math.round((w0 + (w1 - w0) * k) * 10) / 10,
  };
}
