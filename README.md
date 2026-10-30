# Ilha do Caos

Jogo single player, em pixel art e visto de cima, feito com Phaser 3.90.0 e sua física Matter integrada.

## Como jogar

A abertura tem três telas independentes, uma escolha por vez:

1. **Peso:** leve (650 kg), médio (1.000 kg) ou pesado (1.600 kg).
2. **Cor:** verde, lilás, laranja, azul, rosa ou branco.
3. **Laterais:** sem estampa, raio, listras ou xadrez, com prévia lateral e vista de cima.

Depois de confirmar as laterais, o jogo ocupa a tela inteira. Também solicita o modo de tela cheia do navegador; onde esse modo não está disponível, usa todo o viewport. A seleção não mostra a arena, regras extensas ou informações de outras etapas. As escolhas podem ser revistas com Voltar e são salvas localmente.

Acelere pela única rampa e salte o vão até a plataforma. A rampa fica fora de toda a área alcançada pelo giro; o salto aterrissa na parte interna da plataforma, inclusive nas fases giratórias. Ao sair dela, você tem **13 segundos** para retornar pela rampa. A aterrissagem restaura os 13 segundos. Esse também é o prazo do primeiro salto. A terra de retorno é ampla: a área dirigível fora da plataforma é mais de três vezes a da primeira versão.

| Fase | Competidores | Fantasmas | Plataforma |
| --- | --- | --- | --- |
| 1 | Jogador + 3 CPUs | 1 | Parada |
| 2 | Jogador + 2 CPUs | 2 | Giratória |
| 3 | Jogador + 1 CPU | 4 | Giratória, mais rápida |

A eliminação de uma CPU avança a fase. Os sobreviventes são reposicionados em segurança, mantendo a personalização; os eliminados continuam fora. Os fantasmas empurram os pilotos, mas não são competidores. Eles também caem, precisam dirigir de volta pela rampa e saltar para retornar. Não têm cronômetro de eliminação e podem hesitar ou errar curvas. CPUs e fantasmas usam cores diferentes da escolhida pelo jogador; os carros não exibem nomes. A derrota do jogador encerra a partida. Em empates entre CPUs, uma é eliminada por transição de fase; se o jogador também esgotar o tempo, a derrota tem prioridade.

| Ação | Teclado |
| --- | --- |
| Acelerar | ↑ / W |
| Frear / ré | ↓ / S |
| Virar | ← → / A D |
| Freio de mão | Espaço |
| Pausar / continuar | P / Esc |
| Reiniciar partida | R |

Há controles por toque, som ativado ao começar (o botão ♪ silencia ou reativa) e botão para alternar tela cheia. Em retrato, a câmera acompanha o jogador para manter os carros legíveis; em paisagem, mostra a ilha inteira. O jogo pausa ao perder o foco. A opção Escolher carro fica disponível na pausa e no resultado.

O motor acompanha a aceleração e a velocidade, as colisões têm impacto sonoro e uma trilha chiptune original toca em loop. A pausa interrompe música e motor; continuar retoma os sons sem duplicar as faixas. Todo o áudio é distribuído com o jogo e reproduzido pelo Phaser.

## Desenvolvimento

```sh
npm ci
npm run check
npm run dev
```

Abra http://127.0.0.1:5198. `npm run check` confere sintaxe, executa os testes das regras e do áudio e gera `dist/`. A versão exata da engine é distribuída com o jogo, sem CDN. A fonte web é opcional, com alternativas locais.

- `src/game.js`: cena Phaser, física, câmera, pilotos e fases.
- `src/rules.js`: pesos, pinturas, laterais, formação das fases e regras.
- `src/car-art.js`: arte original do carro e marcações laterais, usadas nas prévias e texturas.
- `src/audio.js`: resposta do motor à aceleração e velocidade.
- `scripts/synthesize-audio.mjs`: síntese dos efeitos e da música original no build.
- `src/main.js`: fluxo de seleção, HUD e controles.
- `public/`: HTML e CSS das telas.
- `test/`: contratos das regras.
- `.openai/hosting.json`: identidade de hospedagem e saída estática.

[Phaser](https://phaser.io/download/release/v3.90.0) fornece renderização, cenas, áudio, teclado, texturas, temporizadores e animações. [Matter](https://docs.phaser.io/phaser/concepts/physics/matter) fornece corpos, massa, força e colisões. O salto é um arco visual animado pela engine em um mundo 2D sem gravidade. Nenhum personagem ou recurso de Mario Kart é usado. Phaser tem licença MIT, copiada para a distribuição. O código do jogo permanece no repositório privado do proprietário.
