import { svgConteudoSeguro } from "../colecao/validador-colecao.js";
import { calcularAlturasPalcoPx } from "../jogo/escala.js";

const cacheSvg = new Map();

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
    return 240;
  }
  const alturaArea = area.clientHeight || 260;
  return Math.max(120, Math.round(alturaArea * 0.92));
}

export function aplicarEscalaRodada(elRef, elAlvo, alturaRefCm, palpiteCm) {
  const alturaMaxima = obterAlturaMaximaPalcoPx(elRef);
  const [pxRef, pxAlvo] = calcularAlturasPalcoPx(
    [alturaRefCm, palpiteCm],
    alturaMaxima,
    12,
  );
  elRef.style.height = `${pxRef}px`;
  elAlvo.style.height = `${pxAlvo}px`;
}

export function aplicarEscalaRevelacao(
  elRef,
  elPalpite,
  elGabarito,
  alturaRefCm,
  palpiteCm,
  realCm,
) {
  const alturaMaxima = obterAlturaMaximaPalcoPx(elRef);
  const [pxRef, pxPalpite, pxReal] = calcularAlturasPalcoPx(
    [alturaRefCm, palpiteCm, realCm],
    alturaMaxima,
    12,
  );
  elRef.style.height = `${pxRef}px`;
  elPalpite.style.height = `${pxPalpite}px`;
  elGabarito.style.height = `${pxReal}px`;
}
