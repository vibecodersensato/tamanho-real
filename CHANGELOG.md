# Histórico de versões

Todas as mudanças relevantes deste projeto são registradas aqui.

## [2.2.0] - 2026-12-16

### Adicionado

- Carregamento instantâneo da coleção em uma única requisição HTTP via catálogo compilado (`catalogo.json`, ~78 KB com os 5 pacotes, 71 fichas e 71 contornos vetoriais) com pré-cache automático dos SVGs no palco e fallback paralelo transparente para carregamento por pastas.

### Alterado

- Sorteio de rodadas aprimorado: garante 20 objetos 100% distintos na mesma partida (nenhum objeto se repete entre referência e palpite) sempre que houver 20 ou mais itens selecionados, com distribuição uniforme entre pacotes e épocas (removendo o viés pelos extremos de altura) e fallback inteligente priorizando inéditos em pacotes individuais menores.
- Tela da rodada adaptada para ocupar toda a altura útil da tela sem rolagem (no computador e no celular), expandindo dinamicamente o palco dos objetos com folga física acima das silhuetas e ancorando a fita métrica e o botão **Confirmar palpite** próximos da base.
- Tela **Escolha as coleções** mais compacta, exibindo os 5 pacotes em 3 colunas no computador (2 linhas sem rolagem) com vitrines e espaçamentos proporcionais.

### Corrigido

- Efeitos sonoros no celular agora tocam mesmo com a chave física de modo silencioso ligada quando o som do jogo está ativo (usando sessão de áudio `playback` no iOS 17+ e desbloqueio por gesto no primeiro toque).
- Corrigida a medição inicial da altura do palco flexível ao recarregar a página para preservar sempre o respiro acima dos objetos.

## [2.1.0] - 2026-12-15

### Adicionado

- Tela dedicada **Escolha as coleções** ao iniciar ou reiniciar uma partida, com cartões visuais exibindo prévia automática de 4 silhuetas reais do pacote, quantidade de objetos, faixa de anos (inclusive anos `a.C.`), atalho **Todos os pacotes**, resumo dinâmico da seleção e botão **Voltar à partida** no modo reinício.
- Barra de progresso real na tela de carregamento da coleção, exibindo percentual e etapa atual (leitura de pacotes, carregamento de objetos e verificação dos desenhos).
- Três novas coleções temáticas e reorganização completa em **5 pacotes cronológicos com 71 objetos** (todos jogáveis sozinhos em partidas de 10 rodadas): *Antes do Computador* (13 inventos, `200 a.C.–1923`), *Relíquias Históricas* (13 computadores pioneiros, `1941–1976`), *Clássicos de uma Era* (18 ícones retrô, `1963–1989`), *Evolução Tecnológica* (14 marcos de `1990–2015`) e *Gadgets Modernos* (13 dispositivos recentes, `2017–2024`).

### Alterado

- Todos os 71 contornos vetoriais foram atualizados para silhuetas vazadas detalhadas (evidenciando contas, engrenagens, telas, teclas, rolos e câmeras sem exibir logotipos ou marcas), melhorando o reconhecimento visual tanto nas prévias quanto no palco.
- Todas as 213 fotos reais da coleção (3 por dispositivo) foram revisadas visualmente, renovadas e otimizadas para JPEG progressivo leve (`≤ 900 px`), reduzindo o peso total de `69,32 MB` para `12,84 MB` (`-81,5%`).
- Cabeçalho otimizado e redistribuído para telas grandes, tablets e celulares, agrupando marca, botões de controle e placar sem quebras irregulares nem cortes em telas estreitas.

## [2.0.0] - 2026-12-15

### Adicionado

- Novo pacote `evolucao-da-tecnologia` ("Evolução da Tecnologia") com mais 20 objetos históricos e modernos (de `4,2 cm` a `2,59 m`, de 1944 a 2020), contornos vetoriais autorais sem marcas, fontes verificadas e fotos reais candidatas em domínio público ou licença livre, elevando a coleção para 40 objetos.
- Seleção de pacotes ao iniciar uma nova partida: permite escolher um, vários ou "Todos os pacotes" (padrão), exigindo ao menos um pacote selecionado.
- Carrossel cíclico de fotos na ficha técnica do objeto: arraste para os lados (toque ou mouse), use as setas `‹`/`›` ou as setas do teclado para alternar entre todas as fotos candidatas do aparelho.
- Contorno do gabarito na revelação em duas cores conforme a precisão: verde para diferença entre 0% e 20% e vermelho acima de 20%.
- Botão "Reiniciar" no cabeçalho durante a partida (com diálogo de confirmação quando já há progresso) para descartar a partida em andamento e começar uma nova a partir da 1ª rodada.
- Pílula em destaque com o ano de lançamento no canto superior direito dos cartões de referência e de comparação na tela principal.
- Animação de impacto da pontuação na revelação: a porcentagem de diferença surge no centro do segundo objeto e os pontos da rodada voam em arco até a caixa de pontuação em destaque no canto superior direito, atualizando o total com contagem animada e pulso.

### Alterado

- Cabeçalho simplificado e icônico: removidos os rótulos de texto de Rodada, Reiniciar, Como jogar e Ranking, adicionado ícone dedicado para a rodada (`1/10`) e destacada a caixa de pontuação no canto superior direito.
- Fechamento da ficha técnica pelo botão `X` no topo, pelo botão "Fechar ficha" ou clicando fora da janela (no fundo escurecido), mantendo o interior livre para navegar pelas fotos e ler sem fechar por acidente.
- Refinado o arraste da fita métrica em telas de toque: adicionada inércia suave ao soltar o dedo, ganho adaptativo para gestos rápidos, área de toque maior, cache de medidas do palco e gravação local com debounce para manter 60 fps sem engasgos no celular.

- Atualizados a altura real (`46,4 cm`), a descrição, a fonte e o contorno vetorial do Apple II para representar o conjunto completo empilhado (gabinete/teclado, drives Disk II e Monitor II), alinhado às fotos do objeto.
- Atualizados a altura real (`1,24 m`), a descrição, a fonte e o contorno vetorial do Xerox Alto para representar a estação completa empilhada (gabinete de piso sobre rodízios + monitor CRT em modo retrato).
- Atualizados a altura real (`1,52 m`), a descrição, a fonte, a foto selecionada e o contorno vetorial do IBM System/360 Modelo 30 para representar a unidade central completa (IBM 2030) com painel de controle e mesa de operação.

## [1.1.1] - 2026-12-15

### Alterado

- Diferenciação sonora na animação de revelação do resultado: som positivo para diferença entre 0% e 20% (com brilho extra no acerto exato) e som negativo suave acima de 20%.

## [1.1.0] - 2026-12-15

### Adicionado

- Fita métrica horizontal deslizante com ponteiro central fixo, cliques táteis sintetizados via Web Audio API e botão de som ligado/desligado no cabeçalho.
- Consulta da ficha técnica ao clicar em qualquer objeto no palco (ocultando altura, fonte e foto real do segundo objeto enquanto a estimativa está em andamento).
- Animação gradual *ease-in-out* com efeito sonoro agradável na revelação do resultado diretamente no palco da rodada (respeitando `prefers-reduced-motion`).
- Modo de cor Automático (padrão inicial, acompanhando a preferência claro/escuro do sistema operacional em tempo real) com alternância persistida entre Automático, Claro e Escuro.
- Persistência local do andamento da partida atual e das preferências ao recarregar a página.

### Alterado

- Revelação do resultado unificada na própria tela da rodada: a fita métrica é substituída pelos quatro indicadores (palpite, altura real, diferença e pontos) e pelo botão "Próxima rodada", sem abrir a ficha automaticamente.

### Corrigido

- Corrigida a escala visual dos objetos no palco da rodada e na tela de revelação, considerando também a largura da coluna e as dimensões explícitas de cada contorno para que referência, palpite e gabarito mantenham sempre a proporção real.

## [1.0.0] - 2026-12-15

### Adicionado

- Ranking local das 10 menores pontuações salvo no aparelho, com validação de apelido (1 a 10 letras), desempate cronológico, destaque da nova posição no fim de partida e consulta a qualquer momento pelo cabeçalho.
- Diálogo de instruções "Como jogar" exibido automaticamente na primeira visita e acessível a qualquer momento pelo cabeçalho.
- Partida jogável completa de 10 rodadas com sorteio proporcional (até 10×), exibição lado a lado na mesma linha de chão e formatação automática em centímetros e metros.
- Régua logarítmica acessível (0,1× a 10×) operável por arraste, botões `−`/`+` e teclado, com altura estimada em tempo real e aviso nos limites.
- Tela de revelação comparando a silhueta do palpite com o gabarito verde na altura real, diferença percentual, pontuação da rodada (teto de 100,0 pontos) e ficha histórica com fonte e foto real opcional.
- Tela de fim de partida com pontuação total somada, resumo das 10 rodadas e botão para jogar novamente.
- Sistema visual responsivo claro e escuro com fontes locais (`Instrument Sans` e `Red Hat Mono`) e ícones SVG próprios.
- Carregamento da coleção de objetos a partir de pacotes registrados por caminhos relativos, permitindo expandir a coleção sem alterar as regras do jogo.
- Validação automática de completude, duplicidade e segurança dos objetos e contornos vetoriais, com avisos de diagnóstico no console e suporte opcional a foto real com crédito.
- Pacote inicial com 20 objetos clássicos da história da tecnologia, contornos vetoriais autorais sem marcas e pastas de fotos reais candidatas em domínio público ou licença livre.
- Logo oficial do jogo adicionada aos arquivos de marca.

### Alterado

- Reorganizada a estrutura dos pacotes para pastas autocontidas por objeto (`detalhes.md`, `contorno.svg` e `imagens/`), com índice `pacote.json` por pacote.

## [0.1.0] - 2026-12-15

Início do projeto.
