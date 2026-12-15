import test from "node:test";
import assert from "node:assert/strict";
import {
  construirResumoPacotes,
  extrairAnoNumerico,
  selecionarPreviasPacote,
} from "../js/colecao/resumo-pacotes.js";

test("extrairAnoNumerico extrai anos simples, aproximados, a.C. e rejeita entradas inválidas", () => {
  assert.equal(extrairAnoNumerico("1945"), 1945);
  assert.equal(extrairAnoNumerico("c. 1973"), 1973);
  assert.equal(extrairAnoNumerico("c. 200 a.C."), -200);
  assert.equal(extrairAnoNumerico("c. 800"), 800);
  assert.equal(extrairAnoNumerico("Década de 1980 (1984)"), 1980);
  assert.equal(extrairAnoNumerico(2007), 2007);
  assert.equal(extrairAnoNumerico("Desconhecido"), null);
  assert.equal(extrairAnoNumerico(""), null);
  assert.equal(extrairAnoNumerico(null), null);
});

test("selecionarPreviasPacote distribui até 4 objetos por altura crescente", () => {
  const objetos = [
    { id: "d", nome: "D", alturaCm: 240, caminhoSvg: "d.svg" },
    { id: "a", nome: "A", alturaCm: 5, caminhoSvg: "a.svg" },
    { id: "f", nome: "F", alturaCm: 90, caminhoSvg: "f.svg" },
    { id: "b", nome: "B", alturaCm: 20, caminhoSvg: "b.svg" },
    { id: "c", nome: "C", alturaCm: 45, caminhoSvg: "c.svg" },
    { id: "e", nome: "E", alturaCm: 150, caminhoSvg: "e.svg" },
    { id: "sem-svg", nome: "Sem SVG", alturaCm: 10, caminhoSvg: "" },
  ];

  const previas = selecionarPreviasPacote(objetos, 4);
  assert.equal(previas.length, 4);
  assert.equal(previas[0].id, "a");
  assert.equal(previas[previas.length - 1].id, "d");
  assert.ok(previas.every((p) => p.caminhoSvg.endsWith(".svg")));
});

test("selecionarPreviasPacote retorna todos quando há menos objetos que o limite", () => {
  const objetos = [
    { id: "b", nome: "B", alturaCm: 50, caminhoSvg: "b.svg" },
    { id: "a", nome: "A", alturaCm: 10, caminhoSvg: "a.svg" },
  ];
  const previas = selecionarPreviasPacote(objetos, 4);
  assert.deepEqual(
    previas.map((p) => p.id),
    ["a", "b"],
  );
});

test("construirResumoPacotes calcula contagem, faixa de anos e prévias por pacote", () => {
  const pacotes = [
    { id: "classicos", titulo: "Clássicos" },
    { id: "unico", titulo: "Ano Único" },
    { id: "vazio", titulo: "Vazio" },
  ];
  const colecao = [
    { id: "o1", pacoteId: "classicos", nome: "ENIAC", ano: "1945", alturaCm: 240, caminhoSvg: "1.svg" },
    { id: "o2", pacoteId: "classicos", nome: "iPhone", ano: "2007", alturaCm: 11.5, caminhoSvg: "2.svg" },
    { id: "o3", pacoteId: "classicos", nome: "Altair", ano: "c. 1975", alturaCm: 18, caminhoSvg: "3.svg" },
    { id: "o4", pacoteId: "unico", nome: "Switch", ano: "2017", alturaCm: 10.2, caminhoSvg: "4.svg" },
  ];

  const resumos = construirResumoPacotes(pacotes, colecao);
  assert.equal(resumos.length, 3);

  assert.equal(resumos[0].quantidadeObjetos, 3);
  assert.equal(resumos[0].anoMin, 1945);
  assert.equal(resumos[0].anoMax, 2007);
  assert.equal(resumos[0].faixaAnos, "1945–2007");
  assert.equal(resumos[0].previas.length, 3);

  assert.equal(resumos[1].quantidadeObjetos, 1);
  assert.equal(resumos[1].faixaAnos, "2017");

  assert.equal(resumos[2].quantidadeObjetos, 0);
  assert.equal(resumos[2].faixaAnos, null);
  assert.deepEqual(resumos[2].previas, []);
});
