import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  carregarColecao,
  filtrarColecaoPorPacotes,
} from "../js/colecao/carregador-colecao.js";

const DIR_ATUAL = fileURLToPath(new URL(".", import.meta.url));
const DIR_APP = resolve(DIR_ATUAL, "..");

function criarFetchEmMemoria(mapa) {
  return async (url, opcoes = {}) => {
    if (!(url in mapa)) {
      return { ok: false, status: 404, text: async () => "", json: async () => null };
    }
    const valor = mapa[url];
    if (opcoes.method === "HEAD") {
      return { ok: true, status: 200 };
    }
    return {
      ok: true,
      status: 200,
      text: async () => (typeof valor === "string" ? valor : JSON.stringify(valor)),
      json: async () => (typeof valor === "string" ? JSON.parse(valor) : valor),
    };
  };
}

function criarLoggerEspiao() {
  const mensagens = [];
  return {
    mensagens,
    warn(msg) {
      mensagens.push(String(msg));
    },
  };
}

const SVG_VALIDO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';

describe("carregador-colecao", () => {
  it("carrega múltiplos pacotes autocontidos sem alterar regras e resolve caminhos relativos", async () => {
    const fetchFn = criarFetchEmMemoria({
      "./pacotes/pacotes.json": {
        pacotes: [
          { id: "p1", titulo: "Pacote 1", pasta: "p1" },
          { id: "p2", titulo: "Pacote 2", pasta: "p2" },
        ],
      },
      "./pacotes/p1/pacote.json": {
        id: "p1",
        titulo: "Pacote 1",
        objetos: ["objeto-um"],
      },
      "./pacotes/p2/pacote.json": {
        id: "p2",
        titulo: "Pacote 2",
        objetos: ["objeto-dois"],
      },
      "./pacotes/p1/objeto-um/detalhes.md": `# Objeto Um
- id: objeto-um
- altura_cm: 50
- ano: 1980
- descricao: Descrição um.
- contexto: Contexto um.
- fonte: Fonte um
- svg: contorno.svg
- imagem: imagens/01.jpg
- credito_imagem: Domínio Público
`,
      "./pacotes/p2/objeto-dois/detalhes.md": `# Objeto Dois
- id: objeto-dois
- altura_cm: 120
- ano: 1990
- descricao: Descrição dois.
- contexto: Contexto dois.
- fonte: Fonte dois
`,
      "./pacotes/p1/objeto-um/contorno.svg": SVG_VALIDO,
      "./pacotes/p2/objeto-dois/contorno.svg": SVG_VALIDO,
      "./pacotes/p1/objeto-um/imagens/01.jpg": "binario",
    });

    const logger = criarLoggerEspiao();
    const resultado = await carregarColecao({
      baseUrl: "./pacotes",
      fetchFn,
      logger,
      verificarImagens: true,
    });

    assert.equal(resultado.ok, true);
    assert.equal(resultado.erro, null);
    assert.equal(resultado.colecao.length, 2);
    assert.equal(resultado.descartados.length, 0);
    assert.equal(
      resultado.colecao[0].caminhoSvg,
      "./pacotes/p1/objeto-um/contorno.svg",
    );
    assert.equal(
      resultado.colecao[0].imagemReal,
      "./pacotes/p1/objeto-um/imagens/01.jpg",
    );
    assert.equal(
      resultado.colecao[1].caminhoSvg,
      "./pacotes/p2/objeto-dois/contorno.svg",
    );
    assert.equal(resultado.colecao[1].imagemReal, null);
    assert.equal(logger.mensagens.length, 0);
  });

  it("ignora pacote 404 ou malformado registrando aviso e carrega os demais pacotes válidos", async () => {
    const fetchFn = criarFetchEmMemoria({
      "./pacotes/pacotes.json": {
        pacotes: [
          { id: "quebrado", pasta: "quebrado" },
          { id: "valido", pasta: "valido" },
        ],
      },
      "./pacotes/valido/pacote.json": {
        id: "valido",
        objetos: ["objeto-valido"],
      },
      "./pacotes/valido/objeto-valido/detalhes.md": `# Objeto Válido
- altura_cm: 30
- ano: 1985
- descricao: Desc.
- contexto: Contexto.
- fonte: Museu
`,
      "./pacotes/valido/objeto-valido/contorno.svg": SVG_VALIDO,
    });

    const logger = criarLoggerEspiao();
    const resultado = await carregarColecao({ fetchFn, logger });

    assert.equal(resultado.ok, true);
    assert.equal(resultado.colecao.length, 1);
    assert.ok(logger.mensagens.some((m) => m.includes("quebrado")));
  });

  it("retorna erro claro quando a lista de pacotes está indisponível", async () => {
    const fetchFn = criarFetchEmMemoria({});
    const logger = criarLoggerEspiao();

    const resultado = await carregarColecao({ fetchFn, logger });
    assert.equal(resultado.ok, false);
    assert.equal(resultado.colecao.length, 0);
    assert.ok(typeof resultado.erro === "string" && resultado.erro.length > 10);
    assert.ok(logger.mensagens.length >= 1);
  });

  it("valida integralmente toda a coleção em pastas autocontidas (71 objetos em 5 pacotes, contorno.svg, detalhes.md, fotos e pares <= 10x)", async () => {
    const fetchLocal = async (url, opcoes = {}) => {
      const relativo = url.replace(/^\.\//, "");
      const caminhoAbsoluto = join(DIR_APP, relativo);
      try {
        const conteudo = await readFile(caminhoAbsoluto);
        if (opcoes.method === "HEAD") {
          return { ok: true, status: 200 };
        }
        return {
          ok: true,
          status: 200,
          text: async () => conteudo.toString("utf8"),
          json: async () => JSON.parse(conteudo.toString("utf8")),
        };
      } catch {
        return { ok: false, status: 404, text: async () => "", json: async () => null };
      }
    };

    const logger = criarLoggerEspiao();
    const eventosProgresso = [];
    const resultado = await carregarColecao({
      baseUrl: "./pacotes",
      fetchFn: fetchLocal,
      logger,
      verificarImagens: true,
      usarCatalogo: false,
      aoProgresso: (evento) => eventosProgresso.push(evento),
    });

    assert.equal(resultado.ok, true, `Erro inesperado: ${resultado.erro}`);
    assert.ok(eventosProgresso.length >= 4, "Deveria emitir eventos de progresso durante o carregamento");
    assert.equal(eventosProgresso[eventosProgresso.length - 1].percentual, 100);
    for (let i = 1; i < eventosProgresso.length; i += 1) {
      assert.ok(
        eventosProgresso[i].percentual >= eventosProgresso[i - 1].percentual,
        "Progresso do carregamento deve ser monotônico crescente",
      );
    }
    assert.equal(resultado.descartados.length, 0, JSON.stringify(resultado.descartados));
    assert.equal(resultado.avisos.length, 0, JSON.stringify(resultado.avisos));
    assert.ok(resultado.colecao.length >= 71, `Esperado >= 71 objetos, encontrados: ${resultado.colecao.length}`);
    assert.deepEqual(
      resultado.pacotes.map((p) => p.id),
      [
        "antes-do-computador",
        "reliquias-historicas",
        "classicos-de-uma-era",
        "evolucao-tecnologica",
        "gadgets-modernos",
      ],
    );

    for (const obj of resultado.colecao) {
      assert.ok(obj.imagemReal, `Objeto ${obj.id} sem imagemReal selecionada`);
      assert.ok(
        Array.isArray(obj.imagensReais) && obj.imagensReais.length >= 2,
        `Objeto ${obj.id} deveria expor >= 2 fotos em imagensReais`,
      );
      assert.ok(obj.creditoImagem.length > 0, `Objeto ${obj.id} sem crédito de imagem`);
      const pastaCandidatas = dirname(
        join(DIR_APP, obj.imagemReal.replace(/^\.\//, "")),
      );
      const arquivos = await readdir(pastaCandidatas);
      assert.ok(
        arquivos.length >= 2,
        `Objeto ${obj.id} deveria ter fotos candidatas em imagens/ (encontrados: ${arquivos.length})`,
      );
    }

    let paresValidos = 0;
    for (let i = 0; i < resultado.colecao.length; i++) {
      for (let j = i + 1; j < resultado.colecao.length; j++) {
        const a = resultado.colecao[i].alturaCm;
        const b = resultado.colecao[j].alturaCm;
        const razao = Math.max(a, b) / Math.min(a, b);
        if (razao <= 10) {
          paresValidos++;
        }
      }
    }
    assert.ok(paresValidos >= 10, `Pares válidos insuficientes: ${paresValidos}`);
  });

  it("carrega todos os 5 pacotes e 71 objetos em uma única requisição HTTP via catalogo.json", async () => {
    let totalRequisicoes = 0;
    const fetchLocal = async (url) => {
      totalRequisicoes += 1;
      const caminho = join(DIR_APP, url.replace(/^\.\//, ""));
      try {
        const buf = await readFile(caminho);
        return {
          ok: true,
          status: 200,
          text: async () => buf.toString("utf8"),
          json: async () => JSON.parse(buf.toString("utf8")),
        };
      } catch {
        return { ok: false, status: 404, text: async () => "", json: async () => null };
      }
    };

    const logger = criarLoggerEspiao();
    const resultado = await carregarColecao({
      baseUrl: "./pacotes",
      fetchFn: fetchLocal,
      logger,
      verificarImagens: false,
    });

    assert.equal(resultado.ok, true, `Erro inesperado: ${resultado.erro}`);
    assert.equal(totalRequisicoes, 1, `Esperava 1 requisição HTTP via catalogo.json, mas fez ${totalRequisicoes}`);
    assert.equal(resultado.colecao.length, 71);
    assert.equal(resultado.pacotes.length, 5);
    assert.equal(resultado.svgsEmMemoria.size, 71);
  });

  it("filtra a coleção pelos pacotes selecionados e obriga escolher pelo menos um pacote", () => {
    const colecao = [
      { id: "a", pacoteId: "p1", alturaCm: 10 },
      { id: "b", pacoteId: "p2", alturaCm: 20 },
      { id: "c", pacoteId: "p2", alturaCm: 30 },
    ];

    const vazio = filtrarColecaoPorPacotes(colecao, []);
    assert.equal(vazio.ok, false);
    assert.match(vazio.erro, /pelo menos um pacote/i);

    const umPacote = filtrarColecaoPorPacotes(colecao, ["p2"]);
    assert.equal(umPacote.ok, true);
    assert.equal(umPacote.objetos.length, 2);

    const todos = filtrarColecaoPorPacotes(colecao, ["p1", "p2"]);
    assert.equal(todos.ok, true);
    assert.equal(todos.objetos.length, 3);
  });
});
