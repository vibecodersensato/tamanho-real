import { svgConteudoSeguro } from "../colecao/validador-colecao.js";
import {
  calcularDimensoesPalcoPx,
  curvaEaseInOut,
  interpolarDimensao,
} from "../jogo/escala.js";

const cacheSvg = new Map();
let animacaoRevelacaoId = null;
let cacheMetricasRodada = null;

export function invalidarCachePalco() {
  cacheMetricasRodada = null;
}

export function hidratarCacheSvgs(mapaSvgs) {
  if (!mapaSvgs || typeof mapaSvgs.entries !== "function") {
    return;
  }
  for (const [caminhoSvg, texto] of mapaSvgs.entries()) {
    if (typeof texto === "string" && svgConteudoSeguro(texto)) {
      cacheSvg.set(caminhoSvg, texto);
    }
  }
}

async function obterTextoSvg(caminhoSvg) {
  if (cacheSvg.has(caminhoSvg)) {
    return cacheSvg.get(caminhoSvg);
  }

  const resposta = await fetch(caminhoSvg);
  if (!resposta.ok) {
    throw new Error(`HTTP ${resposta.status}`);
  }

  const texto = await resposta.text();
  if (!svgConteudoSeguro(texto)) {
    throw new Error("Conteúdo SVG inseguro.");
  }

  cacheSvg.set(caminhoSvg, texto);
  return texto;
}

function criarElementoSvgSeguro(textoSvg, descricaoAcessivel) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(textoSvg, "image/svg+xml");
  const svgOriginal = doc.querySelector("svg");
  if (!svgOriginal) {
    return null;
  }

  const svg = document.importNode(svgOriginal, true);
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("preserveAspectRatio", "xMidYMax meet");
  svg.setAttribute("role", "img");
  if (descricaoAcessivel) {
    svg.setAttribute("aria-label", descricaoAcessivel);
  }
  return svg;
}

export async function renderizarDesenho(container, caminhoSvg, descricaoAcessivel) {
  container.replaceChildren();
  const texto = await obterTextoSvg(caminhoSvg);
  const svg = criarElementoSvgSeguro(texto, descricaoAcessivel);
  if (svg) {
    container.appendChild(svg);
  }
}

export function obterAlturaMaximaPalcoPx(container) {
  const area = container?.parentElement;
  if (!area) {
    return 220;
  }
  const alturaArea = area.clientHeight || 260;
  // Reserva faixa superior para o botão "Ficha" e folga visual acima dos objetos para crescer/diminuir
  const alturaUtil = Math.max(120, alturaArea - 44);
  return Math.max(110, Math.round(alturaUtil * 0.8));
}

export function obterLarguraMaximaPalcoPx(container) {
  const area = container?.parentElement;
  if (!area) {
    return 240;
  }
  const larguraArea = area.clientWidth || 240;
  return Math.max(80, Math.floor(larguraArea * 0.96));
}

export function obterProporcaoSvg(container) {
  const svg = container?.querySelector("svg");
  const viewBox = svg?.getAttribute("viewBox");
  if (!viewBox) {
    return 1;
  }
  const partes = viewBox.trim().split(/[\s,]+/).map(Number);
  if (partes.length === 4 && Number.isFinite(partes[2]) && Number.isFinite(partes[3]) && partes[2] > 0 && partes[3] > 0) {
    return partes[2] / partes[3];
  }
  return 1;
}

function aplicarDimensoesElemento(el, dimensao) {
  el.style.height = `${dimensao.alturaPx}px`;
  el.style.width = `${dimensao.larguraPx}px`;
}

export function cancelarAnimacaoRevelacao() {
  if (animacaoRevelacaoId !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(animacaoRevelacaoId);
    animacaoRevelacaoId = null;
  }
}

export function capturarDimensoesElemento(el) {
  const alturaPx = parseFloat(el?.style?.height) || el?.getBoundingClientRect?.().height || 0;
  const larguraPx = parseFloat(el?.style?.width) || el?.getBoundingClientRect?.().width || 0;
  return { alturaPx, larguraPx };
}

export function aplicarEscalaRodada(elRef, elAlvo, alturaRefCm, palpiteCm) {
  if (!cacheMetricasRodada) {
    cacheMetricasRodada = {
      alturaMaxima: obterAlturaMaximaPalcoPx(elRef),
      larguraMaxima: Math.min(
        obterLarguraMaximaPalcoPx(elRef),
        obterLarguraMaximaPalcoPx(elAlvo),
      ),
      proporcoes: [obterProporcaoSvg(elRef), obterProporcaoSvg(elAlvo)],
    };
  }
  const [dimRef, dimAlvo] = calcularDimensoesPalcoPx(
    [alturaRefCm, palpiteCm],
    cacheMetricasRodada.proporcoes,
    cacheMetricasRodada.alturaMaxima,
    cacheMetricasRodada.larguraMaxima,
    4,
  );
  aplicarDimensoesElemento(elRef, dimRef);
  aplicarDimensoesElemento(elAlvo, dimAlvo);
}

export function aplicarEscalaRevelacao(
  elRef,
  elPalpite,
  elGabarito,
  alturaRefCm,
  palpiteCm,
  realCm,
) {
  cancelarAnimacaoRevelacao();
  const alturaMaxima = obterAlturaMaximaPalcoPx(elRef);
  const larguraMaxima = Math.min(
    obterLarguraMaximaPalcoPx(elRef),
    obterLarguraMaximaPalcoPx(elPalpite),
  );
  const proporcaoAlvo = obterProporcaoSvg(elPalpite);
  const proporcoes = [obterProporcaoSvg(elRef), proporcaoAlvo, proporcaoAlvo];
  const [dimRef, dimPalpite, dimReal] = calcularDimensoesPalcoPx(
    [alturaRefCm, palpiteCm, realCm],
    proporcoes,
    alturaMaxima,
    larguraMaxima,
    4,
  );
  aplicarDimensoesElemento(elRef, dimRef);
  aplicarDimensoesElemento(elPalpite, dimPalpite);
  aplicarDimensoesElemento(elGabarito, dimReal);
  elGabarito.style.opacity = "1";
}

export function animarEscalaRevelacao({
  elRef,
  elPalpite,
  elGabarito,
  alturaRefCm,
  palpiteCm,
  realCm,
  dimRefInicio,
  dimAlvoInicio,
  duracaoMs = 700,
  aoConcluir,
}) {
  cancelarAnimacaoRevelacao();

  const alturaMaxima = obterAlturaMaximaPalcoPx(elRef);
  const larguraMaxima = Math.min(
    obterLarguraMaximaPalcoPx(elRef),
    obterLarguraMaximaPalcoPx(elPalpite),
  );
  const proporcaoAlvo = obterProporcaoSvg(elPalpite);
  const proporcoes = [obterProporcaoSvg(elRef), proporcaoAlvo, proporcaoAlvo];
  const [dimRefFim, dimPalpiteFim, dimRealFim] = calcularDimensoesPalcoPx(
    [alturaRefCm, palpiteCm, realCm],
    proporcoes,
    alturaMaxima,
    larguraMaxima,
    4,
  );

  const movimentoReduzido =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (
    movimentoReduzido ||
    typeof requestAnimationFrame !== "function" ||
    !dimRefInicio?.alturaPx ||
    !dimAlvoInicio?.alturaPx
  ) {
    aplicarDimensoesElemento(elRef, dimRefFim);
    aplicarDimensoesElemento(elPalpite, dimPalpiteFim);
    aplicarDimensoesElemento(elGabarito, dimRealFim);
    elGabarito.style.opacity = "1";
    aoConcluir?.();
    return;
  }

  aplicarDimensoesElemento(elRef, dimRefInicio);
  aplicarDimensoesElemento(elPalpite, dimAlvoInicio);
  aplicarDimensoesElemento(elGabarito, dimAlvoInicio);
  elGabarito.style.opacity = "0.2";

  const inicioMs = performance.now();

  function quadro(agoraMs) {
    const progresso = Math.min(1, (agoraMs - inicioMs) / duracaoMs);
    aplicarDimensoesElemento(elRef, interpolarDimensao(dimRefInicio, dimRefFim, progresso));
    aplicarDimensoesElemento(
      elPalpite,
      interpolarDimensao(dimAlvoInicio, dimPalpiteFim, progresso),
    );
    aplicarDimensoesElemento(
      elGabarito,
      interpolarDimensao(dimAlvoInicio, dimRealFim, progresso),
    );
    elGabarito.style.opacity = String(Math.round((0.2 + 0.8 * curvaEaseInOut(progresso)) * 100) / 100);

    if (progresso < 1) {
      animacaoRevelacaoId = requestAnimationFrame(quadro);
    } else {
      animacaoRevelacaoId = null;
      elGabarito.style.opacity = "1";
      aoConcluir?.();
    }
  }

  animacaoRevelacaoId = requestAnimationFrame(quadro);
}
