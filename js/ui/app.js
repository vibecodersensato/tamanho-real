import { carregarColecao } from "../colecao/carregador-colecao.js";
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
import { obterIconeSvg, preencherIconesEstaticos } from "./icones.js";
import {
  aplicarEscalaRevelacao,
  aplicarEscalaRodada,
  renderizarDesenho,
} from "./palco.js";

const estado = {
  tela: "carregando",
  tema: "claro",
  colecao: [],
  rodadas: [],
  indiceRodada: 0,
  posicaoRegua: POSICAO_INICIAL,
  pontuacaoTotal: 0,
};

const el = {
  subtitulo: document.getElementById("cabecalho-subtitulo"),
  placarCabecalho: document.getElementById("placar-cabecalho"),
  indicadorRodada: document.getElementById("indicador-rodada"),
  indicadorPontos: document.getElementById("indicador-pontos"),
  btnTema: document.getElementById("btn-tema"),

  telaCarregando: document.getElementById("tela-carregando"),
  telaErro: document.getElementById("tela-erro"),
  mensagemErro: document.getElementById("mensagem-erro"),
  btnTentarNovamente: document.getElementById("btn-tentar-novamente"),

  telaRodada: document.getElementById("tela-rodada"),
  alertaLimite: document.getElementById("alerta-limite"),
  textoLimite: document.getElementById("texto-limite"),
  refNome: document.getElementById("ref-nome"),
  refAltura: document.getElementById("ref-altura"),
  silhuetaRef: document.getElementById("silhueta-ref"),
  alvoNome: document.getElementById("alvo-nome"),
  alvoPalpiteEtiqueta: document.getElementById("alvo-palpite-etiqueta"),
  silhuetaAlvo: document.getElementById("silhueta-alvo"),
  palpiteValor: document.getElementById("palpite-valor"),
  reguaMinLabel: document.getElementById("regua-min-label"),
  reguaMaxLabel: document.getElementById("regua-max-label"),
  btnDiminuir: document.getElementById("btn-diminuir"),
  btnAumentar: document.getElementById("btn-aumentar"),
  reguaInput: document.getElementById("regua-input"),
  btnConfirmar: document.getElementById("btn-confirmar"),

  telaRevelacao: document.getElementById("tela-revelacao"),
  alertaExato: document.getElementById("alerta-exato"),
  textoExato: document.getElementById("texto-exato"),
  alertaTeto: document.getElementById("alerta-teto"),
  revRefNome: document.getElementById("rev-ref-nome"),
  revRefAltura: document.getElementById("rev-ref-altura"),
  revSilhuetaRef: document.getElementById("rev-silhueta-ref"),
  revAlvoNome: document.getElementById("rev-alvo-nome"),
  revAlvoReal: document.getElementById("rev-alvo-real"),
  revSilhuetaPalpite: document.getElementById("rev-silhueta-palpite"),
  revGabaritoReal: document.getElementById("rev-gabarito-real"),
  revPalpiteValor: document.getElementById("rev-palpite-valor"),
  revRealValor: document.getElementById("rev-real-valor"),
  revDiferencaValor: document.getElementById("rev-diferenca-valor"),
  revPontosValor: document.getElementById("rev-pontos-valor"),
  fichaNome: document.getElementById("ficha-nome"),
  fichaAno: document.getElementById("ficha-ano"),
  fichaFotoBloco: document.getElementById("ficha-foto-bloco"),
  fichaFoto: document.getElementById("ficha-foto"),
  fichaFotoCredito: document.getElementById("ficha-foto-credito"),
  fichaDescricao: document.getElementById("ficha-descricao"),
  fichaContexto: document.getElementById("ficha-contexto"),
  fichaFonte: document.getElementById("ficha-fonte"),
  btnProxima: document.getElementById("btn-proxima"),

  telaFim: document.getElementById("tela-fim"),
  fimPontuacao: document.getElementById("fim-pontuacao"),
  btnJogarNovamente: document.getElementById("btn-jogar-novamente"),
  listaResumoRodadas: document.getElementById("lista-resumo-rodadas"),
};

function mostrarTela(nome) {
  estado.tela = nome;
  el.telaCarregando.hidden = nome !== "carregando";
  el.telaErro.hidden = nome !== "erro";
  el.telaRodada.hidden = nome !== "rodada";
  el.telaRevelacao.hidden = nome !== "revelacao";
  el.telaFim.hidden = nome !== "fim";

  el.placarCabecalho.hidden = nome !== "rodada" && nome !== "revelacao";
}

function atualizarCabecalhoPlacar() {
  const num = Math.min(estado.indiceRodada + 1, TOTAL_RODADAS);
  el.indicadorRodada.textContent = `Rodada ${num} de ${TOTAL_RODADAS}`;
  el.indicadorPontos.textContent = `${formatarPontos(estado.pontuacaoTotal)} pts`;
}

function aplicarTema(tema) {
  estado.tema = tema;
  if (tema === "escuro") {
    document.documentElement.setAttribute("data-tema", "escuro");
    el.btnTema.innerHTML = obterIconeSvg("sol");
    el.btnTema.setAttribute("aria-label", "Mudar para tema claro");
  } else {
    document.documentElement.removeAttribute("data-tema");
    el.btnTema.innerHTML = obterIconeSvg("lua");
    el.btnTema.setAttribute("aria-label", "Mudar para tema escuro");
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

function atualizarVisualPalpite(noLimite = null) {
  const rodada = obterRodadaAtual();
  if (!rodada) return;

  const palpiteCm = posicaoParaAlturaCm(
    estado.posicaoRegua,
    rodada.referencia.alturaCm,
  );
  const textoAltura = formatarAltura(palpiteCm);

  el.palpiteValor.textContent = textoAltura;
  el.alvoPalpiteEtiqueta.textContent = `Palpite: ${textoAltura}`;
  el.reguaInput.value = String(Math.round(estado.posicaoRegua * 1000));
  el.reguaInput.setAttribute("aria-valuetext", textoAltura);

  aplicarEscalaRodada(
    el.silhuetaRef,
    el.silhuetaAlvo,
    rodada.referencia.alturaCm,
    palpiteCm,
  );
  atualizarAvisoLimite(noLimite, rodada.referencia.alturaCm);
}

async function abrirRodadaAtual() {
  const rodada = obterRodadaAtual();
  if (!rodada) return;

  estado.posicaoRegua = POSICAO_INICIAL;
  el.subtitulo.textContent = "Ajuste a régua para estimar a altura real";
  atualizarCabecalhoPlacar();

  const { referencia, alvo } = rodada;
  const { minimoCm, maximoCm } = obterLimitesRodada(referencia.alturaCm);

  el.refNome.textContent = referencia.nome;
  el.refAltura.textContent = formatarAltura(referencia.alturaCm);
  el.alvoNome.textContent = alvo.nome;
  el.reguaMinLabel.textContent = `Mín: ${formatarAltura(minimoCm)}`;
  el.reguaMaxLabel.textContent = `Máx: ${formatarAltura(maximoCm)}`;
  el.alertaLimite.hidden = true;

  mostrarTela("rodada");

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
  ]);

  atualizarVisualPalpite(null);
}

async function confirmarPalpite() {
  const rodada = obterRodadaAtual();
  if (!rodada) return;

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

  estado.pontuacaoTotal = calcularPontuacaoPartida(
    estado.rodadas
      .slice(0, estado.indiceRodada + 1)
      .map((r) => r.pontuacao),
  );

  await abrirRevelacao(rodada);
}

async function abrirRevelacao(rodada) {
  el.subtitulo.textContent = "Compare seu palpite com o gabarito real";
  atualizarCabecalhoPlacar();

  const { referencia, alvo } = rodada;

  el.alertaExato.hidden = !rodada.acertouExato;
  if (rodada.acertouExato) {
    el.textoExato.textContent = `Palpite exato! Você acertou ${formatarAltura(alvo.alturaCm)} na mosca e somou 0,0 pontos nesta rodada.`;
  }
  el.alertaTeto.hidden = !rodada.atingiuTeto;

  el.revRefNome.textContent = referencia.nome;
  el.revRefAltura.textContent = formatarAltura(referencia.alturaCm);
  el.revAlvoNome.textContent = alvo.nome;
  el.revAlvoReal.textContent = `Real: ${formatarAltura(alvo.alturaCm)}`;

  el.revPalpiteValor.textContent = formatarAltura(rodada.palpiteCm);
  el.revRealValor.textContent = formatarAltura(alvo.alturaCm);
  el.revDiferencaValor.textContent = formatarPercentual(rodada.diferencaPercentual);
  el.revPontosValor.textContent = `${formatarPontos(rodada.pontuacao)} pts`;

  el.fichaNome.textContent = alvo.nome;
  el.fichaAno.textContent = alvo.ano;
  el.fichaDescricao.textContent = alvo.descricao;
  el.fichaContexto.textContent = alvo.contexto;
  el.fichaFonte.textContent = `Fonte da medida: ${alvo.fonte}`;

  if (alvo.imagemReal) {
    el.fichaFoto.src = alvo.imagemReal;
    el.fichaFoto.alt = `Foto real de ${alvo.nome}`;
    el.fichaFotoCredito.textContent = alvo.creditoImagem || "";
    el.fichaFotoCredito.hidden = !alvo.creditoImagem;
    el.fichaFotoBloco.hidden = false;
  } else {
    el.fichaFoto.removeAttribute("src");
    el.fichaFotoBloco.hidden = true;
  }

  const ehUltima = estado.indiceRodada === TOTAL_RODADAS - 1;
  el.btnProxima.textContent = ehUltima
    ? "Ver resultado da partida"
    : "Próxima rodada";

  mostrarTela("revelacao");

  await Promise.all([
    renderizarDesenho(
      el.revSilhuetaRef,
      referencia.caminhoSvg,
      `Silhueta de ${referencia.nome}`,
    ),
    renderizarDesenho(
      el.revSilhuetaPalpite,
      alvo.caminhoSvg,
      `Seu palpite para ${alvo.nome}`,
    ),
    renderizarDesenho(
      el.revGabaritoReal,
      alvo.caminhoSvg,
      `Gabarito na altura real de ${alvo.nome}`,
    ),
  ]);

  aplicarEscalaRevelacao(
    el.revSilhuetaRef,
    el.revSilhuetaPalpite,
    el.revGabaritoReal,
    referencia.alturaCm,
    rodada.palpiteCm,
    alvo.alturaCm,
  );

  el.revGabaritoReal.classList.remove("pulso-exato");
  if (rodada.acertouExato) {
    void el.revGabaritoReal.offsetWidth;
    el.revGabaritoReal.classList.add("pulso-exato");
  }

  el.btnProxima.focus();
}

function abrirFimDePartida() {
  el.subtitulo.textContent = "Partida encerrada — veja seu desempenho";
  el.fimPontuacao.textContent = `${formatarPontos(estado.pontuacaoTotal)} pontos`;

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

  mostrarTela("fim");
  el.btnJogarNovamente.focus();
}

function avancarRodada() {
  if (estado.indiceRodada >= TOTAL_RODADAS - 1) {
    abrirFimDePartida();
    return;
  }
  estado.indiceRodada += 1;
  abrirRodadaAtual();
}

async function iniciarNovaPartida() {
  const sorteio = sortearPartida(estado.colecao, { totalRodadas: TOTAL_RODADAS });
  if (!sorteio.ok) {
    el.mensagemErro.textContent = sorteio.erro;
    mostrarTela("erro");
    return;
  }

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
}

async function inicializar() {
  preencherIconesEstaticos();
  el.btnDiminuir.innerHTML = obterIconeSvg("menos");
  el.btnAumentar.innerHTML = obterIconeSvg("mais");
  aplicarTema("claro");

  el.fichaFoto.addEventListener("error", () => {
    el.fichaFotoBloco.hidden = true;
  });

  el.btnTema.addEventListener("click", () => {
    aplicarTema(estado.tema === "claro" ? "escuro" : "claro");
  });

  el.reguaInput.addEventListener("input", () => {
    const pos = Number(el.reguaInput.value) / 1000;
    estado.posicaoRegua = pos;
    const noLimite = pos <= 0 ? "min" : pos >= 1 ? "max" : null;
    atualizarVisualPalpite(noLimite);
  });

  function ajustarPasso(direcao, rapido = false) {
    const passo = rapido ? PASSO_RAPIDO : PASSO_PADRAO;
    const { posicao, noLimite } = aplicarPassoRegua(
      estado.posicaoRegua,
      direcao,
      passo,
    );
    estado.posicaoRegua = posicao;
    atualizarVisualPalpite(noLimite);
  }

  el.btnDiminuir.addEventListener("click", (ev) => ajustarPasso(-1, ev.shiftKey));
  el.btnAumentar.addEventListener("click", (ev) => ajustarPasso(1, ev.shiftKey));

  document.addEventListener("keydown", (ev) => {
    if (estado.tela !== "rodada") return;
    if (ev.target === el.reguaInput) return;

    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
      ev.preventDefault();
      ajustarPasso(-1, ev.shiftKey);
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
      ev.preventDefault();
      ajustarPasso(1, ev.shiftKey);
    } else if (ev.key === "Home") {
      ev.preventDefault();
      estado.posicaoRegua = 0;
      atualizarVisualPalpite("min");
    } else if (ev.key === "End") {
      ev.preventDefault();
      estado.posicaoRegua = 1;
      atualizarVisualPalpite("max");
    }
  });

  el.reguaInput.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
      ev.preventDefault();
      ajustarPasso(-1, ev.shiftKey);
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
      ev.preventDefault();
      ajustarPasso(1, ev.shiftKey);
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      confirmarPalpite();
    }
  });

  el.btnConfirmar.addEventListener("click", confirmarPalpite);
  el.btnProxima.addEventListener("click", avancarRodada);
  el.btnJogarNovamente.addEventListener("click", iniciarNovaPartida);
  el.btnTentarNovamente.addEventListener("click", carregarEIniciar);

  window.addEventListener("resize", () => {
    const rodada = obterRodadaAtual();
    if (!rodada) return;
    if (estado.tela === "rodada") {
      atualizarVisualPalpite(null);
    } else if (estado.tela === "revelacao" && rodada.palpiteCm != null) {
      aplicarEscalaRevelacao(
        el.revSilhuetaRef,
        el.revSilhuetaPalpite,
        el.revGabaritoReal,
        rodada.referencia.alturaCm,
        rodada.palpiteCm,
        rodada.alvo.alturaCm,
      );
    }
  });

  await carregarEIniciar();
}

async function carregarEIniciar() {
  mostrarTela("carregando");
  const resultado = await carregarColecao({ baseUrl: "./pacotes" });
  if (!resultado.ok) {
    el.mensagemErro.textContent = resultado.erro;
    mostrarTela("erro");
    return;
  }
  estado.colecao = resultado.colecao;
  await iniciarNovaPartida();
}

inicializar();
