# Validação — v0.1.0, 29 de outubro de 2026

## Checagens automatizadas

`npm run check` verifica a sintaxe dos módulos, executa cinco testes das regras e monta a distribuição com a engine local. Os testes cobrem o prazo de dez segundos e sua restauração, área de segurança da plataforma girada, progressão de três pilotos para a final e vitória, derrota em empate e diferenças reais entre as três configurações de carro.

## Navegador

Verificação realizada no navegador integrado do Codex, em janela de desktop e viewport de 390 × 844. Isso é uma verificação responsiva de desktop, não um teste em aparelho físico.

- Aceleração com a física Matter e salto pela rampa: aterrissagem real na plataforma; massas observadas 1,3 / 2,4 / 4, correspondentes aos três pesos.
- Recuperação controlada: queda iniciou em 10 s; cronômetro diminuiu fora; novo salto foi iniciado com velocidade; aterrissagem restaurou exatamente 10 s e preservou massa 2,4.
- Final controlada por eliminação de um robô: fase 2, dois pilotos vivos, zero fantasmas; ângulo da plataforma avançou.
- Pausa congelou o relógio. Reinício a partir da pausa voltou à simulação com massa correta.
- Cenários controlados de vitória e derrota exibiram as respectivas telas e o botão de reiniciar.
- Controle de acelerar da interface móvel: pressionar levou o jogador da largada à plataforma; liberar removeu a aceleração. Direção pelo teclado também respondeu.
- Interface de 390 px sem transbordamento horizontal, com garagem e cinco botões de controle visíveis.
- Nenhum erro ou aviso de aplicação capturado no console durante a rodada inicial de verificação.

Os cenários controlados de eliminação exercitam os caminhos do jogo; não equivalem a afirmar que uma partida natural foi vencida. O balanceamento de dificuldade é inicial e pode ser ajustado após jogar.
