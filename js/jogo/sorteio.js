import { TOTAL_RODADAS } from "./pontuacao.js";

export const RAZAO_MAXIMA_PAR = 10;
export const MAX_USO_COMO_ALVO = 1;
export const MAX_USO_TOTAL = 2;

function embaralhar(lista, randomFn) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function parDentroDaRazao(objetoA, objetoB, razaoMaxima = RAZAO_MAXIMA_PAR) {
  if (!objetoA || !objetoB || objetoA.id === objetoB.id) {
    return false;
  }
  const a = Number(objetoA.alturaCm);
  const b = Number(objetoB.alturaCm);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    return false;
  }
  const maior = Math.max(a, b);
  const menor = Math.min(a, b);
  return maior / menor <= razaoMaxima;
}

function ordenarSemRepeticaoConsecutiva(pares, randomFn) {
  const embaralhados = embaralhar(pares, randomFn);
  if (embaralhados.length <= 2) return embaralhados;

  const resultado = [];
  const restantes = [...embaralhados];

  while (restantes.length > 0) {
    const anterior = resultado[resultado.length - 1];
    const idsAnteriores = anterior
      ? new Set([anterior.referencia.id, anterior.alvo.id])
      : null;

    const idxSemConflito = idsAnteriores
      ? restantes.findIndex(
          (p) => !idsAnteriores.has(p.referencia.id) && !idsAnteriores.has(p.alvo.id),
        )
      : 0;

    const escolhidoIdx = idxSemConflito >= 0 ? idxSemConflito : 0;
    resultado.push(restantes.splice(escolhidoIdx, 1)[0]);
  }

  return resultado;
}

function tentarMontarPartida({
  itens,
  vizinhosPorId,
  totalRodadas,
  maxUsoTotal,
  randomFn,
  limiteTentativas = 8000,
}) {
  // Embaralhamento uniforme: todos os objetos (pequenos, médios e gigantes, de qualquer pacote/era)
  // têm a mesma chance de serem sorteados, sem viés pelos extremos.
  const candidatosAlvo = embaralhar(itens, randomFn);

  const escolhidos = [];
  const usoTotal = new Map();
  const usoAlvo = new Set();
  const paresUsados = new Set();
  let tentativas = 0;

  function chavePar(idA, idB) {
    return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
  }

  function buscar(indiceAlvoInicio) {
    if (escolhidos.length === totalRodadas) {
      return true;
    }
    if (tentativas >= limiteTentativas) {
      return false;
    }

    for (let i = indiceAlvoInicio; i < candidatosAlvo.length; i++) {
      const alvo = candidatosAlvo[i];
      if (usoAlvo.has(alvo.id)) continue;
      if ((usoTotal.get(alvo.id) ?? 0) >= maxUsoTotal) continue;

      const vizinhos = vizinhosPorId.get(alvo.id) ?? [];
      if (vizinhos.length === 0) continue;

      // Embaralha todos os vizinhos válidos (mesmo pacote ou pacotes/eras distantes dentro de <= 10x),
      // priorizando sempre objetos ainda não usados na partida e evitando alturas idênticas quando possível.
      const refsEmbaralhadas = embaralhar(vizinhos, randomFn).sort((a, b) => {
        const usoA = usoTotal.get(a.id) ?? 0;
        const usoB = usoTotal.get(b.id) ?? 0;
        if (usoA !== usoB) return usoA - usoB;

        const igualA = Math.abs(a.alturaCm - alvo.alturaCm) < 0.05 ? 1 : 0;
        const igualB = Math.abs(b.alturaCm - alvo.alturaCm) < 0.05 ? 1 : 0;
        return igualA - igualB;
      });

      for (const ref of refsEmbaralhadas) {
        if ((usoTotal.get(ref.id) ?? 0) >= maxUsoTotal) continue;
        const chave = chavePar(ref.id, alvo.id);
        if (paresUsados.has(chave)) continue;

        tentativas++;
        usoAlvo.add(alvo.id);
        usoTotal.set(alvo.id, (usoTotal.get(alvo.id) ?? 0) + 1);
        usoTotal.set(ref.id, (usoTotal.get(ref.id) ?? 0) + 1);
        paresUsados.add(chave);
        escolhidos.push({ referencia: ref, alvo });

        if (buscar(i + 1)) {
          return true;
        }

        escolhidos.pop();
        paresUsados.delete(chave);
        usoTotal.set(ref.id, usoTotal.get(ref.id) - 1);
        usoTotal.set(alvo.id, usoTotal.get(alvo.id) - 1);
        usoAlvo.delete(alvo.id);

        if (tentativas >= limiteTentativas) {
          return false;
        }
      }
    }

    return false;
  }

  return buscar(0) ? escolhidos : null;
}

export function sortearPartida(colecao, opcoes = {}) {
  const {
    totalRodadas = TOTAL_RODADAS,
    razaoMaxima = RAZAO_MAXIMA_PAR,
    randomFn = Math.random,
  } = opcoes;

  const itens = Array.isArray(colecao)
    ? colecao.filter((o) => o && o.id && Number.isFinite(o.alturaCm) && o.alturaCm > 0)
    : [];

  if (itens.length < totalRodadas) {
    return {
      ok: false,
      rodadas: [],
      erro: `Faltam objetos válidos na coleção para formar uma partida de ${totalRodadas} rodadas.`,
    };
  }

  // Pré-calcula vizinhos válidos (razão <= razaoMaxima) para cada objeto
  const vizinhosPorId = new Map();
  for (const obj of itens) {
    const compativeis = itens.filter((outro) =>
      parDentroDaRazao(obj, outro, razaoMaxima),
    );
    vizinhosPorId.set(obj.id, compativeis);
  }

  // 1ª tentativa (prioridade): ZERO repetição na partida (20 objetos 100% distintos)
  let escolhidos = null;
  if (itens.length >= totalRodadas * 2) {
    escolhidos = tentarMontarPartida({
      itens,
      vizinhosPorId,
      totalRodadas,
      maxUsoTotal: 1,
      randomFn,
      limiteTentativas: 6000,
    });
  }

  // 2ª tentativa (fallback automático para pacotes únicos com menos de 20 objetos):
  // prioriza objetos inéditos, máximo 1x como alvo e 2x no total.
  if (!escolhidos) {
    escolhidos = tentarMontarPartida({
      itens,
      vizinhosPorId,
      totalRodadas,
      maxUsoTotal: MAX_USO_TOTAL,
      randomFn,
      limiteTentativas: 8000,
    });
  }

  if (!escolhidos) {
    return {
      ok: false,
      rodadas: [],
      erro: `Não há pares válidos suficientes (razão de até ${razaoMaxima}x) na coleção para montar ${totalRodadas} rodadas.`,
    };
  }

  const ordemFinal = ordenarSemRepeticaoConsecutiva(escolhidos, randomFn).map((par, idx) => ({
    numero: idx + 1,
    referencia: par.referencia,
    alvo: par.alvo,
  }));

  return {
    ok: true,
    rodadas: ordemFinal,
    erro: null,
  };
}
