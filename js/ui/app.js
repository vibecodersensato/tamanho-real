import {
  carregarColecao,
  filtrarColecaoPorPacotes,
} from "../colecao/carregador-colecao.js";
import { construirResumoPacotes } from "../colecao/resumo-pacotes.js";
import {
  instrucoesJaVistas,
  lerTemaPreferido,
  limparPartidaEmAndamento,
  marcarInstrucoesVistas,
  proximoTema,
  resolverTemaEfetivo,
  restaurarPartidaEmAndamento,
  salvarPartidaEmAndamento,
  salvarSomAtivo,
  salvarTemaPreferido,
  somEstaAtivo,
} from "../armazenamento/preferencias.js";
import {
  formatarDataBr,
  inserirNoRanking,
  lerRankingLocal,
  qualificaParaRanking,
  salvarRankingLocal,
  validarApelido,
} from "../armazenamento/ranking.js";
import {
  formatarAltura,
  formatarPercentual,
  formatarPontos,
} from "../jogo/formatacao.js";
import {
  calcularPontuacaoPartida,
  calcularResultadoRodada,
  TOTAL_RODADAS,
} from "../jogo/pontuacao.js";
import {
  aplicarPassoRegua,
  obterLimitesRodada,
  PASSO_PADRAO,
  PASSO_RAPIDO,
  POSICAO_INICIAL,
  posicaoParaAlturaCm,
} from "../jogo/regua.js";
import { sortearPartida } from "../jogo/sorteio.js";
import {
  definirSomAtivo,
  desbloquearAudioNoGesto,
  LIMITE_SOM_POSITIVO_PCT,
  tocarAnimacaoRevelacao,
  tocarCliqueRegua,
} from "./audio.js";
import { criarFitaMetrica } from "./fita-metrica.js";
import { obterIconeSvg, preencherIconesEstaticos } from "./icones.js";
import {
  animarEscalaRevelacao,
  aplicarEscalaRevelacao,
  aplicarEscalaRodada,
  cancelarAnimacaoRevelacao,
  capturarDimensoesElemento,
  hidratarCacheSvgs,
  invalidarCachePalco,
  renderizarDesenho,
} from "./palco.js";

const estado = {
  tela: "carregando",
  revelado: false,
  temaPreferido: "auto",
  somAtivo: true,
  colecao: [],
  pacotes: [],
  pacotesSelecionados: [],
  rodadas: [],
  indiceRodada: 0,
  posicaoRegua: POSICAO_INICIAL,
  pontuacaoTotal: 0,
  rankingSalvoNestaPartida: false,
  posicaoDestacada: null,
  rankingCorrompido: false,
};

let fitaMetrica = null;
let timerPersistencia = null;
let fotosFichaAtuais = [];
let indiceFotoFicha = 0;
let nomeObjetoFichaAtual = "";
const mediaTemaSistema =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

const el = {
  cabecalho: document.getElementById("cabecalho"),
  cabecalhoPlacar: document.getElementById("cabecalho-placar"),
  subtitulo: document.getElementById("cabecalho-subtitulo"),
  placarRodadaPill: document.getElementById("placar-rodada-pill"),
  indicadorRodada: document.getElementById("indicador-rodada"),
  placarPontosCaixa: document.getElementById("placar-pontos-caixa"),
  indicadorPontos: document.getElementById("indicador-pontos"),
  btnReiniciar: document.getElementById("btn-reiniciar"),
  btnComoJogar: document.getElementById("btn-como-jogar"),
  btnRanking: document.getElementById("btn-ranking"),
  btnSom: document.getElementById("btn-som"),
  btnTema: document.getElementById("btn-tema"),

  telaCarregando: document.getElementById("tela-carregando"),
  carregandoBarra: document.getElementById("carregando-barra"),
  carregandoBarraPreenchimento: document.getElementById("carregando-barra-preenchimento"),
  carregandoStatus: document.getElementById("carregando-status"),
  carregandoPercentual: document.getElementById("carregando-percentual"),
  telaErro: document.getElementById("tela-erro"),
  mensagemErro: document.getElementById("mensagem-erro"),
  btnTentarNovamente: document.getElementById("btn-tentar-novamente"),

  telaRodada: document.getElementById("tela-rodada"),
  alertaLimite: document.getElementById("alerta-limite"),
  textoLimite: document.getElementById("texto-limite"),
  alertaExato: document.getElementById("alerta-exato"),
  textoExato: document.getElementById("texto-exato"),
  alertaTeto: document.getElementById("alerta-teto"),
  legendaGabarito: document.getElementById("legenda-gabarito"),
  legendaGabaritoTexto: document.querySelector(".legenda-gabarito-texto"),
  refNome: document.getElementById("ref-nome"),
  refAno: document.getElementById("ref-ano"),
  refAltura: document.getElementById("ref-altura"),
  btnFichaRodadaRef: document.getElementById("btn-ficha-rodada-ref"),
  silhuetaRef: document.getElementById("silhueta-ref"),
  alvoPapel: document.getElementById("alvo-papel"),
  alvoAno: document.getElementById("alvo-ano"),
  alvoNome: document.getElementById("alvo-nome"),
  alvoPalpiteEtiqueta: document.getElementById("alvo-palpite-etiqueta"),
  btnFichaRodadaAlvo: document.getElementById("btn-ficha-rodada-alvo"),
  silhuetaAlvo: document.getElementById("silhueta-alvo"),
  gabaritoReal: document.getElementById("gabarito-real"),
  badgeDiferencaPalco: document.getElementById("badge-diferenca-palco"),
  blocoRegua: document.getElementById("bloco-regua"),
  palpiteValor: document.getElementById("palpite-valor"),
  reguaMinLabel: document.getElementById("regua-min-label"),
  reguaMaxLabel: document.getElementById("regua-max-label"),
  btnDiminuir: document.getElementById("btn-diminuir"),
  btnAumentar: document.getElementById("btn-aumentar"),
  fitaJanela: document.getElementById("fita-janela"),
  fitaFaixa: document.getElementById("fita-faixa"),
  btnConfirmar: document.getElementById("btn-confirmar"),
  blocoResultadoRodada: document.getElementById("bloco-resultado-rodada"),
  revPalpiteValor: document.getElementById("rev-palpite-valor"),
  revRealValor: document.getElementById("rev-real-valor"),
  revDiferencaValor: document.getElementById("rev-diferenca-valor"),
  revPontosValor: document.getElementById("rev-pontos-valor"),
  btnProxima: document.getElementById("btn-proxima"),

  telaFim: document.getElementById("tela-fim"),
  fimPontuacao: document.getElementById("fim-pontuacao"),
  btnJogarNovamente: document.getElementById("btn-jogar-novamente"),
  blocoApelido: document.getElementById("bloco-apelido"),
  formApelido: document.getElementById("form-apelido"),
  inputApelido: document.getElementById("input-apelido"),
  erroApelido: document.getElementById("erro-apelido"),
  alertaRankingErro: document.getElementById("alerta-ranking-erro"),
  textoRankingErro: document.getElementById("texto-ranking-erro"),
  rankingFimVazio: document.getElementById("ranking-fim-vazio"),
  listaRankingFim: document.getElementById("lista-ranking-fim"),
  listaResumoRodadas: document.getElementById("lista-resumo-rodadas"),

  modalInstrucoes: document.getElementById("modal-instrucoes"),
  btnFecharInstrucoes: document.getElementById("btn-fechar-instrucoes"),
  btnEntendiInstrucoes: document.getElementById("btn-entendi-instrucoes"),

  modalRanking: document.getElementById("modal-ranking"),
  btnFecharRanking: document.getElementById("btn-fechar-ranking"),
  alertaModalRankingErro: document.getElementById("alerta-modal-ranking-erro"),
  textoModalRankingErro: document.getElementById("texto-modal-ranking-erro"),
  rankingModalVazio: document.getElementById("ranking-modal-vazio"),
  listaRankingModal: document.getElementById("lista-ranking-modal"),

  modalFicha: document.getElementById("modal-ficha"),
  modalFichaTitulo: document.getElementById("modal-ficha-titulo"),
  modalFichaAno: document.getElementById("modal-ficha-ano"),
  modalFichaAltura: document.getElementById("modal-ficha-altura"),
  modalFichaAvisoOculto: document.getElementById("modal-ficha-aviso-oculto"),
  modalFichaFotoBloco: document.getElementById("modal-ficha-foto-bloco"),
  modalFichaCarrossel: document.getElementById("modal-ficha-carrossel"),
  modalFichaTrilha: document.getElementById("modal-ficha-trilha"),
  btnFotoAnterior: document.getElementById("btn-foto-anterior"),
  btnFotoProxima: document.getElementById("btn-foto-proxima"),
  modalFichaFotoAnt: document.getElementById("modal-ficha-foto-ant"),
  modalFichaFoto: document.getElementById("modal-ficha-foto"),
  modalFichaFotoProx: document.getElementById("modal-ficha-foto-prox"),
  modalFichaFotoBarra: document.getElementById("modal-ficha-foto-barra"),
  modalFichaFotoPontos: document.getElementById("modal-ficha-foto-pontos"),
  modalFichaFotoContador: document.getElementById("modal-ficha-foto-contador"),
  modalFichaFotoCredito: document.getElementById("modal-ficha-foto-credito"),
  modalFichaDescricao: document.getElementById("modal-ficha-descricao"),
  modalFichaContexto: document.getElementById("modal-ficha-contexto"),
  modalFichaFonte: document.getElementById("modal-ficha-fonte"),
  btnFecharFicha: document.getElementById("btn-fechar-ficha"),
  btnOkFicha: document.getElementById("btn-ok-ficha"),

  modalReiniciar: document.getElementById("modal-reiniciar"),
  btnFecharReiniciar: document.getElementById("btn-fechar-reiniciar"),
  btnCancelarReiniciar: document.getElementById("btn-cancelar-reiniciar"),
  btnConfirmarReiniciar: document.getElementById("btn-confirmar-reiniciar"),

  telaPacotes: document.getElementById("tela-pacotes"),
  alertaReinicioPacotes: document.getElementById("alerta-reinicio-pacotes"),
  pacotesEtiquetaModo: document.getElementById("pacotes-etiqueta-modo"),
  btnPacotesTodos: document.getElementById("btn-pacotes-todos"),
  pacotesTotalObjetos: document.getElementById("pacotes-total-objetos"),
  listaPacotesSelecao: document.getElementById("lista-pacotes-selecao"),
  alertaErroPacotes: document.getElementById("alerta-erro-pacotes"),
  erroPacotes: document.getElementById("erro-pacotes"),
  pacotesResumoSelecao: document.getElementById("pacotes-resumo-selecao"),
  btnVoltarPartida: document.getElementById("btn-voltar-partida"),
  btnIniciarComPacotes: document.getElementById("btn-iniciar-com-pacotes"),
};

function mostrarTela(nome) {
  estado.tela = nome;
  el.telaCarregando.hidden = nome !== "carregando";
  el.telaErro.hidden = nome !== "erro";
  el.telaPacotes.hidden = nome !== "pacotes";
  el.telaRodada.hidden = nome !== "rodada";
  el.telaFim.hidden = nome !== "fim";

  const emRodada = nome === "rodada";
  el.cabecalho.classList.toggle("cabecalho-em-rodada", emRodada);
  el.cabecalhoPlacar.hidden = !emRodada;
  el.placarRodadaPill.hidden = !emRodada;
  el.placarPontosCaixa.hidden = !emRodada;
  el.btnReiniciar.hidden = !emRodada;
}

function atualizarCabecalhoPlacar(valorPontos = estado.pontuacaoTotal) {
  const num = Math.min(estado.indiceRodada + 1, TOTAL_RODADAS);
  el.indicadorRodada.textContent = `${num}/${TOTAL_RODADAS}`;
  el.indicadorPontos.textContent = `${formatarPontos(valorPontos)} pts`;
}

let animacaoContagemId = null;

function animarContagemPlacar(de, para, duracaoMs = 340) {
  if (animacaoContagemId !== null) {
    cancelAnimationFrame(animacaoContagemId);
    animacaoContagemId = null;
  }

  const movimentoReduzido =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (movimentoReduzido || Math.abs(para - de) < 0.05) {
    atualizarCabecalhoPlacar(para);
    return;
  }

  const inicio = performance.now();
  function passo(agora) {
    const t = Math.min(1, (agora - inicio) / duracaoMs);
    const k = 1 - Math.pow(1 - t, 3);
    const atual = de + (para - de) * k;
    el.indicadorPontos.textContent = `${formatarPontos(atual)} pts`;
    if (t < 1) {
      animacaoContagemId = requestAnimationFrame(passo);
    } else {
      animacaoContagemId = null;
      el.indicadorPontos.textContent = `${formatarPontos(para)} pts`;
    }
  }
  animacaoContagemId = requestAnimationFrame(passo);
}

function animarVooPontuacao({
  pontosRodada,
  pontuacaoAnterior,
  pontuacaoNova,
  foraDaMargem,
}) {
  const movimentoReduzido =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (movimentoReduzido || !el.btnFichaRodadaAlvo || !el.placarPontosCaixa) {
    atualizarCabecalhoPlacar(pontuacaoNova);
    return;
  }

  const origem = el.btnFichaRodadaAlvo.getBoundingClientRect();
  const destino = el.placarPontosCaixa.getBoundingClientRect();

  if (!origem.width || !destino.width) {
    atualizarCabecalhoPlacar(pontuacaoNova);
    return;
  }

  const x0 = origem.left + origem.width / 2;
  const y0 = origem.top + origem.height / 2;
  const x2 = destino.left + destino.width / 2;
  const y2 = destino.top + destino.height / 2;
  // Ponto de controle elevado para um arco parabólico dinâmico
  const x1 = (x0 + x2) / 2 - 40;
  const y1 = Math.min(y0, y2) - 90;

  const voador = document.createElement("span");
  voador.className = `ponto-voador${foraDaMargem ? " ponto-voador-erro" : ""}`;
  voador.textContent = `+${formatarPontos(pontosRodada)}`;
  document.body.appendChild(voador);

  const duracaoMs = 540;
  const inicio = performance.now();

  function quadro(agora) {
    const t = Math.min(1, (agora - inicio) / duracaoMs);
    // Ease-in-out cúbico
    const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const inv = 1 - k;
    const x = inv * inv * x0 + 2 * inv * k * x1 + k * k * x2;
    const y = inv * inv * y0 + 2 * inv * k * y1 + k * k * y2;
    const escala = 1.25 - 0.45 * k;
    const opacidade = t > 0.85 ? Math.max(0, 1 - (t - 0.85) / 0.15) : 1;

    voador.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${escala.toFixed(3)})`;
    voador.style.opacity = opacidade.toFixed(2);

    if (t < 1) {
      requestAnimationFrame(quadro);
    } else {
      voador.remove();
      el.placarPontosCaixa.classList.remove("placar-impacto");
      void el.placarPontosCaixa.offsetWidth;
      el.placarPontosCaixa.classList.add("placar-impacto");
      animarContagemPlacar(pontuacaoAnterior, pontuacaoNova, 360);
    }
  }

  requestAnimationFrame(quadro);
}

function aplicarTema(temaPreferido, { persistir = false } = {}) {
  estado.temaPreferido = temaPreferido;
  const efetivo = resolverTemaEfetivo(
    temaPreferido,
    Boolean(mediaTemaSistema?.matches),
  );

  if (efetivo === "escuro") {
    document.documentElement.setAttribute("data-tema", "escuro");
  } else {
    document.documentElement.removeAttribute("data-tema");
  }

  if (temaPreferido === "auto") {
    el.btnTema.innerHTML = obterIconeSvg("temaAuto");
    el.btnTema.setAttribute(
      "aria-label",
      `Tema automático (sistema ${efetivo}). Clique para tema claro`,
    );
    el.btnTema.title = `Tema: Automático (${efetivo}) — clique para Claro`;
  } else if (temaPreferido === "claro") {
    el.btnTema.innerHTML = obterIconeSvg("sol");
    el.btnTema.setAttribute("aria-label", "Tema claro. Clique para tema escuro");
    el.btnTema.title = "Tema: Claro — clique para Escuro";
  } else {
    el.btnTema.innerHTML = obterIconeSvg("lua");
    el.btnTema.setAttribute(
      "aria-label",
      "Tema escuro. Clique para tema automático",
    );
    el.btnTema.title = "Tema: Escuro — clique para Automático";
  }

  if (persistir) {
    salvarTemaPreferido(temaPreferido);
  }
}

function persistirPartidaAtual({ imediato = false } = {}) {
  if (estado.tela !== "rodada" || estado.rodadas.length === 0) {
    return;
  }
  if (timerPersistencia !== null) {
    clearTimeout(timerPersistencia);
    timerPersistencia = null;
  }
  if (imediato) {
    salvarPartidaEmAndamento(estado);
    return;
  }
  timerPersistencia = setTimeout(() => {
    timerPersistencia = null;
    if (estado.tela === "rodada" && estado.rodadas.length > 0) {
      salvarPartidaEmAndamento(estado);
    }
  }, 150);
}

function aplicarSom(ativo, { persistir = false } = {}) {
  estado.somAtivo = Boolean(ativo);
  definirSomAtivo(estado.somAtivo);
  el.btnSom.innerHTML = obterIconeSvg(estado.somAtivo ? "somLigado" : "somDesligado");
  el.btnSom.setAttribute("aria-pressed", String(estado.somAtivo));
  el.btnSom.setAttribute(
    "aria-label",
    estado.somAtivo ? "Desligar efeitos sonoros" : "Ligar efeitos sonoros",
  );
  el.btnSom.title = estado.somAtivo ? "Som ligado (clique para silenciar)" : "Som desligado (clique para ativar)";
  if (persistir) {
    salvarSomAtivo(estado.somAtivo);
  }
}

let carrosselAnimando = false;
let timerCarrossel = null;

function posicionarTrilhaCarrossel(deslocamentoPx = 0, animar = false) {
  el.modalFichaTrilha.classList.toggle("animando", animar);
  el.modalFichaTrilha.style.transform = `translate3d(calc(-33.333333% + ${deslocamentoPx}px), 0, 0)`;
}

function renderizarFotoCarrosselFicha() {
  if (timerCarrossel !== null) {
    clearTimeout(timerCarrossel);
    timerCarrossel = null;
  }
  carrosselAnimando = false;

  const total = fotosFichaAtuais.length;
  if (total === 0) {
    el.modalFichaFoto.removeAttribute("src");
    el.modalFichaFotoAnt.removeAttribute("src");
    el.modalFichaFotoProx.removeAttribute("src");
    el.modalFichaFotoBloco.hidden = true;
    return;
  }

  indiceFotoFicha = ((indiceFotoFicha % total) + total) % total;
  const idxAnt = (indiceFotoFicha - 1 + total) % total;
  const idxProx = (indiceFotoFicha + 1) % total;

  el.modalFichaFotoAnt.src = fotosFichaAtuais[idxAnt];
  el.modalFichaFoto.src = fotosFichaAtuais[indiceFotoFicha];
  el.modalFichaFotoProx.src = fotosFichaAtuais[idxProx];
  el.modalFichaFoto.alt = `Foto ${indiceFotoFicha + 1} de ${total} — ${nomeObjetoFichaAtual}`;

  posicionarTrilhaCarrossel(0, false);
  el.modalFichaFotoBloco.hidden = false;

  const temVarias = total > 1;
  el.btnFotoAnterior.hidden = !temVarias;
  el.btnFotoProxima.hidden = !temVarias;
  el.modalFichaFotoBarra.hidden = !temVarias;

  if (temVarias) {
    el.modalFichaFotoContador.textContent = `${indiceFotoFicha + 1} / ${total} · arraste para o lado`;
    el.modalFichaFotoPontos.replaceChildren();
    for (let i = 0; i < total; i += 1) {
      const ponto = document.createElement("span");
      ponto.className = `ficha-carrossel-ponto${i === indiceFotoFicha ? " ativo" : ""}`;
      el.modalFichaFotoPontos.appendChild(ponto);
    }
  }
}

function navegarFotoFicha(direcao) {
  if (fotosFichaAtuais.length <= 1 || carrosselAnimando) return;

  const movimentoReduzido =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (movimentoReduzido) {
    indiceFotoFicha = (indiceFotoFicha + direcao + fotosFichaAtuais.length) % fotosFichaAtuais.length;
    renderizarFotoCarrosselFicha();
    return;
  }

  carrosselAnimando = true;
  const larguraSlide = el.modalFichaCarrossel.clientWidth || 320;
  const destinoPx = direcao > 0 ? -larguraSlide : larguraSlide;

  posicionarTrilhaCarrossel(destinoPx, true);

  let concluido = false;
  const concluir = () => {
    if (concluido) return;
    concluido = true;
    el.modalFichaTrilha.removeEventListener("transitionend", aoTerminar);
    if (timerCarrossel !== null) {
      clearTimeout(timerCarrossel);
      timerCarrossel = null;
    }
    indiceFotoFicha = (indiceFotoFicha + direcao + fotosFichaAtuais.length) % fotosFichaAtuais.length;
    renderizarFotoCarrosselFicha();
  };

  const aoTerminar = (ev) => {
    if (ev.target === el.modalFichaTrilha && ev.propertyName === "transform") {
      concluir();
    }
  };

  el.modalFichaTrilha.addEventListener("transitionend", aoTerminar);
  timerCarrossel = setTimeout(concluir, 360);
}

function abrirModalFicha(objeto, { ocultarAlturaEFoto = false } = {}) {
  if (!objeto) return;

  nomeObjetoFichaAtual = objeto.nome;
  el.modalFichaTitulo.textContent = objeto.nome;
  el.modalFichaAno.textContent = objeto.ano;
  el.modalFichaDescricao.textContent = objeto.descricao;
  el.modalFichaContexto.textContent = objeto.contexto;

  if (ocultarAlturaEFoto) {
    el.modalFichaAltura.hidden = true;
    el.modalFichaAltura.textContent = "";
    el.modalFichaAvisoOculto.hidden = false;
    fotosFichaAtuais = [];
    indiceFotoFicha = 0;
    el.modalFichaFoto.removeAttribute("src");
    el.modalFichaFotoBloco.hidden = true;
    el.modalFichaFonte.hidden = true;
    el.modalFichaFonte.textContent = "";
  } else {
    el.modalFichaAltura.textContent = `Altura real: ${formatarAltura(objeto.alturaCm)}`;
    el.modalFichaAltura.hidden = false;
    el.modalFichaAvisoOculto.hidden = true;
    el.modalFichaFonte.textContent = `Fonte da medida: ${objeto.fonte}`;
    el.modalFichaFonte.hidden = false;

    const listaFotos =
      Array.isArray(objeto.imagensReais) && objeto.imagensReais.length > 0
        ? objeto.imagensReais
        : objeto.imagemReal
          ? [objeto.imagemReal]
          : [];

    fotosFichaAtuais = [...listaFotos];
    indiceFotoFicha = 0;
    el.modalFichaFotoCredito.textContent = objeto.creditoImagem || "";
    el.modalFichaFotoCredito.hidden = !objeto.creditoImagem;
    renderizarFotoCarrosselFicha();
  }

  if (!el.modalFicha.open) {
    el.modalFicha.showModal();
  }
}

function obterRodadaAtual() {
  return estado.rodadas[estado.indiceRodada] ?? null;
}

function atualizarAvisoLimite(noLimite, alturaRefCm) {
  if (!noLimite) {
    el.alertaLimite.hidden = true;
    return;
  }
  const { minimoCm, maximoCm } = obterLimitesRodada(alturaRefCm);
  el.textoLimite.textContent =
    noLimite === "min"
      ? `Limite mínimo da régua atingido: ${formatarAltura(minimoCm)} (0,1× a referência).`
      : `Limite máximo da régua atingido: ${formatarAltura(maximoCm)} (10× a referência).`;
  el.alertaLimite.hidden = false;
}

function atualizarVisualPalpite(noLimite = null, { tocarSom = false } = {}) {
  const rodada = obterRodadaAtual();
  if (!rodada) return;

  const palpiteCm = posicaoParaAlturaCm(
    estado.posicaoRegua,
    rodada.referencia.alturaCm,
  );
  const textoAltura = formatarAltura(palpiteCm);

  el.palpiteValor.textContent = textoAltura;
  el.alvoPalpiteEtiqueta.textContent = `Palpite: ${textoAltura}`;
  fitaMetrica?.atualizarPosicao(estado.posicaoRegua, textoAltura, { tocarSom });

  aplicarEscalaRodada(
    el.silhuetaRef,
    el.silhuetaAlvo,
    rodada.referencia.alturaCm,
    palpiteCm,
  );
  atualizarAvisoLimite(noLimite, rodada.referencia.alturaCm);
  persistirPartidaAtual();
}

async function abrirRodadaAtual({
  preservarPosicao = false,
  abrirJaRevelado = false,
} = {}) {
  cancelarAnimacaoRevelacao();
  const rodada = obterRodadaAtual();
  if (!rodada) return;

  estado.revelado = false;
  if (!preservarPosicao) {
    estado.posicaoRegua = POSICAO_INICIAL;
  }
  el.subtitulo.textContent = "Arraste a fita métrica para estimar a altura real";
  atualizarCabecalhoPlacar();

  const { referencia, alvo } = rodada;
  const { minimoCm, maximoCm } = obterLimitesRodada(referencia.alturaCm);

  el.alertaLimite.hidden = true;
  el.alertaExato.hidden = true;
  el.alertaTeto.hidden = true;
  el.legendaGabarito.hidden = true;
  el.blocoRegua.hidden = false;
  el.blocoResultadoRodada.hidden = true;

  el.silhuetaAlvo.classList.remove("silhueta-suave");
  el.gabaritoReal.classList.remove("pulso-exato", "gabarito-erro");
  el.legendaGabaritoTexto?.classList.remove("legenda-gabarito-erro");
  el.gabaritoReal.hidden = true;
  el.badgeDiferencaPalco.hidden = true;
  el.badgeDiferencaPalco.classList.remove("badge-diferenca-erro");

  el.refNome.textContent = referencia.nome;
  el.refAno.textContent = referencia.ano;
  el.refAltura.textContent = formatarAltura(referencia.alturaCm);
  el.alvoPapel.textContent = "Qual é a altura?";
  el.alvoAno.textContent = alvo.ano;
  el.alvoNome.textContent = alvo.nome;
  el.btnFichaRodadaRef.setAttribute(
    "aria-label",
    `Ver ficha técnica de ${referencia.nome}`,
  );
  el.btnFichaRodadaAlvo.setAttribute(
    "aria-label",
    `Ver ficha técnica de ${alvo.nome} (altura oculta)`,
  );
  el.reguaMinLabel.textContent = `Mín: ${formatarAltura(minimoCm)}`;
  el.reguaMaxLabel.textContent = `Máx: ${formatarAltura(maximoCm)}`;

  mostrarTela("rodada");

  const palpiteInicialCm = posicaoParaAlturaCm(
    estado.posicaoRegua,
    referencia.alturaCm,
  );
  fitaMetrica?.resetar(
    referencia.alturaCm,
    estado.posicaoRegua,
    formatarAltura(palpiteInicialCm),
  );

  await Promise.all([
    renderizarDesenho(
      el.silhuetaRef,
      referencia.caminhoSvg,
      `Silhueta de ${referencia.nome}`,
    ),
    renderizarDesenho(
      el.silhuetaAlvo,
      alvo.caminhoSvg,
      `Silhueta de ${alvo.nome}`,
    ),
    renderizarDesenho(
      el.gabaritoReal,
      alvo.caminhoSvg,
      `Gabarito na altura real de ${alvo.nome}`,
    ),
  ]);

  el.silhuetaRef.style.height = "0px";
  el.silhuetaRef.style.width = "0px";
  el.silhuetaAlvo.style.height = "0px";
  el.silhuetaAlvo.style.width = "0px";
  el.gabaritoReal.style.height = "0px";
  el.gabaritoReal.style.width = "0px";
  invalidarCachePalco();

  if (abrirJaRevelado && rodada.palpiteCm !== null) {
    revelarNaRodada(rodada, { animar: false });
  } else {
    atualizarVisualPalpite(null, { tocarSom: false });
  }
}

async function confirmarPalpite() {
  const rodada = obterRodadaAtual();
  if (!rodada || estado.revelado) return;
  fitaMetrica?.cancelarInercia();

  const dimRefInicio = capturarDimensoesElemento(el.silhuetaRef);
  const dimAlvoInicio = capturarDimensoesElemento(el.silhuetaAlvo);

  const palpiteCm = posicaoParaAlturaCm(
    estado.posicaoRegua,
    rodada.referencia.alturaCm,
  );
  const resultado = calcularResultadoRodada(palpiteCm, rodada.alvo.alturaCm);

  rodada.palpiteCm = palpiteCm;
  rodada.diferencaPercentual = resultado.diferencaPercentual;
  rodada.pontuacao = resultado.pontuacao;
  rodada.acertouExato = resultado.acertouExato;
  rodada.atingiuTeto = resultado.atingiuTeto;

  const pontuacaoAnterior = estado.pontuacaoTotal;
  estado.pontuacaoTotal = calcularPontuacaoPartida(
    estado.rodadas
      .slice(0, estado.indiceRodada + 1)
      .map((r) => r.pontuacao),
  );

  revelarNaRodada(rodada, { dimRefInicio, dimAlvoInicio, pontuacaoAnterior });
}

function revelarNaRodada(
  rodada,
  {
    dimRefInicio = null,
    dimAlvoInicio = null,
    animar = true,
    pontuacaoAnterior = estado.pontuacaoTotal,
  } = {},
) {
  estado.revelado = true;
  el.subtitulo.textContent = "Compare seu palpite com o gabarito real";
  atualizarCabecalhoPlacar(animar ? pontuacaoAnterior : estado.pontuacaoTotal);

  const { referencia, alvo } = rodada;

  el.alertaLimite.hidden = true;
  el.alertaExato.hidden = !rodada.acertouExato;
  if (rodada.acertouExato) {
    el.textoExato.textContent = `Palpite exato! Você acertou ${formatarAltura(alvo.alturaCm)} na mosca e somou 0,0 pontos nesta rodada.`;
  }
  el.alertaTeto.hidden = !rodada.atingiuTeto;

  el.legendaGabarito.hidden = false;
  el.alvoPapel.textContent = "Comparação";
  el.alvoPalpiteEtiqueta.textContent = `Real: ${formatarAltura(alvo.alturaCm)}`;
  el.btnFichaRodadaAlvo.setAttribute(
    "aria-label",
    `Ver ficha técnica completa de ${alvo.nome}`,
  );

  el.revPalpiteValor.textContent = formatarAltura(rodada.palpiteCm);
  el.revRealValor.textContent = formatarAltura(alvo.alturaCm);
  el.revDiferencaValor.textContent = formatarPercentual(rodada.diferencaPercentual);
  el.revPontosValor.textContent = `${formatarPontos(rodada.pontuacao)} pts`;

  const ehUltima = estado.indiceRodada === TOTAL_RODADAS - 1;
  el.btnProxima.textContent = ehUltima
    ? "Ver resultado da partida"
    : "Próxima rodada";

  el.blocoRegua.hidden = true;
  el.blocoResultadoRodada.hidden = false;

  const foraDaMargem = rodada.diferencaPercentual > LIMITE_SOM_POSITIVO_PCT;
  el.silhuetaAlvo.classList.add("silhueta-suave");
  el.gabaritoReal.classList.remove("pulso-exato");
  el.gabaritoReal.classList.toggle("gabarito-erro", foraDaMargem);
  el.legendaGabaritoTexto?.classList.toggle("legenda-gabarito-erro", foraDaMargem);
  el.gabaritoReal.hidden = false;

  el.badgeDiferencaPalco.textContent = formatarPercentual(rodada.diferencaPercentual);
  el.badgeDiferencaPalco.classList.toggle("badge-diferenca-erro", foraDaMargem);
  el.badgeDiferencaPalco.hidden = false;

  if (animar) {
    tocarAnimacaoRevelacao({
      diferencaPercentual: rodada.diferencaPercentual,
      acertouExato: rodada.acertouExato,
    });
    animarEscalaRevelacao({
      elRef: el.silhuetaRef,
      elPalpite: el.silhuetaAlvo,
      elGabarito: el.gabaritoReal,
      alturaRefCm: referencia.alturaCm,
      palpiteCm: rodada.palpiteCm,
      realCm: alvo.alturaCm,
      dimRefInicio,
      dimAlvoInicio,
      duracaoMs: 700,
      aoConcluir: () => {
        if (rodada.acertouExato) {
          void el.gabaritoReal.offsetWidth;
          el.gabaritoReal.classList.add("pulso-exato");
        }
        animarVooPontuacao({
          pontosRodada: rodada.pontuacao,
          pontuacaoAnterior,
          pontuacaoNova: estado.pontuacaoTotal,
          foraDaMargem,
        });
      },
    });
  } else {
    aplicarEscalaRevelacao(
      el.silhuetaRef,
      el.silhuetaAlvo,
      el.gabaritoReal,
      referencia.alturaCm,
      rodada.palpiteCm,
      alvo.alturaCm,
    );
  }

  persistirPartidaAtual({ imediato: true });
  el.btnProxima.focus();
}

function renderizarListaRanking(olElemento, vazioElemento, lista, posicaoDestacada = null) {
  olElemento.replaceChildren();
  const itens = Array.isArray(lista) ? lista : [];
  vazioElemento.hidden = itens.length > 0;

  itens.forEach((registro, idx) => {
    const pos = idx + 1;
    const li = document.createElement("li");
    li.className =
      posicaoDestacada === pos
        ? "ranking-item ranking-item-destaque"
        : "ranking-item";

    const spanPos = document.createElement("span");
    spanPos.className = "ranking-pos";
    spanPos.textContent = `${pos}º`;

    const spanApelido = document.createElement("span");
    spanApelido.className = "ranking-apelido";
    spanApelido.textContent = registro.apelido;

    const spanData = document.createElement("span");
    spanData.className = "ranking-data";
    spanData.textContent = formatarDataBr(registro.dataIso);

    const spanPts = document.createElement("span");
    spanPts.className = "ranking-pontos";
    spanPts.textContent = `${formatarPontos(registro.pontuacao)} pts`;

    li.append(spanPos, spanApelido, spanData, spanPts);
    olElemento.appendChild(li);
  });
}

function abrirModalInstrucoes() {
  if (!el.modalInstrucoes.open) {
    el.modalInstrucoes.showModal();
  }
}

function fecharModalInstrucoes() {
  if (el.modalInstrucoes.open) {
    el.modalInstrucoes.close();
  }
  marcarInstrucoesVistas();
}

function abrirModalRanking() {
  const leitura = lerRankingLocal();
  el.alertaModalRankingErro.hidden = !leitura.erro;
  if (leitura.erro) {
    el.textoModalRankingErro.textContent = leitura.erro;
  }
  renderizarListaRanking(
    el.listaRankingModal,
    el.rankingModalVazio,
    leitura.lista,
    null,
  );
  if (!el.modalRanking.open) {
    el.modalRanking.showModal();
  }
}

function abrirFimDePartida() {
  el.subtitulo.textContent = "Partida encerrada — veja seu desempenho";
  el.fimPontuacao.textContent = `${formatarPontos(estado.pontuacaoTotal)} pontos`;

  const leitura = lerRankingLocal();
  estado.rankingCorrompido = leitura.corrompido;
  estado.rankingSalvoNestaPartida = false;
  estado.posicaoDestacada = null;

  el.alertaRankingErro.hidden = !leitura.erro;
  if (leitura.erro) {
    el.textoRankingErro.textContent = leitura.erro;
  }

  const podeEntrar =
    !leitura.corrompido &&
    qualificaParaRanking(estado.pontuacaoTotal, leitura.lista);

  el.blocoApelido.hidden = !podeEntrar;
  el.inputApelido.value = "";
  el.erroApelido.hidden = true;
  el.erroApelido.textContent = "";

  renderizarListaRanking(
    el.listaRankingFim,
    el.rankingFimVazio,
    leitura.lista,
    null,
  );

  el.listaResumoRodadas.replaceChildren();
  for (const rodada of estado.rodadas) {
    const li = document.createElement("li");
    li.className = "lista-rodada-item";

    const num = document.createElement("span");
    num.className = "lista-rodada-num";
    num.textContent = `#${String(rodada.numero).padStart(2, "0")}`;

    const info = document.createElement("div");
    info.className = "lista-rodada-info";

    const nome = document.createElement("span");
    nome.className = "lista-rodada-nome";
    nome.textContent = rodada.alvo.nome;

    const detalhe = document.createElement("span");
    detalhe.className = "lista-rodada-detalhe";
    detalhe.textContent = `Real: ${formatarAltura(rodada.alvo.alturaCm)} · Erro: ${formatarPercentual(rodada.diferencaPercentual)}`;

    info.append(nome, detalhe);

    const pts = document.createElement("span");
    pts.className = "lista-rodada-pontos";
    pts.textContent = `${formatarPontos(rodada.pontuacao)} pts`;

    li.append(num, info, pts);
    el.listaResumoRodadas.appendChild(li);
  }

  limparPartidaEmAndamento();
  mostrarTela("fim");
  if (podeEntrar) {
    el.inputApelido.focus();
  } else {
    el.btnJogarNovamente.focus();
  }
}

function avancarRodada() {
  if (estado.indiceRodada >= TOTAL_RODADAS - 1) {
    abrirFimDePartida();
    return;
  }
  estado.indiceRodada += 1;
  abrirRodadaAtual();
}

let pacotesSelecionadosTela = new Set();
let resumosPacotesAtuais = [];
let modoReinicioPacotes = false;

function obterIdsPacotesMarcadosNaTela() {
  return resumosPacotesAtuais
    .filter((pacote) => pacotesSelecionadosTela.has(pacote.id))
    .map((pacote) => pacote.id);
}

function sincronizarEstadoTelaPacotes() {
  const marcados = obterIdsPacotesMarcadosNaTela();
  const totalPacotes = resumosPacotesAtuais.length;
  const todosMarcados = marcados.length === totalPacotes && totalPacotes > 0;

  el.btnPacotesTodos.classList.toggle("ativo", todosMarcados);
  el.btnPacotesTodos.setAttribute("aria-pressed", String(todosMarcados));

  const cartoes = el.listaPacotesSelecao.querySelectorAll(".pacote-cartao");
  for (const cartao of cartoes) {
    const id = cartao.dataset.pacoteId;
    const ativo = pacotesSelecionadosTela.has(id);
    cartao.classList.toggle("selecionado", ativo);
    cartao.setAttribute("aria-checked", String(ativo));
    const seloTexto = cartao.querySelector(".pacote-selo-texto");
    const seloIcone = cartao.querySelector(".pacote-selo-icone");
    if (seloTexto) {
      seloTexto.textContent = ativo ? "Selecionada" : "Incluir";
    }
    if (seloIcone) {
      seloIcone.innerHTML = ativo ? obterIconeSvg("check") : "+";
    }
  }

  const objetosSelecionados = resumosPacotesAtuais
    .filter((p) => pacotesSelecionadosTela.has(p.id))
    .reduce((acc, p) => acc + p.quantidadeObjetos, 0);

  if (marcados.length === 0) {
    el.pacotesResumoSelecao.textContent = "Nenhuma coleção selecionada.";
    el.erroPacotes.textContent = "Escolha pelo menos uma coleção para começar a partida.";
    el.alertaErroPacotes.hidden = false;
    el.btnIniciarComPacotes.disabled = true;
  } else {
    const rotuloColecao =
      marcados.length === 1
        ? `1 coleção selecionada (de ${totalPacotes})`
        : `${marcados.length} de ${totalPacotes} coleções selecionadas`;
    const rotuloObjeto = objetosSelecionados === 1 ? "objeto" : "objetos";
    el.pacotesResumoSelecao.textContent = `${rotuloColecao} · ${objetosSelecionados} ${rotuloObjeto} no sorteio`;
    el.alertaErroPacotes.hidden = true;
    el.erroPacotes.textContent = "";
    el.btnIniciarComPacotes.disabled = false;
  }
}

function abrirTelaPacotes({ modoReinicio = false } = {}) {
  resumosPacotesAtuais = construirResumoPacotes(estado.pacotes, estado.colecao, {
    limitePrevias: 4,
  });

  const totalObjetos = resumosPacotesAtuais.reduce(
    (acc, p) => acc + p.quantidadeObjetos,
    0,
  );
  el.pacotesTotalObjetos.textContent = `${totalObjetos} objetos`;

  modoReinicioPacotes = Boolean(modoReinicio && estado.rodadas.length > 0);
  el.alertaReinicioPacotes.hidden = !modoReinicioPacotes;
  el.pacotesEtiquetaModo.textContent = modoReinicioPacotes
    ? "Reiniciar partida"
    : "Nova partida";
  el.btnVoltarPartida.hidden = !modoReinicioPacotes;
  el.btnIniciarComPacotes.textContent = modoReinicioPacotes
    ? "Começar nova partida"
    : "Começar partida";

  pacotesSelecionadosTela =
    estado.pacotesSelecionados.length > 0
      ? new Set(estado.pacotesSelecionados)
      : new Set(resumosPacotesAtuais.map((p) => p.id));

  el.listaPacotesSelecao.replaceChildren();

  for (const pacote of resumosPacotesAtuais) {
    const cartao = document.createElement("button");
    cartao.type = "button";
    cartao.className = "pacote-cartao";
    cartao.setAttribute("role", "checkbox");
    cartao.dataset.pacoteId = pacote.id;

    const vitrine = document.createElement("div");
    vitrine.className = "pacote-vitrine";
    vitrine.setAttribute("aria-hidden", "true");

    const selo = document.createElement("span");
    selo.className = "pacote-cartao-selo";
    const seloIcone = document.createElement("span");
    seloIcone.className = "pacote-selo-icone";
    const seloTexto = document.createElement("span");
    seloTexto.className = "pacote-selo-texto";
    selo.append(seloIcone, seloTexto);

    const silhuetas = document.createElement("div");
    silhuetas.className = "pacote-vitrine-silhuetas";

    for (const previa of pacote.previas) {
      const slot = document.createElement("div");
      slot.className = "pacote-silhueta-slot";
      silhuetas.appendChild(slot);
      renderizarDesenho(slot, previa.caminhoSvg, "").catch(() => {
        // Falha isolada de prévia não impede o uso do cartão
      });
    }

    const chao = document.createElement("div");
    chao.className = "pacote-vitrine-chao";

    vitrine.append(selo, silhuetas, chao);

    const corpo = document.createElement("div");
    corpo.className = "pacote-cartao-corpo";

    const titulo = document.createElement("strong");
    titulo.className = "pacote-cartao-titulo";
    titulo.textContent = pacote.titulo;

    const metas = document.createElement("div");
    metas.className = "pacote-cartao-metas";

    const pillQtd = document.createElement("span");
    pillQtd.className = "pacote-meta-pill";
    pillQtd.textContent = `${pacote.quantidadeObjetos} ${pacote.quantidadeObjetos === 1 ? "objeto" : "objetos"}`;
    metas.appendChild(pillQtd);

    if (pacote.faixaAnos) {
      const pillAnos = document.createElement("span");
      pillAnos.className = "pacote-meta-pill";
      pillAnos.textContent = pacote.faixaAnos;
      metas.appendChild(pillAnos);
    }

    corpo.append(titulo, metas);
    cartao.append(vitrine, corpo);

    cartao.addEventListener("click", () => {
      if (pacotesSelecionadosTela.has(pacote.id)) {
        pacotesSelecionadosTela.delete(pacote.id);
      } else {
        pacotesSelecionadosTela.add(pacote.id);
      }
      sincronizarEstadoTelaPacotes();
    });

    el.listaPacotesSelecao.appendChild(cartao);
  }

  sincronizarEstadoTelaPacotes();
  mostrarTela("pacotes");
}

async function reiniciarPartida() {
  cancelarAnimacaoRevelacao();
  limparPartidaEmAndamento();
  if (estado.pacotes.length > 1) {
    abrirTelaPacotes({ modoReinicio: false });
  } else {
    await iniciarNovaPartida(estado.pacotes.map((p) => p.id));
  }
}

async function iniciarNovaPartida(idsPacotes = null) {
  const pacotesAlvo =
    Array.isArray(idsPacotes) && idsPacotes.length > 0
      ? idsPacotes
      : estado.pacotes.map((p) => p.id);

  const filtro = filtrarColecaoPorPacotes(estado.colecao, pacotesAlvo);
  if (!filtro.ok) {
    return { ok: false, erro: filtro.erro };
  }

  const sorteio = sortearPartida(filtro.objetos, { totalRodadas: TOTAL_RODADAS });
  if (!sorteio.ok) {
    return { ok: false, erro: sorteio.erro };
  }

  estado.pacotesSelecionados = pacotesAlvo;
  estado.rodadas = sorteio.rodadas.map((r) => ({
    ...r,
    palpiteCm: null,
    diferencaPercentual: null,
    pontuacao: null,
    acertouExato: false,
    atingiuTeto: false,
  }));
  estado.indiceRodada = 0;
  estado.pontuacaoTotal = 0;

  await abrirRodadaAtual();
  return { ok: true, erro: null };
}

async function inicializar() {
  preencherIconesEstaticos();
  el.btnDiminuir.innerHTML = obterIconeSvg("menos");
  el.btnAumentar.innerHTML = obterIconeSvg("mais");
  aplicarTema(lerTemaPreferido(), { persistir: false });
  aplicarSom(somEstaAtivo(), { persistir: false });

  const aoPrimeiroGestoAudio = () => {
    desbloquearAudioNoGesto();
  };
  window.addEventListener("pointerdown", aoPrimeiroGestoAudio, { passive: true });
  window.addEventListener("touchstart", aoPrimeiroGestoAudio, { passive: true });
  window.addEventListener("keydown", aoPrimeiroGestoAudio, { passive: true });

  mediaTemaSistema?.addEventListener?.("change", () => {
    if (estado.temaPreferido === "auto") {
      aplicarTema("auto", { persistir: false });
    }
  });

  el.modalFichaFoto.addEventListener("error", () => {
    if (fotosFichaAtuais.length > 1) {
      fotosFichaAtuais.splice(indiceFotoFicha, 1);
      renderizarFotoCarrosselFicha();
    } else {
      el.modalFichaFotoBloco.hidden = true;
    }
  });

  // Carrossel tátil cíclico fluido de 3 slides (acompanha o dedo 1:1 sem fechar o modal)
  let swipeFotoAtivo = false;
  let swipeFotoHorizontal = false;
  let swipeFotoPointerId = null;
  let swipeFotoInicioX = 0;
  let swipeFotoInicioY = 0;
  let swipeFotoDeltaX = 0;
  let swipeFotoUltimoX = 0;
  let swipeFotoUltimoTempoMs = 0;
  let swipeFotoVel = 0;

  el.btnFotoAnterior.addEventListener("click", (ev) => {
    ev.stopPropagation();
    navegarFotoFicha(-1);
  });

  el.btnFotoProxima.addEventListener("click", (ev) => {
    ev.stopPropagation();
    navegarFotoFicha(1);
  });

  el.modalFichaCarrossel.addEventListener("pointerdown", (ev) => {
    if (fotosFichaAtuais.length <= 1 || carrosselAnimando) return;
    if (ev.target === el.btnFotoAnterior || ev.target === el.btnFotoProxima) return;
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    swipeFotoAtivo = true;
    swipeFotoHorizontal = false;
    swipeFotoPointerId = ev.pointerId;
    swipeFotoInicioX = ev.clientX;
    swipeFotoInicioY = ev.clientY;
    swipeFotoUltimoX = ev.clientX;
    swipeFotoUltimoTempoMs = performance.now();
    swipeFotoDeltaX = 0;
    swipeFotoVel = 0;
    el.modalFichaCarrossel.classList.add("arrastando");
    el.modalFichaTrilha.classList.remove("animando");
    try {
      el.modalFichaCarrossel.setPointerCapture(ev.pointerId);
    } catch {
      // Ignora sem capture
    }
  });

  el.modalFichaCarrossel.addEventListener("pointermove", (ev) => {
    if (!swipeFotoAtivo || ev.pointerId !== swipeFotoPointerId) return;
    const dx = ev.clientX - swipeFotoInicioX;
    const dy = ev.clientY - swipeFotoInicioY;

    if (!swipeFotoHorizontal) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.2) {
        // Gesto vertical: devolve rolagem para o modal
        swipeFotoAtivo = false;
        swipeFotoPointerId = null;
        el.modalFichaCarrossel.classList.remove("arrastando");
        return;
      }
      swipeFotoHorizontal = true;
    }

    const agora = performance.now();
    const dt = Math.max(1, agora - swipeFotoUltimoTempoMs);
    swipeFotoVel = (ev.clientX - swipeFotoUltimoX) / dt;
    swipeFotoUltimoX = ev.clientX;
    swipeFotoUltimoTempoMs = agora;
    swipeFotoDeltaX = dx;

    const largura = el.modalFichaCarrossel.clientWidth || 320;
    const limitado = Math.max(-largura, Math.min(largura, dx));
    posicionarTrilhaCarrossel(limitado, false);
  });

  el.modalFichaCarrossel.addEventListener(
    "touchmove",
    (ev) => {
      if (swipeFotoAtivo && swipeFotoHorizontal) {
        ev.preventDefault();
      }
    },
    { passive: false },
  );

  function finalizarSwipeFoto(ev) {
    if (!swipeFotoAtivo || (ev && ev.pointerId !== swipeFotoPointerId)) return;
    swipeFotoAtivo = false;
    swipeFotoPointerId = null;
    el.modalFichaCarrossel.classList.remove("arrastando");

    const largura = el.modalFichaCarrossel.clientWidth || 320;
    const passouDistancia = Math.abs(swipeFotoDeltaX) >= largura * 0.2;
    const passouVelocidade = Math.abs(swipeFotoVel) >= 0.35 && Math.abs(swipeFotoDeltaX) >= 16;

    if (swipeFotoHorizontal && (passouDistancia || passouVelocidade)) {
      navegarFotoFicha(swipeFotoDeltaX < 0 ? 1 : -1);
    } else {
      posicionarTrilhaCarrossel(0, true);
    }

    swipeFotoHorizontal = false;
    swipeFotoDeltaX = 0;
    swipeFotoVel = 0;
  }

  el.modalFichaCarrossel.addEventListener("pointerup", finalizarSwipeFoto);
  el.modalFichaCarrossel.addEventListener("pointercancel", finalizarSwipeFoto);

  el.modalFicha.addEventListener("keydown", (ev) => {
    if (!el.modalFicha.open || fotosFichaAtuais.length <= 1) return;
    if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      navegarFotoFicha(-1);
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      navegarFotoFicha(1);
    }
  });

  el.btnSom.addEventListener("click", () => {
    const proximo = !estado.somAtivo;
    aplicarSom(proximo, { persistir: true });
    if (proximo) {
      tocarCliqueRegua(true);
    }
  });

  el.btnTema.addEventListener("click", () => {
    aplicarTema(proximoTema(estado.temaPreferido), { persistir: true });
  });

  el.btnFichaRodadaRef.addEventListener("click", () => {
    const rodada = obterRodadaAtual();
    if (rodada) abrirModalFicha(rodada.referencia, { ocultarAlturaEFoto: false });
  });

  el.btnFichaRodadaAlvo.addEventListener("click", () => {
    const rodada = obterRodadaAtual();
    if (rodada) abrirModalFicha(rodada.alvo, { ocultarAlturaEFoto: !estado.revelado });
  });

  function fecharModalFicha() {
    if (el.modalFicha.open) {
      el.modalFicha.close();
    }
  }
  el.btnFecharFicha.addEventListener("click", fecharModalFicha);
  el.btnOkFicha.addEventListener("click", fecharModalFicha);
  el.modalFicha.addEventListener("click", (ev) => {
    if (ev.target !== el.modalFicha) return;
    const rect = el.modalFicha.getBoundingClientRect();
    const clicouFora =
      ev.clientX < rect.left ||
      ev.clientX > rect.right ||
      ev.clientY < rect.top ||
      ev.clientY > rect.bottom;
    if (clicouFora) {
      fecharModalFicha();
    }
  });

  el.btnReiniciar.addEventListener("click", () => {
    if (estado.tela !== "rodada") return;
    if (estado.pacotes.length > 1) {
      abrirTelaPacotes({ modoReinicio: true });
      return;
    }
    const jaTemProgresso = estado.indiceRodada > 0 || estado.revelado;
    if (!jaTemProgresso) {
      reiniciarPartida();
      return;
    }
    if (!el.modalReiniciar.open) {
      el.modalReiniciar.showModal();
    }
  });

  el.btnPacotesTodos.addEventListener("click", () => {
    const todosMarcados =
      pacotesSelecionadosTela.size === resumosPacotesAtuais.length &&
      resumosPacotesAtuais.length > 0;
    if (todosMarcados) {
      pacotesSelecionadosTela.clear();
    } else {
      pacotesSelecionadosTela = new Set(resumosPacotesAtuais.map((p) => p.id));
    }
    sincronizarEstadoTelaPacotes();
  });

  el.btnVoltarPartida.addEventListener("click", () => {
    if (estado.rodadas.length > 0) {
      mostrarTela("rodada");
    }
  });

  el.btnIniciarComPacotes.addEventListener("click", async () => {
    const marcados = obterIdsPacotesMarcadosNaTela();
    if (marcados.length === 0) {
      sincronizarEstadoTelaPacotes();
      return;
    }

    cancelarAnimacaoRevelacao();
    limparPartidaEmAndamento();
    const res = await iniciarNovaPartida(marcados);
    if (!res.ok) {
      el.erroPacotes.textContent = res.erro;
      el.alertaErroPacotes.hidden = false;
    }
  });

  function fecharModalReiniciar() {
    if (el.modalReiniciar.open) {
      el.modalReiniciar.close();
    }
  }
  el.btnFecharReiniciar.addEventListener("click", fecharModalReiniciar);
  el.btnCancelarReiniciar.addEventListener("click", fecharModalReiniciar);
  el.btnConfirmarReiniciar.addEventListener("click", () => {
    fecharModalReiniciar();
    reiniciarPartida();
  });

  el.btnComoJogar.addEventListener("click", abrirModalInstrucoes);
  el.btnFecharInstrucoes.addEventListener("click", fecharModalInstrucoes);
  el.btnEntendiInstrucoes.addEventListener("click", fecharModalInstrucoes);
  el.modalInstrucoes.addEventListener("close", () => {
    marcarInstrucoesVistas();
    if (estado.rodadas.length === 0 && estado.pacotes.length > 1 && estado.tela !== "pacotes") {
      abrirTelaPacotes({ modoReinicio: false });
    }
  });

  el.btnRanking.addEventListener("click", abrirModalRanking);
  el.btnFecharRanking.addEventListener("click", () => {
    if (el.modalRanking.open) {
      el.modalRanking.close();
    }
  });

  el.formApelido.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (estado.rankingSalvoNestaPartida) return;

    const validacao = validarApelido(el.inputApelido.value);
    if (validacao.vazio) {
      el.erroApelido.hidden = true;
      el.erroApelido.textContent = "";
      return;
    }

    if (!validacao.ok) {
      el.erroApelido.textContent = validacao.motivo;
      el.erroApelido.hidden = false;
      el.inputApelido.focus();
      return;
    }

    el.erroApelido.hidden = true;
    const leitura = lerRankingLocal();
    const { lista, posicao } = inserirNoRanking(leitura.lista, {
      apelido: validacao.valor,
      pontuacao: estado.pontuacaoTotal,
    });

    const gravacao = salvarRankingLocal(lista, {
      bloqueadoPorCorrupcao: leitura.corrompido || estado.rankingCorrompido,
    });

    estado.rankingSalvoNestaPartida = true;
    estado.posicaoDestacada = posicao;
    el.blocoApelido.hidden = true;

    if (!gravacao.ok) {
      el.textoRankingErro.textContent = gravacao.erro;
      el.alertaRankingErro.hidden = false;
    } else {
      el.alertaRankingErro.hidden = true;
    }

    renderizarListaRanking(
      el.listaRankingFim,
      el.rankingFimVazio,
      lista,
      posicao,
    );
  });

  function ajustarPasso(direcao, rapido = false) {
    const passo = rapido ? PASSO_RAPIDO : PASSO_PADRAO;
    const { posicao, noLimite } = aplicarPassoRegua(
      estado.posicaoRegua,
      direcao,
      passo,
    );
    estado.posicaoRegua = posicao;
    atualizarVisualPalpite(noLimite, { tocarSom: true });
  }

  fitaMetrica = criarFitaMetrica({
    janelaEl: el.fitaJanela,
    faixaEl: el.fitaFaixa,
    aoMudar: (posicao, noLimite, opcoes) => {
      estado.posicaoRegua = posicao;
      atualizarVisualPalpite(noLimite, opcoes);
    },
    aoCruzarMarcacao: (principal) => {
      tocarCliqueRegua(principal);
    },
    aoConfirmar: confirmarPalpite,
    aoTeclaPasso: ajustarPasso,
  });

  el.btnDiminuir.addEventListener("click", (ev) => ajustarPasso(-1, ev.shiftKey));
  el.btnAumentar.addEventListener("click", (ev) => ajustarPasso(1, ev.shiftKey));

  document.addEventListener("keydown", (ev) => {
    if (estado.tela !== "rodada" || estado.revelado) return;
    if (
      el.modalFicha.open ||
      el.modalInstrucoes.open ||
      el.modalRanking.open ||
      el.modalReiniciar.open
    ) {
      return;
    }
    if (ev.target === el.fitaJanela) return;

    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
      ev.preventDefault();
      ajustarPasso(-1, ev.shiftKey);
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
      ev.preventDefault();
      ajustarPasso(1, ev.shiftKey);
    } else if (ev.key === "Home") {
      ev.preventDefault();
      estado.posicaoRegua = 0;
      atualizarVisualPalpite("min", { tocarSom: true });
    } else if (ev.key === "End") {
      ev.preventDefault();
      estado.posicaoRegua = 1;
      atualizarVisualPalpite("max", { tocarSom: true });
    }
  });

  el.btnConfirmar.addEventListener("click", confirmarPalpite);
  el.btnProxima.addEventListener("click", avancarRodada);
  el.btnJogarNovamente.addEventListener("click", () => {
    if (estado.pacotes.length > 1) {
      abrirTelaPacotes({ modoReinicio: false });
    } else {
      iniciarNovaPartida();
    }
  });
  el.btnTentarNovamente.addEventListener("click", carregarEIniciar);

  window.addEventListener("resize", () => {
    el.silhuetaRef.style.height = "0px";
  el.silhuetaRef.style.width = "0px";
  el.silhuetaAlvo.style.height = "0px";
  el.silhuetaAlvo.style.width = "0px";
  el.gabaritoReal.style.height = "0px";
  el.gabaritoReal.style.width = "0px";
  invalidarCachePalco();
    const rodada = obterRodadaAtual();
    if (!rodada || estado.tela !== "rodada") return;
    if (!estado.revelado) {
      atualizarVisualPalpite(null);
    } else if (rodada.palpiteCm != null) {
      aplicarEscalaRevelacao(
        el.silhuetaRef,
        el.silhuetaAlvo,
        el.gabaritoReal,
        rodada.referencia.alturaCm,
        rodada.palpiteCm,
        rodada.alvo.alturaCm,
      );
    }
  });

  await carregarEIniciar();

  if (!instrucoesJaVistas()) {
    abrirModalInstrucoes();
  }
}

function atualizarProgressoCarregamento({ percentual = 0, mensagem = "" } = {}) {
  const valor = Math.max(0, Math.min(100, Math.round(percentual)));
  if (el.carregandoBarra) {
    el.carregandoBarra.setAttribute("aria-valuenow", String(valor));
  }
  if (el.carregandoBarraPreenchimento) {
    el.carregandoBarraPreenchimento.style.width = `${valor}%`;
  }
  if (el.carregandoPercentual) {
    el.carregandoPercentual.textContent = `${valor}%`;
  }
  if (el.carregandoStatus && mensagem) {
    el.carregandoStatus.textContent = mensagem;
  }
}

async function carregarEIniciar() {
  atualizarProgressoCarregamento({ percentual: 0, mensagem: "Preparando pacotes…" });
  mostrarTela("carregando");
  const resultado = await carregarColecao({
    baseUrl: "./pacotes",
    aoProgresso: atualizarProgressoCarregamento,
  });
  if (!resultado.ok) {
    el.mensagemErro.textContent = resultado.erro;
    mostrarTela("erro");
    return;
  }
  estado.colecao = resultado.colecao;
  estado.pacotes = resultado.pacotes || [];
  estado.pacotesSelecionados = estado.pacotes.map((p) => p.id);
  hidratarCacheSvgs(resultado.svgsEmMemoria);

  const partidaSalva = restaurarPartidaEmAndamento(estado.colecao);
  if (partidaSalva) {
    estado.rodadas = partidaSalva.rodadas;
    estado.indiceRodada = partidaSalva.indiceRodada;
    estado.posicaoRegua = partidaSalva.posicaoRegua;
    estado.pontuacaoTotal = partidaSalva.pontuacaoTotal;
    await abrirRodadaAtual({
      preservarPosicao: true,
      abrirJaRevelado: partidaSalva.revelado,
    });
    return;
  }

  if (estado.pacotes.length <= 1) {
    const res = await iniciarNovaPartida();
    if (!res.ok) {
      el.mensagemErro.textContent = res.erro;
      mostrarTela("erro");
    }
  } else {
    abrirTelaPacotes({ modoReinicio: false });
  }
}

inicializar();
