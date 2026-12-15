import { formatarAltura } from "../jogo/formatacao.js";
import {
  calcularPosicaoPorDeslocamento,
  gerarMarcacoesFita,
  limitarPosicao,
  TOTAL_MARCACOES_FITA,
} from "../jogo/regua.js";

const PIXELS_POR_MARCACAO = 16;
const LARGURA_TOTAL_FITA_PX = TOTAL_MARCACOES_FITA * PIXELS_POR_MARCACAO;

export function criarFitaMetrica({
  janelaEl,
  faixaEl,
  aoMudar,
  aoCruzarMarcacao,
  aoConfirmar,
  aoTeclaPasso,
}) {
  let posicaoAtual = 0.5;
  let ultimaMarcacaoSonora = 50;
  let arrastando = false;
  let pointerIdAtivo = null;
  let xInicial = 0;
  let posicaoInicialArraste = 0.5;

  function renderizarMarcacoes(alturaReferenciaCm) {
    faixaEl.replaceChildren();
    faixaEl.style.width = `${LARGURA_TOTAL_FITA_PX}px`;

    const marcacoes = gerarMarcacoesFita(alturaReferenciaCm, TOTAL_MARCACOES_FITA);
    const fragmento = document.createDocumentFragment();

    for (const m of marcacoes) {
      const item = document.createElement("div");
      item.className = `fita-marca fita-marca-${m.tipo}`;
      item.style.left = `${m.indice * PIXELS_POR_MARCACAO}px`;

      const traco = document.createElement("span");
      traco.className = "fita-traco";
      item.appendChild(traco);

      if (m.tipo === "principal") {
        const rotulo = document.createElement("span");
        rotulo.className = "fita-numero";
        rotulo.textContent = formatarAltura(m.alturaCm);
        item.appendChild(rotulo);
      }

      fragmento.appendChild(item);
    }

    faixaEl.appendChild(fragmento);
  }

  function atualizarPosicao(novaPosicao, textoAltura, { tocarSom = false } = {}) {
    const pos = limitarPosicao(novaPosicao);
    posicaoAtual = pos;

    const deslocamentoPx = Math.round(pos * LARGURA_TOTAL_FITA_PX * 10) / 10;
    faixaEl.style.transform = `translate3d(${-deslocamentoPx}px, 0, 0)`;

    janelaEl.setAttribute("aria-valuenow", String(Math.round(pos * 1000)));
    if (textoAltura) {
      janelaEl.setAttribute("aria-valuetext", textoAltura);
    }

    const marcacaoAtual = Math.round(pos * TOTAL_MARCACOES_FITA);
    if (marcacaoAtual !== ultimaMarcacaoSonora) {
      ultimaMarcacaoSonora = marcacaoAtual;
      if (tocarSom) {
        aoCruzarMarcacao?.(marcacaoAtual % 10 === 0);
      }
    }
  }

  function resetar(alturaReferenciaCm, posicaoInicial, textoAltura) {
    renderizarMarcacoes(alturaReferenciaCm);
    ultimaMarcacaoSonora = Math.round(limitarPosicao(posicaoInicial) * TOTAL_MARCACOES_FITA);
    atualizarPosicao(posicaoInicial, textoAltura, { tocarSom: false });
  }

  janelaEl.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    ev.preventDefault();
    arrastando = true;
    pointerIdAtivo = ev.pointerId;
    xInicial = ev.clientX;
    posicaoInicialArraste = posicaoAtual;
    janelaEl.classList.add("arrastando");
    janelaEl.focus({ preventScroll: true });
    try {
      janelaEl.setPointerCapture(ev.pointerId);
    } catch {
      // Ignora em navegadores sem suporte a capture
    }
  });

  janelaEl.addEventListener("pointermove", (ev) => {
    if (!arrastando || ev.pointerId !== pointerIdAtivo) return;
    const deltaX = ev.clientX - xInicial;
    const { posicao, noLimite } = calcularPosicaoPorDeslocamento(
      posicaoInicialArraste,
      deltaX,
      LARGURA_TOTAL_FITA_PX,
    );
    aoMudar?.(posicao, noLimite, { tocarSom: true });
  });

  function encerrarArraste(ev) {
    if (!arrastando || (ev && ev.pointerId !== pointerIdAtivo)) return;
    arrastando = false;
    pointerIdAtivo = null;
    janelaEl.classList.remove("arrastando");
  }

  janelaEl.addEventListener("pointerup", encerrarArraste);
  janelaEl.addEventListener("pointercancel", encerrarArraste);

  janelaEl.addEventListener(
    "wheel",
    (ev) => {
      const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
      if (!delta) return;
      ev.preventDefault();
      const { posicao, noLimite } = calcularPosicaoPorDeslocamento(
        posicaoAtual,
        -delta * 0.4,
        LARGURA_TOTAL_FITA_PX,
      );
      aoMudar?.(posicao, noLimite, { tocarSom: true });
    },
    { passive: false },
  );

  janelaEl.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
      ev.preventDefault();
      aoTeclaPasso?.(-1, ev.shiftKey);
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
      ev.preventDefault();
      aoTeclaPasso?.(1, ev.shiftKey);
    } else if (ev.key === "Home") {
      ev.preventDefault();
      aoMudar?.(0, "min", { tocarSom: true });
    } else if (ev.key === "End") {
      ev.preventDefault();
      aoMudar?.(1, "max", { tocarSom: true });
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      aoConfirmar?.();
    }
  });

  return {
    resetar,
    atualizarPosicao,
  };
}
