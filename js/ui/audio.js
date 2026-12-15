let contextoAudio = null;
let somAtivo = true;
let ultimoCliqueMs = 0;

function obterContextoAudio() {
  if (typeof window === "undefined") {
    return null;
  }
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

export function tocarAnimacaoRevelacao(acertouExato = false) {
  if (!somAtivo) return;

  const ctx = obterContextoAudio();
  if (!ctx) return;

  try {
    const t0 = ctx.currentTime;

    // 1. Varredura suave sincronizada com o movimento ease-in-out
    const sweep = ctx.createOscillator();
    const sweepGanho = ctx.createGain();
    const sweepFiltro = ctx.createBiquadFilter();

    sweep.type = "sine";
    sweep.frequency.setValueAtTime(240, t0);
    sweep.frequency.exponentialRampToValueAtTime(440, t0 + 0.32);
    sweep.frequency.exponentialRampToValueAtTime(392, t0 + 0.62);

    sweepFiltro.type = "lowpass";
    sweepFiltro.frequency.setValueAtTime(900, t0);

    sweepGanho.gain.setValueAtTime(0.0001, t0);
    sweepGanho.gain.linearRampToValueAtTime(0.045, t0 + 0.16);
    sweepGanho.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);

    sweep.connect(sweepFiltro);
    sweepFiltro.connect(sweepGanho);
    sweepGanho.connect(ctx.destination);

    sweep.start(t0);
    sweep.stop(t0 + 0.68);

    // 2. Acorde suave de resolução ao assentar na altura final
    const notas = acertouExato ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 523.25, 659.25];
    notas.forEach((freq, idx) => {
      const inicio = t0 + 0.44 + idx * 0.055;
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, inicio);

      ganho.gain.setValueAtTime(0.0001, inicio);
      ganho.gain.linearRampToValueAtTime(acertouExato ? 0.05 : 0.036, inicio + 0.025);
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
