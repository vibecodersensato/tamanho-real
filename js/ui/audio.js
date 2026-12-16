let contextoAudio = null;
let somAtivo = true;
let ultimoCliqueMs = 0;
let audioDesbloqueado = false;
let elementoDesbloqueio = null;

// WAV silencioso mínimo (1 amostra PCM) para ativar o canal de mídia no iOS Safari
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function configurarSessaoAudio(tipo) {
  if (typeof navigator !== "undefined" && navigator.audioSession) {
    try {
      if (navigator.audioSession.type !== tipo) {
        navigator.audioSession.type = tipo;
      }
    } catch {
      // Ignora se o navegador restringir a alteração da sessão de áudio
    }
  }
}

export function desbloquearAudioNoGesto() {
  if (!somAtivo || typeof window === "undefined") {
    return;
  }

  configurarSessaoAudio("playback");

  const ctx = obterContextoAudio();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  if (audioDesbloqueado || typeof Audio === "undefined") {
    return;
  }

  try {
    if (!elementoDesbloqueio) {
      elementoDesbloqueio = new Audio(SILENT_WAV_DATA_URI);
      elementoDesbloqueio.setAttribute("playsinline", "");
      elementoDesbloqueio.playsInline = true;
      elementoDesbloqueio.preload = "auto";
      elementoDesbloqueio.volume = 0.01;
    }
    const promessa = elementoDesbloqueio.play();
    if (promessa && typeof promessa.then === "function") {
      promessa
        .then(() => {
          audioDesbloqueado = true;
        })
        .catch(() => {
          // Tenta novamente no próximo gesto do usuário
        });
    } else {
      audioDesbloqueado = true;
    }
  } catch {
    // Degrada silenciosamente se o ambiente não suportar HTMLAudioElement
  }
}

function obterContextoAudio() {
  if (typeof window === "undefined") {
    return null;
  }
  configurarSessaoAudio("playback");
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!contextoAudio) {
    try {
      contextoAudio = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (contextoAudio.state === "suspended") {
    contextoAudio.resume().catch(() => {});
  }
  return contextoAudio;
}

export function definirSomAtivo(ativo) {
  somAtivo = Boolean(ativo);
  configurarSessaoAudio(somAtivo ? "playback" : "ambient");
}

export function obterSomAtivo() {
  return somAtivo;
}

export function tocarCliqueRegua(principal = false) {
  if (!somAtivo) return;

  const agoraMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (agoraMs - ultimoCliqueMs < 22) {
    return;
  }
  ultimoCliqueMs = agoraMs;

  const ctx = obterContextoAudio();
  if (!ctx) return;

  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    const filtro = ctx.createBiquadFilter();

    osc.type = "triangle";
    const freqInicial = principal ? 1450 : 1080;
    const freqFinal = principal ? 480 : 340;
    osc.frequency.setValueAtTime(freqInicial, t0);
    osc.frequency.exponentialRampToValueAtTime(freqFinal, t0 + 0.018);

    filtro.type = "bandpass";
    filtro.frequency.setValueAtTime(principal ? 1800 : 1350, t0);
    filtro.Q.setValueAtTime(1.4, t0);

    const pico = principal ? 0.095 : 0.055;
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(pico, t0 + 0.002);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.024);

    osc.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t0 + 0.028);
  } catch {
    // Degrada silenciosamente se o navegador bloquear o áudio
  }
}

export const LIMITE_SOM_POSITIVO_PCT = 20;

export function classificarSomRevelacao(diferencaPercentual, acertouExato = false) {
  if (acertouExato) {
    return "exato";
  }
  const dif = Number(diferencaPercentual);
  if (Number.isFinite(dif) && dif >= 0 && dif <= LIMITE_SOM_POSITIVO_PCT) {
    return "positivo";
  }
  return "negativo";
}

export function tocarAnimacaoRevelacao(opcoes = {}) {
  if (!somAtivo) return;

  const ctx = obterContextoAudio();
  if (!ctx) return;

  const normalizado =
    typeof opcoes === "boolean"
      ? { diferencaPercentual: opcoes ? 0 : 10, acertouExato: opcoes }
      : opcoes || {};
  const tipo = classificarSomRevelacao(
    normalizado.diferencaPercentual,
    Boolean(normalizado.acertouExato),
  );

  try {
    const t0 = ctx.currentTime;

    // 1. Varredura suave sincronizada com o redimensionamento ease-in-out
    const sweep = ctx.createOscillator();
    const sweepGanho = ctx.createGain();
    const sweepFiltro = ctx.createBiquadFilter();

    sweep.type = "sine";
    if (tipo === "negativo") {
      sweep.frequency.setValueAtTime(320, t0);
      sweep.frequency.exponentialRampToValueAtTime(260, t0 + 0.34);
      sweep.frequency.exponentialRampToValueAtTime(196, t0 + 0.62);
    } else {
      sweep.frequency.setValueAtTime(260, t0);
      sweep.frequency.exponentialRampToValueAtTime(440, t0 + 0.34);
      sweep.frequency.exponentialRampToValueAtTime(523.25, t0 + 0.56);
    }

    sweepFiltro.type = "lowpass";
    sweepFiltro.frequency.setValueAtTime(920, t0);

    sweepGanho.gain.setValueAtTime(0.0001, t0);
    sweepGanho.gain.linearRampToValueAtTime(0.04, t0 + 0.14);
    sweepGanho.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.62);

    sweep.connect(sweepFiltro);
    sweepFiltro.connect(sweepGanho);
    sweepGanho.connect(ctx.destination);

    sweep.start(t0);
    sweep.stop(t0 + 0.65);

    // 2. Desfecho positivo (0% a 20%) ou negativo (> 20%) ao assentar na escala final
    if (tipo === "negativo") {
      const notas = [
        { freq: 311.13, destino: 293.66, inicio: 0.42, duracao: 0.24 },
        { freq: 261.63, destino: 220.0, inicio: 0.58, duracao: 0.34 },
      ];
      for (const nota of notas) {
        const inicio = t0 + nota.inicio;
        const osc = ctx.createOscillator();
        const ganho = ctx.createGain();
        const filtro = ctx.createBiquadFilter();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(nota.freq, inicio);
        osc.frequency.exponentialRampToValueAtTime(nota.destino, inicio + nota.duracao);

        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(700, inicio);

        ganho.gain.setValueAtTime(0.0001, inicio);
        ganho.gain.linearRampToValueAtTime(0.052, inicio + 0.025);
        ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + nota.duracao);

        osc.connect(filtro);
        filtro.connect(ganho);
        ganho.connect(ctx.destination);

        osc.start(inicio);
        osc.stop(inicio + nota.duracao + 0.03);
      }
      return;
    }

    const notasPositivas =
      tipo === "exato" ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notasPositivas.forEach((freq, idx) => {
      const inicio = t0 + 0.42 + idx * 0.06;
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, inicio);

      ganho.gain.setValueAtTime(0.0001, inicio);
      ganho.gain.linearRampToValueAtTime(tipo === "exato" ? 0.055 : 0.048, inicio + 0.02);
      ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.36);

      osc.connect(ganho);
      ganho.connect(ctx.destination);

      osc.start(inicio);
      osc.stop(inicio + 0.39);
    });
  } catch {
    // Degrada silenciosamente se o navegador bloquear o áudio
  }
}
