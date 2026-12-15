import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  gerarIdObjeto,
  parsearAlturaCm,
  parsearDetalhesObjetoMarkdown,
  parsearPacoteMarkdown,
} from "../js/colecao/parser-pacote.js";

describe("parser-pacote", () => {
  it("gera identificadores em kebab-case sem acentos", () => {
    assert.equal(gerarIdObjeto("IBM RAMAC 305"), "ibm-ramac-305");
    assert.equal(gerarIdObjeto("Ábaco Chinês"), "abaco-chines");
  });

  it("interpreta alturas válidas com ponto ou vírgula e rejeita inválidas", () => {
    assert.equal(parsearAlturaCm("40"), 40);
    assert.equal(parsearAlturaCm("40,5"), 40.5);
    assert.equal(parsearAlturaCm("152.4"), 152.4);
    assert.equal(parsearAlturaCm(12.3), 12.3);
    assert.equal(parsearAlturaCm("0"), null);
    assert.equal(parsearAlturaCm("-10"), null);
    assert.equal(parsearAlturaCm("40 cm"), null);
    assert.equal(parsearAlturaCm(""), null);
  });

  it("extrai múltiplos objetos com campos obrigatórios e opcionais", () => {
    const markdown = `# Pacote de Teste

## ENIAC
- id: eniac
- altura_cm: 240,0
- ano: 1945
- descricao: Primeiro computador eletrônico digital de uso geral.
- contexto: Ocupava uma sala inteira na Universidade da Pensilvânia.
- fonte: Computer History Museum
- svg: eniac.svg
- imagem: eniac/01.jpg
- credito_imagem: U.S. Army Photo — Domínio Público

## Game Boy
- altura_cm: 14.8
- ano: 1989
- descricao: Console portátil monocromático.
- contexto: Popularizou jogos portáteis com pilhas comuns.
- fonte: Especificação oficial Nintendo
- svg: game-boy.svg
`;

    const resultado = parsearPacoteMarkdown(markdown, "teste");
    assert.equal(resultado.erros.length, 0);
    assert.equal(resultado.itens.length, 2);

    assert.equal(resultado.itens[0].id, "eniac");
    assert.equal(resultado.itens[0].alturaCm, 240);
    assert.equal(resultado.itens[0].imagem, "eniac/01.jpg");
    assert.equal(
      resultado.itens[0].creditoImagem,
      "U.S. Army Photo — Domínio Público",
    );

    assert.equal(resultado.itens[1].id, "game-boy");
    assert.equal(resultado.itens[1].alturaCm, 14.8);
    assert.equal(resultado.itens[1].imagem, "");
  });

  it("aceita chaves com acentos ou variações e linhas de continuação indentadas", () => {
    const markdown = `## Ábaco
- Altura: 22,5
- Ano invenção: c. 2400 a.C.
- Descrição: Instrumento manual de cálculo com contas deslizantes.
- Contexto histórico: Usado por milênios no comércio
  em diferentes civilizações antigas.
- Fonte altura: Museu de História da Ciência
- Arquivo SVG: abaco.svg
`;

    const resultado = parsearPacoteMarkdown(markdown, "antigos");
    assert.equal(resultado.erros.length, 0);
    assert.equal(resultado.itens.length, 1);
    assert.equal(resultado.itens[0].alturaCm, 22.5);
    assert.equal(resultado.itens[0].ano, "c. 2400 a.C.");
    assert.match(resultado.itens[0].contexto, /civilizações antigas/);
  });

  it("retorna erro explícito quando o arquivo está vazio ou sem blocos de objeto", () => {
    const vazio = parsearPacoteMarkdown("   ", "vazio");
    assert.equal(vazio.itens.length, 0);
    assert.equal(vazio.erros.length, 1);

    const semObjetos = parsearPacoteMarkdown("# Só título\nTexto solto", "sem-itens");
    assert.equal(semObjetos.itens.length, 0);
    assert.equal(semObjetos.erros.length, 1);
  });

  it("interpreta arquivo detalhes.md individual com contorno.svg padrão", () => {
    const detalhes = `# Altair 8800

- altura_cm: 17,8
- ano: 1975
- descricao: Kit de microcomputador programado por chaves.
- contexto: Inspirou a primeira geração de clubes de informática.
- fonte: MITS Altair 8800 Manual
- imagem: imagens/01.jpg
- credito_imagem: Wikimedia Commons
`;

    const { item, erro } = parsearDetalhesObjetoMarkdown(
      detalhes,
      "classicos",
      "altair-8800",
    );
    assert.equal(erro, null);
    assert.equal(item.id, "altair-8800");
    assert.equal(item.nome, "Altair 8800");
    assert.equal(item.alturaCm, 17.8);
    assert.equal(item.svg, "contorno.svg");
    assert.equal(item.imagem, "imagens/01.jpg");
  });
});
