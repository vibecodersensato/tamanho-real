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

  // Candidatos a alvo ordenados do mais restrito para o menos restrito (com empate embaralhado)
  const alvosEmbaralhados = embaralhar(itens, randomFn).sort(
    (a, b) => vizinhosPorId.get(a.id).length - vizinhosPorId.get(b.id).length,
  );

  const escolhidos = [];
  const usoTotal = new Map();
  const usoAlvo = new Set();
  const paresUsados = new Set();
  let tentativas = 0;
  const LIMITE_TENTATIVAS = 8000;

  function chavePar(idA, idB) {
    return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
  }

  function buscar(indiceAlvoInicio) {
    if (escolhidos.length === totalRodadas) {
      return true;
    }
    if (tentativas >= LIMITE_TENTATIVAS) {
      return false;
    }

    for (let i = indiceAlvoInicio; i < alvosEmbaralhados.length; i++) {
      const alvo = alvosEmbaralhados[i];
      if (usoAlvo.has(alvo.id)) continue;
      if ((usoTotal.get(alvo.id) ?? 0) >= MAX_USO_TOTAL) continue;

      const refsValidas = embaralhar(vizinhosPorId.get(alvo.id), randomFn);
      for (const ref of refsValidas) {
        if ((usoTotal.get(ref.id) ?? 0) >= MAX_USO_TOTAL) continue;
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

        if (tentativas >= LIMITE_TENTATIVAS) {
          return false;
        }
      }
    }

    return false;
  }

  const encontrou = buscar(0);
  if (!encontrou) {
    return {
      ok: false,
      rodadas: [],
      erro: `Não há pares válidos suficientes (razão de até ${razaoMaxima}x) na coleção para montar ${totalRodadas} rodadas.`,
    };
  }

  const ordemFinal = embaralhar(escolhidos, randomFn).map((par, idx) => ({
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
