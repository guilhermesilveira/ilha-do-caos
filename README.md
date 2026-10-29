# Ilha do Caos

Jogo single player em pixel art e vista de cima. Um jogador enfrenta dois robôs: acelere pela rampa, aterrisse na plataforma e empurre os adversários para fora. Na primeira fase, três carros fantasmas atacam os pilotos. Quando um piloto é eliminado, os dois finalistas enfrentam a plataforma giratória. O último piloto restante vence.

## Jogar e desenvolver

```sh
npm ci
npm run build
npm run dev
```

Abra http://127.0.0.1:5198. O servidor é local. `npm run check` verifica a sintaxe, testa as regras e gera `dist/` para hospedagem estática. Os fontes e a versão exata da engine estão no repositório; Phaser é distribuído junto do jogo, sem depender de CDN. A fonte web é opcional e tem alternativas locais.

## Controles

| Ação | Teclado |
| --- | --- |
| Acelerar | ↑ / W |
| Frear / ré | ↓ / S |
| Virar | ← → / A D |
| Freio de mão | Espaço |
| Pausar / continuar | P / Esc |
| Reiniciar partida | R |

Há controles por toque em telas pequenas e dispositivos com toque, som opcional, tela cheia e um manual dentro do jogo.

## Regras e escolhas do protótipo

- Faísca: 650 kg, verde, raio, mais rápido e ágil, fácil de empurrar.
- Trovão: 1.000 kg, lilás, listras, equilíbrio entre controle e massa.
- Brutamontes: 1.600 kg, laranja, xadrez, pesado e menos ágil.
- A rampa é única e fixa. Com velocidade suficiente, o salto acontece automaticamente.
- Cada piloto tem 20 segundos para o primeiro salto. Depois de aterrissar, sair da plataforma inicia exatamente dez segundos para retornar pela rampa. Voltar restaura os dez segundos.
- A pista inferior contorna a plataforma e permite voltar até a rampa. As laterais elevadas impedem entrada sem salto.
- Os fantasmas são perigos, não competidores: não são contados na eliminação e saem na final.
- A fase 2 começa com ambos os finalistas reposicionados em segurança. A superfície, sua área de segurança e os carros giram juntos; o deslizamento para fora cresce gradualmente.
- Empate por eliminação simultânea do jogador conta como derrota. Não há eliminações roteirizadas dos robôs.
- O jogo pausa ao perder o foco. Não há multiplayer ou serviço de pontuação nesta versão.

## Engine e estrutura

[Phaser 3.90.0](https://phaser.io/download/release/v3.90.0) cuida de cenas, renderização, teclado, texturas, áudio, temporizadores e animações. A [física Matter integrada ao Phaser](https://docs.phaser.io/phaser/concepts/physics/matter) cuida de corpos, massa, força, restituição e colisões. O salto usa uma animação da engine porque é um arco visual em um mundo 2D sem gravidade. Arte original desenhada em texturas de pixels; nenhum personagem ou recurso de Mario Kart é usado.

- `src/game.js`: cena Phaser, arena, física, pilotos e adversários.
- `src/rules.js`: parâmetros e regras de segurança / eliminação.
- `src/main.js`: garagem, HUD e acessibilidade do site.
- `public/`: interface e estilos.
- `test/`: contratos das regras centrais.
- `.openai/hosting.json`: identidade e saída estática no Sites.

O código-fonte deste projeto fica no repositório privado do proprietário. Phaser tem licença MIT, copiada para `dist/vendor/PHASER-LICENSE.md` na compilação. Os pesos são parâmetros de jogo, não uma simulação automotiva real.
