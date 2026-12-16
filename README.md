<p align="center"><img src="assets/logo.png" alt="Logo do Tamanho Real" width="160"></p>

# Tamanho Real

Um jogo gratuito para descobrir a escala real das máquinas que marcaram a história da tecnologia. Em partidas curtas, quem joga usa a altura conhecida de um objeto como referência para dar seu palpite sobre o seguinte, comparando o resultado com o gabarito em tamanho proporcional e conhecendo a ficha histórica de cada item.

**Experimente agora:** [https://vibecodersensato.github.io/tamanho-real/](https://vibecodersensato.github.io/tamanho-real/)

## Para quem é

- **Curiosos por história da tecnologia:** para visualizar o tamanho real de máquinas históricas e atuais de forma leve, sem precisar decorar datas.
- **Quem disputa o topo do ranking:** para testar a precisão dos palpites rodada a rodada e acompanhar as melhores pontuações no próprio aparelho.
- **Quem cuida da coleção de objetos:** para acrescentar novos pacotes de objetos, contornos e fotos reais sem precisar alterar as regras do jogo.

## Funcionalidades

- **Tela dedicada de seleção de coleções:** ao iniciar ou reiniciar uma partida, escolha uma, várias ou **Todos os pacotes** (padrão) em cartões visuais com prévia de silhuetas reais, contagem de objetos e período histórico coberto, com botão **Voltar à partida** caso desista de reiniciar.
- **Coleção com 71 objetos em 5 pacotes cronológicos:** *Antes do Computador* (13 inventos, `200 a.C.–1923`), *Relíquias Históricas* (13 objetos, `1941–1976`), *Clássicos de uma Era* (18 objetos, `1963–1989`), *Evolução Tecnológica* (14 objetos, `1990–2015`) e *Gadgets Modernos* (13 objetos, `2017–2024`), todos com contornos vetoriais vazados sem marcas, fontes verificadas e 3 fotos reais otimizadas em pastas autocontidas.
- **Carregamento instantâneo com barra de progresso:** abre os 5 pacotes, 71 fichas e 71 contornos em uma única requisição (`catalogo.json`), mantendo o carregamento paralelo por pastas como fallback automático ao testar novos pacotes.
- **Sorteio equilibrado sem repetições:** garante 20 objetos únicos por partida sempre que houver 20 ou mais itens selecionados, combinando livremente objetos do mesmo pacote ou de épocas distantes dentro da escala da régua.
- **Fita métrica deslizante com som tátil (0,1× a 10×):** ajuste a altura estimada arrastando a fita métrica horizontal sob o ponteiro central fixo (com largura total no celular, inércia suave, ganho adaptativo e vibração sutil), usando os botões `−`/`+` ou as setas do teclado, com cliques táteis e botão de som no cabeçalho.
- **Revelação animada no próprio palco com impacto no placar:** ao confirmar o palpite, os objetos redimensionam gradualmente (*ease-in-out*) com gabarito verde e som positivo (0% a 20%) ou gabarito vermelho e som negativo (> 20%), exibindo a porcentagem de diferença no centro do segundo objeto e fazendo os pontos voarem em arco até o placar em destaque no canto superior direito.
- **Ficha técnica clicável com carrossel cíclico de fotos:** clique em qualquer objeto no palco para consultar sua ficha histórica e arraste as fotos para os lados em uma galeria deslizante cíclica. Durante a estimativa, altura, fonte e fotos do objeto da direita permanecem ocultas.
- **Estado local preservado:** o andamento da partida atual, a posição da fita métrica, o som e o tema escolhido ficam salvos localmente no navegador, permitindo recarregar a página sem perder o progresso.
- **Resultado final e nova partida:** soma as 10 rodadas (`0,0` a `1000,0`; quanto menor, melhor), exibe o resumo de cada rodada e permite começar uma nova partida imediatamente.
- **Ranking local (Top 10):** guarda no próprio aparelho as 10 menores pontuações com apelido (1 a 10 letras), data e desempate cronológico, acessível no fim da partida e a qualquer momento pelo cabeçalho, com aviso claro de armazenamento local.
- **Instruções na primeira visita:** exibe automaticamente um guia curto de como jogar na primeira visita e permite reabri-lo pelo ícone de ajuda no cabeçalho.
- **Tema Automático, Claro e Escuro:** acompanha automaticamente a configuração claro/escuro do sistema operacional por padrão, com alternância manual persistida no cabeçalho e alto contraste de celulares a telas grandes.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES Modules)
- Markdown e SVG (coleção de pacotes e contornos)
- GitHub Pages (hospedagem estática)
- Node.js 26 (`node --test` para testes automatizados locais)

## Estrutura do projeto

    index.html   Página principal do jogo
    assets/      Logo oficial e fontes locais (Instrument Sans e Red Hat Mono)
    css/         Fontes, tokens de tema claro/escuro e estilos responsivos
    js/armazenamento/ Persistência local segura do ranking Top 10, andamento da partida e preferências (instruções, som e tema)
    js/colecao/       Parser, validador e carregador de pacotes por caminhos relativos
    js/jogo/     Regras puras de formatação, fita métrica logarítmica, escala, pontuação e sorteio
    js/ui/       Palco proporcional animado, fita métrica deslizante, síntese de áudio, ícones SVG e controle das telas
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

2.2.0. O histórico completo está em [CHANGELOG.md](CHANGELOG.md).

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
