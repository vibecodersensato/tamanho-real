import { svgConteudoSeguro } from "../colecao/validador-colecao.js";
import { calcularDimensoesPalcoPx } from "../jogo/escala.js";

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

export function aplicarEscalaRodada(elRef, elAlvo, alturaRefCm, palpiteCm) {
  const alturaMaxima = obterAlturaMaximaPalcoPx(elRef);
  const larguraMaxima = Math.min(
    obterLarguraMaximaPalcoPx(elRef),
    obterLarguraMaximaPalcoPx(elAlvo),
  );
  const proporcoes = [obterProporcaoSvg(elRef), obterProporcaoSvg(elAlvo)];
  const [dimRef, dimAlvo] = calcularDimensoesPalcoPx(
    [alturaRefCm, palpiteCm],
    proporcoes,
    alturaMaxima,
    larguraMaxima,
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
}
