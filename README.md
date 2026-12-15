<p align="center"><img src="assets/logo.png" alt="Logo do Tamanho Real" width="160"></p>

# Tamanho Real

Um jogo gratuito para descobrir a escala real das máquinas que marcaram a história da tecnologia. Em partidas curtas, quem joga usa a altura conhecida de um objeto como referência para dar seu palpite sobre o seguinte, comparando o resultado com o gabarito em tamanho proporcional e conhecendo a ficha histórica de cada item.

## Para quem é

- **Curiosos por história da tecnologia:** para visualizar o tamanho real de máquinas históricas e atuais de forma leve, sem precisar decorar datas.
- **Quem disputa o topo do ranking:** para testar a precisão dos palpites rodada a rodada e acompanhar as 10 melhores pontuações no próprio aparelho.
- **Quem cuida da coleção de objetos:** para acrescentar novos pacotes de objetos, contornos e fotos reais sem precisar alterar as regras do jogo.

## Funcionalidades

- **Coleção por pacotes:** agora é possível organizar e carregar objetos a partir de pacotes independentes, adicionando novos pacotes sem alterar as regras do jogo.
- **Validação automática da coleção:** cada objeto é conferido no carregamento (altura positiva, ano, descrição, contexto histórico, fonte verificada e contorno vetorial), descartando itens incompletos com aviso claro no console e tratando fotos reais como opcionais.
- **Pacote inicial de 20 clássicos da tecnologia:** inclui 20 objetos com fontes verificadas, contornos vetoriais sem logotipos e pastas com fotos reais candidatas em domínio público ou licença livre para curadoria da ficha.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES Modules)
- Markdown e SVG (coleção de pacotes e contornos)
- GitHub Pages (hospedagem estática)
- Node.js 26 (`node --test` para testes automatizados locais)

## Estrutura do projeto

    assets/      Logo oficial do jogo
    js/colecao/  Parser, validador e carregador de pacotes por caminhos relativos
    pacotes/     Lista de pacotes e pastas autocontidas por objeto (detalhes.md, contorno.svg e imagens/)
    tests/       Testes automatizados das regras da coleção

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

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
