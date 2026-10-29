# Validação — v0.2.0, 29 de outubro de 2026

## Automatizada

`npm run check`: sintaxe dos quatro módulos, oito testes e compilação da distribuição.

Contratos cobertos: prazo de 15 segundos e restauração, superfície girada, formações 3/0 → 2/2 → 1/4 (CPUs/fantasmas), três fases até a vitória, prioridade da derrota em empate, 72 combinações independentes de peso/cor/lateral preservando a física, preferências inválidas e área externa maior que três vezes a original.

## Navegador integrado

- Fluxo real pelos três botões de avanço: a primeira tela contém só peso; a segunda, cor; a terceira, estampa lateral. A arena só aparece após Jogar.
- Escolhas pesadas/azuis/raio chegaram à engine com massa 4 e textura `car-heavy-blue-bolt`. Escolhas leves/rosa/xadrez chegaram com massa 1,3 e textura `car-light-pink-checks`.
- Confirmação de tela cheia real: `document.fullscreenElement` presente; tela do jogo com 1.080 px de altura, igual ao viewport.
- Formação inicial observada: jogador + três CPUs, zero fantasmas.
- Transições controladas por eliminação: fase 2 com duas CPUs, dois fantasmas e rotação; fase 3 com uma CPU, quatro fantasmas e rotação. Peso, cor e estampa preservados. Incluído empate controlado entre tempos das CPUs, que avança uma fase por vez.
- Queda controlada iniciou em 15 s; relógio diminuiu fora; novo salto e aterrissagem restauraram exatamente 15 s, mantendo massa 4.
- Pausa congelou o tempo de simulação.
- Viewport de 390 × 844: seleção sem transbordamento horizontal e tela com 844 px de altura. Laterais com vista de cima e perfil.
- Arena em retrato: renderização de 390 × 844, câmera com zoom 0,75 e acompanhamento do jogador. Pressionar o acelerador da interface levou o carro à plataforma; liberação do botão funcionou.
- Nenhum erro ou aviso de aplicação capturado nos testes de navegador.

Os testes de transição e retorno usam estados controlados para verificar as regras; não equivalem a uma vitória natural. A verificação móvel é responsiva em navegador de desktop, sem alegação de teste em aparelho físico. A dificuldade continua sujeita a ajuste após jogar.
