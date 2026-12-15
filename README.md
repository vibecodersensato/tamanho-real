<p align="center"><img src="assets/logo.png" alt="Logo do Tamanho Real" width="160"></p>

# Tamanho Real

Um jogo gratuito para descobrir a escala real das máquinas que marcaram a história da tecnologia. Em partidas curtas, quem joga usa a altura conhecida de um objeto como referência para dar seu palpite sobre o seguinte, comparando o resultado com o gabarito em tamanho proporcional e conhecendo a ficha histórica de cada item.

## Para quem é

- **Curiosos por história da tecnologia:** para visualizar o tamanho real de máquinas históricas e atuais de forma leve, sem precisar decorar datas.
- **Quem disputa o topo do ranking:** para testar a precisão dos palpites rodada a rodada e acompanhar as melhores pontuações no próprio aparelho.
- **Quem cuida da coleção de objetos:** para acrescentar novos pacotes de objetos, contornos e fotos reais sem precisar alterar as regras do jogo.

## Funcionalidades

- **Partida completa de 10 rodadas:** sorteia 10 pares proporcionais (razão máxima de 10x, sem cronômetro e sem repetições excessivas) e exibe os dois objetos lado a lado sobre a mesma linha de chão.
- **Régua acessível de palpite (0,1× a 10×):** ajuste a altura estimada arrastando por toque ou mouse, usando os botões `−` e `+` ou pelas setas do teclado (com `Shift` para passos maiores), com medida atualizada em tempo real e aviso claro ao atingir os limites.
- **Revelação com gabarito e ficha histórica:** compara sua silhueta com o gabarito verde na altura verdadeira, exibe a diferença percentual e os pontos da rodada (limitados a `100,0`) e apresenta a ficha histórica com fonte verificada e foto real opcional.
- **Resultado final e nova partida:** soma as 10 rodadas (`0,0` a `1000,0`; quanto menor, melhor), exibe o resumo de cada rodada e permite começar uma nova partida imediatamente.
- **Ranking local (Top 10):** guarda no próprio aparelho as 10 menores pontuações com apelido (1 a 10 letras), data e desempate cronológico, acessível no fim da partida e a qualquer momento pelo cabeçalho, com aviso claro de armazenamento local.
- **Instruções na primeira visita:** exibe automaticamente um guia curto de como jogar na primeira visita e permite reabri-lo pelo botão "Como jogar" no cabeçalho.
- **Tema claro e escuro de alto contraste:** fontes locais e alternador de tema no cabeçalho, adaptado de celulares a telas grandes.
- **Coleção extensível por pacotes:** organização em pastas autocontidas por objeto (`detalhes.md`, `contorno.svg` e `imagens/`) com validação automática no carregamento.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES Modules)
- Markdown e SVG (coleção de pacotes e contornos)
- GitHub Pages (hospedagem estática)
- Node.js 26 (`node --test` para testes automatizados locais)

## Estrutura do projeto

    index.html   Página principal do jogo
    assets/      Logo oficial e fontes locais (Instrument Sans e Red Hat Mono)
    css/         Fontes, tokens de tema claro/escuro e estilos responsivos
    js/armazenamento/ Persistência local segura do ranking Top 10 e estado das instruções
    js/colecao/       Parser, validador e carregador de pacotes por caminhos relativos
    js/jogo/     Regras puras de formatação, régua logarítmica, escala, pontuação e sorteio
    js/ui/       Palco proporcional de silhuetas/gabarito, ícones SVG e controle das telas
    pacotes/     Lista de pacotes e pastas autocontidas por objeto (detalhes.md, contorno.svg e imagens/)
    tests/       Testes automatizados das regras da coleção e da partida

## Como rodar

### Pré-requisitos

- Navegador web atualizado
- Node.js 26 (para o servidor local, os testes e o lint)

### Comandos

| Ação | Comando |
|---|---|
| Rodar em desenvolvimento | `npx serve .` |
| Rodar os testes | `node --test tests/*.test.js` |
| Conferir formatação (lint) | `npx prettier --check .` |

## Versão atual

1.0.0. O histórico completo está em [CHANGELOG.md](CHANGELOG.md).

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
