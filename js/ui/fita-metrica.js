import { formatarAltura } from "../jogo/formatacao.js";
import {
  calcularPosicaoPorDeslocamento,
  gerarMarcacoesFita,
  limitarPosicao,
  TOTAL_MARCACOES_FITA,
} from "../jogo/regua.js";

const PIXELS_POR_MARCACAO = 12;
const LARGURA_TOTAL_FITA_PX = TOTAL_MARCACOES_FITA * PIXELS_POR_MARCACAO;
const VELOCIDADE_MINIMA_INERCIA = 0.05; // px/ms
const VELOCIDADE_PARADA = 0.012; // px/ms
const ATRITO_BASE_POR_QUADRO = 0.925;

function vibrarTatil(ms) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignora em navegadores sem suporte a vibração
  }
}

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
  let ehToqueAtivo = false;
  let ultimoX = 0;
  let ultimoTempoMs = 0;
  let velocidadePxPorMs = 0;
  let excessoBordaPx = 0;
  let ultimoLimiteVibrado = null;
  let inerciaRafId = null;
  let pendenteRafId = null;
  let estadoPendente = null;

  function aplicarTransformFaixa(pos, deslocamentoExtraPx = 0) {
    const deslocamentoPx = Math.round(pos * LARGURA_TOTAL_FITA_PX * 10) / 10;
    faixaEl.style.transform = `translate3d(${-deslocamentoPx + deslocamentoExtraPx}px, 0, 0)`;
  }

  function cancelarInercia() {
    if (inerciaRafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(inerciaRafId);
      inerciaRafId = null;
    }
    velocidadePxPorMs = 0;
  }

  function cancelarPendente() {
    if (pendenteRafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(pendenteRafId);
      pendenteRafId = null;
    }
    estadoPendente = null;
  }

  function emitirMudancaSuave(posicao, noLimite, tocarSom = true) {
    estadoPendente = { posicao, noLimite, tocarSom };
    if (pendenteRafId !== null) return;
    pendenteRafId = requestAnimationFrame(() => {
      pendenteRafId = null;
      const atual = estadoPendente;
      estadoPendente = null;
      if (atual) {
        aoMudar?.(atual.posicao, atual.noLimite, { tocarSom: atual.tocarSom });
      }
    });
  }

  function iniciarInercia() {
    if (
      Math.abs(velocidadePxPorMs) < VELOCIDADE_MINIMA_INERCIA ||
      typeof requestAnimationFrame !== "function"
    ) {
      velocidadePxPorMs = 0;
      return;
    }

    let ultimoQuadroMs = performance.now();

    function passoInercia(agoraMs) {
      const dt = Math.min(48, Math.max(4, agoraMs - ultimoQuadroMs));
      ultimoQuadroMs = agoraMs;

      const deltaPx = velocidadePxPorMs * dt;
      const { posicao, noLimite } = calcularPosicaoPorDeslocamento(
        posicaoAtual,
        deltaPx,
        LARGURA_TOTAL_FITA_PX,
      );

      aoMudar?.(posicao, noLimite, { tocarSom: true });

      if (noLimite) {
        if (ehToqueAtivo) vibrarTatil(10);
        inerciaRafId = null;
        velocidadePxPorMs = 0;
        return;
      }

      velocidadePxPorMs *= Math.pow(ATRITO_BASE_POR_QUADRO, dt / 16.67);
      if (Math.abs(velocidadePxPorMs) < VELOCIDADE_PARADA) {
        inerciaRafId = null;
        velocidadePxPorMs = 0;
        return;
      }

      inerciaRafId = requestAnimationFrame(passoInercia);
    }

    inerciaRafId = requestAnimationFrame(passoInercia);
  }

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

    aplicarTransformFaixa(pos, arrastando ? excessoBordaPx : 0);

    janelaEl.setAttribute("aria-valuenow", String(Math.round(pos * 1000)));
    if (textoAltura) {
      janelaEl.setAttribute("aria-valuetext", textoAltura);
    }

    const marcacaoAtual = Math.round(pos * TOTAL_MARCACOES_FITA);
    if (marcacaoAtual !== ultimaMarcacaoSonora) {
      ultimaMarcacaoSonora = marcacaoAtual;
      if (tocarSom) {
        const principal = marcacaoAtual % 10 === 0;
        aoCruzarMarcacao?.(principal);
        if (ehToqueAtivo && principal) {
          vibrarTatil(5);
        }
      }
    }
  }

  function resetar(alturaReferenciaCm, posicaoInicial, textoAltura) {
    cancelarInercia();
    cancelarPendente();
    excessoBordaPx = 0;
    ultimoLimiteVibrado = null;
    renderizarMarcacoes(alturaReferenciaCm);
    ultimaMarcacaoSonora = Math.round(limitarPosicao(posicaoInicial) * TOTAL_MARCACOES_FITA);
    atualizarPosicao(posicaoInicial, textoAltura, { tocarSom: false });
  }

  janelaEl.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    cancelarInercia();
    cancelarPendente();
    faixaEl.classList.remove("fita-faixa-retorno");
    ehToqueAtivo = ev.pointerType === "touch";
    if (!ehToqueAtivo) {
      ev.preventDefault();
      janelaEl.focus({ preventScroll: true });
    }
    arrastando = true;
    pointerIdAtivo = ev.pointerId;
    ultimoX = ev.clientX;
    ultimoTempoMs = performance.now();
    velocidadePxPorMs = 0;
    excessoBordaPx = 0;
    ultimoLimiteVibrado = null;
    janelaEl.classList.add("arrastando");
    try {
      janelaEl.setPointerCapture(ev.pointerId);
    } catch {
      // Ignora em navegadores sem suporte a capture
    }
  });

  janelaEl.addEventListener("pointermove", (ev) => {
    if (!arrastando || ev.pointerId !== pointerIdAtivo) return;

    const agoraMs = performance.now();
    const dxBruto = ev.clientX - ultimoX;
    const dt = Math.max(1, agoraMs - ultimoTempoMs);
    ultimoX = ev.clientX;
    ultimoTempoMs = agoraMs;

    if (dxBruto === 0) return;

    const velocidadeInst = Math.abs(dxBruto) / dt;
    const ganho = ehToqueAtivo
      ? Math.min(2.0, 1.2 + velocidadeInst * 0.5)
      : 1;
    const dxEfetivo = dxBruto * ganho;

    const velAtual = dxEfetivo / dt;
    velocidadePxPorMs = velocidadePxPorMs * 0.4 + velAtual * 0.6;

    const { posicao, noLimite } = calcularPosicaoPorDeslocamento(
      posicaoAtual,
      dxEfetivo,
      LARGURA_TOTAL_FITA_PX,
    );

    if (noLimite) {
      excessoBordaPx = Math.max(-14, Math.min(14, excessoBordaPx + dxBruto * 0.25));
      if (ehToqueAtivo && ultimoLimiteVibrado !== noLimite) {
        vibrarTatil(10);
        ultimoLimiteVibrado = noLimite;
      }
    } else {
      excessoBordaPx = 0;
      ultimoLimiteVibrado = null;
    }

    posicaoAtual = posicao;
    // Aplica o transform imediatamente (GPU-only) para 0ms de atraso visual no dedo
    aplicarTransformFaixa(posicao, excessoBordaPx);
    emitirMudancaSuave(posicao, noLimite, true);
  });

  function encerrarArraste(ev) {
    if (!arrastando || (ev && ev.pointerId !== pointerIdAtivo)) return;
    arrastando = false;
    pointerIdAtivo = null;
    janelaEl.classList.remove("arrastando");

    if (excessoBordaPx !== 0) {
      excessoBordaPx = 0;
      faixaEl.classList.add("fita-faixa-retorno");
      aplicarTransformFaixa(posicaoAtual, 0);
      velocidadePxPorMs = 0;
      return;
    }

    const tempoParadoMs = performance.now() - ultimoTempoMs;
    if (tempoParadoMs < 100) {
      iniciarInercia();
    } else {
      velocidadePxPorMs = 0;
    }
  }

  janelaEl.addEventListener("pointerup", encerrarArraste);
  janelaEl.addEventListener("pointercancel", (ev) => {
    velocidadePxPorMs = 0;
    encerrarArraste(ev);
  });

  janelaEl.addEventListener(
    "touchmove",
    (ev) => {
      if (arrastando) {
        ev.preventDefault();
      }
    },
    { passive: false },
  );

  janelaEl.addEventListener(
    "wheel",
    (ev) => {
      const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
      if (!delta) return;
      ev.preventDefault();
      cancelarInercia();
      ehToqueAtivo = false;
      const { posicao, noLimite } = calcularPosicaoPorDeslocamento(
        posicaoAtual,
        -delta * 0.45,
        LARGURA_TOTAL_FITA_PX,
      );
      aoMudar?.(posicao, noLimite, { tocarSom: true });
    },
    { passive: false },
  );

  janelaEl.addEventListener("keydown", (ev) => {
    cancelarInercia();
    ehToqueAtivo = false;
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
    cancelarInercia,
  };
}
