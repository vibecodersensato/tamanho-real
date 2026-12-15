import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  anoValido,
  caminhoRelativoSeguro,
  svgConteudoSeguro,
  validarColecao,
} from "../js/colecao/validador-colecao.js";

const PACOTE_BASE = {
  id: "classicos",
  pastaSvg: "classicos/svg",
  pastaImagens: "classicos/imagens",
};

function criarObjetoValido(sobrescritas = {}) {
  return {
    pacoteId: "classicos",
    id: "eniac",
    nome: "ENIAC",
    alturaCm: 240,
    ano: "1945",
    descricao: "Primeiro computador eletrônico digital de uso geral.",
    contexto: "Ocupava uma sala inteira na Universidade da Pensilvânia.",
    fonte: "Computer History Museum",
    svg: "eniac.svg",
    imagem: "eniac/01.jpg",
    creditoImagem: "U.S. Army Photo — Domínio Público",
    ...sobrescritas,
  };
}

describe("validador-colecao", () => {
  it("valida caminhos relativos seguros e bloqueia travessia ou URLs absolutas", () => {
    assert.equal(caminhoRelativoSeguro("eniac.svg"), true);
    assert.equal(caminhoRelativoSeguro("eniac/01.jpg"), true);
    assert.equal(caminhoRelativoSeguro("../segredo.svg"), false);
    assert.equal(caminhoRelativoSeguro("/etc/passwd"), false);
    assert.equal(caminhoRelativoSeguro("https://exemplo.com/a.svg"), false);
    assert.equal(caminhoRelativoSeguro("a\\b.svg"), false);
  });

  it("valida conteúdo SVG seguro e rejeita script ou manipuladores inline", () => {
    assert.equal(
      svgConteudoSeguro('<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>'),
      true,
    );
    assert.equal(
      svgConteudoSeguro('<svg><script>alert(1)</script></svg>'),
      false,
    );
    assert.equal(
      svgConteudoSeguro('<svg onload="alert(1)"></svg>'),
      false,
    );
    assert.equal(svgConteudoSeguro("<div>não é svg</div>"), false);
  });

  it("aceita anos inteiros, aproximados e a.C., rejeitando valores vazios ou sem dígito", () => {
    assert.equal(anoValido("1956"), true);
    assert.equal(anoValido("c. 1945"), true);
    assert.equal(anoValido("2400 a.C."), true);
    assert.equal(anoValido(""), false);
    assert.equal(anoValido("desconhecido"), false);
  });

  it("aceita objeto completo com ou sem imagem opcional", async () => {
    const comFoto = criarObjetoValido();
    const semFoto = criarObjetoValido({
      id: "game-boy",
      nome: "Game Boy",
      svg: "game-boy.svg",
      imagem: "",
      creditoImagem: "",
    });

    const resultado = await validarColecao([
      { pacote: PACOTE_BASE, itens: [comFoto, semFoto] },
    ]);

    assert.equal(resultado.colecao.length, 2);
    assert.equal(resultado.descartados.length, 0);
    assert.equal(resultado.avisos.length, 0);
    assert.equal(resultado.colecao[0].imagemReal, "classicos/imagens/eniac/01.jpg");
    assert.equal(resultado.colecao[1].imagemReal, null);
  });

  it("descarta objetos com campos obrigatórios ausentes ou inválidos registrando o motivo", async () => {
    const itens = [
      criarObjetoValido({ id: "sem-altura", nome: "Sem Altura", alturaCm: null }),
      criarObjetoValido({ id: "altura-zero", nome: "Altura Zero", alturaCm: 0 }),
      criarObjetoValido({ id: "sem-ano", nome: "Sem Ano", ano: "" }),
      criarObjetoValido({ id: "sem-descricao", nome: "Sem Desc", descricao: "" }),
      criarObjetoValido({ id: "sem-contexto", nome: "Sem Contexto", contexto: "" }),
      criarObjetoValido({ id: "sem-fonte", nome: "Sem Fonte", fonte: "" }),
      criarObjetoValido({ id: "svg-traversal", nome: "SVG Ruim", svg: "../x.svg" }),
    ];

    const resultado = await validarColecao([{ pacote: PACOTE_BASE, itens }]);
    assert.equal(resultado.colecao.length, 0);
    assert.equal(resultado.descartados.length, 7);
    for (const descarte of resultado.descartados) {
      assert.ok(descarte.itemId);
      assert.ok(descarte.motivo.length > 0);
    }
  });

  it("descarta objeto duplicado no mesmo pacote ou entre pacotes, mantendo o primeiro", async () => {
    const primeiro = criarObjetoValido();
    const duplicadoMesmoId = criarObjetoValido({ nome: "ENIAC Repetido" });
    const duplicadoMesmoNome = criarObjetoValido({
      id: "outro-id",
      nome: "  eniac ",
    });

    const resultado = await validarColecao([
      { pacote: PACOTE_BASE, itens: [primeiro, duplicadoMesmoId] },
      {
        pacote: { ...PACOTE_BASE, id: "pacote-2" },
        itens: [duplicadoMesmoNome],
      },
    ]);

    assert.equal(resultado.colecao.length, 1);
    assert.equal(resultado.colecao[0].nome, "ENIAC");
    assert.equal(resultado.descartados.length, 2);
    assert.match(resultado.descartados[0].motivo, /duplicado/i);
    assert.match(resultado.descartados[1].motivo, /duplicado/i);
  });

  it("mantém objeto elegível sem foto quando a imagem opcional falha, gerando apenas aviso", async () => {
    const item = criarObjetoValido();
    const resultado = await validarColecao(
      [{ pacote: PACOTE_BASE, itens: [item] }],
      {
        verificarSvg: async () => ({
          ok: true,
          conteudo: '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
        }),
        verificarImagem: async () => ({ ok: false, motivo: "HTTP 404" }),
      },
    );

    assert.equal(resultado.colecao.length, 1);
    assert.equal(resultado.colecao[0].imagemReal, null);
    assert.equal(resultado.colecao[0].creditoImagem, "");
    assert.equal(resultado.descartados.length, 0);
    assert.equal(resultado.avisos.length, 1);
  });

  it("descarta objeto quando o SVG não existe ou contém script", async () => {
    const itemA = criarObjetoValido({ id: "a", nome: "Objeto A", svg: "a.svg" });
    const itemB = criarObjetoValido({ id: "b", nome: "Objeto B", svg: "b.svg" });

    const resultado = await validarColecao(
      [{ pacote: PACOTE_BASE, itens: [itemA, itemB] }],
      {
        verificarSvg: async (caminho) => {
          if (caminho.endsWith("a.svg")) {
            return { ok: false, motivo: "Arquivo SVG não encontrado." };
          }
          return {
            ok: true,
            conteudo: "<svg><script>alert(1)</script></svg>",
          };
        },
      },
    );

    assert.equal(resultado.colecao.length, 0);
    assert.equal(resultado.descartados.length, 2);
  });
});
