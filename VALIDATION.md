# Validação — v0.3.0, 29 de outubro de 2026

## Automatizada

`npm run check`: sintaxe dos quatro módulos, doze testes e compilação da distribuição.

Além dos contratos de 15 segundos, pesos, personalização, três fases e terreno da v0.2, a suíte verifica:

- A cor do jogador fica excluída da paleta dos adversários para todas as seis pinturas.
- A frente da rampa permanece a pelo menos 38 unidades além da região alcançada pelas barreiras giratórias. Os cantos das barreiras são amostrados em cada grau de uma volta completa, incluindo folga para a frente do carro.
- O destino dos saltos cabe na plataforma com margem de 36 unidades em todos os ângulos amostrados a cada 5 graus, nos três pesos, em velocidades diferentes e nas duas extremidades da rampa.
- O salto exige estar sobre a rampa e ter velocidade para a frente.

## Reprodução e verificação no navegador

- **Falha anterior reproduzida:** fase 2, ângulo inicial de 45 graus, acelerador mantido por 2,5 s. O carro parava perto de y=627, antes de alcançar o disparador antigo, sem nenhum salto. A barreira giratória invadia o caminho até a rampa.
- **Correção do salto:** os três pesos aceleraram de y=820, decolaram e aterrissaram durante o giro. Ângulos iniciais: 45°, 90° e 135°. Todos registraram um salto, uma aterrissagem, superfície segura e relógio restaurado a 15 s; massas 1,3 / 2,4 / 4 preservadas. Também passou um retorno na fase 3 com ângulo inicial de 288°.
- **Setas reais:** comandos nativos ↑ e ↓ deslocaram o carro nos sentidos esperados; → e ← alteraram a direção com sinais opostos. O menu antes chamava `preventDefault` antes do KeyboardManager do Phaser, que rejeita esses eventos. Agora só captura as teclas enquanto a seleção está visível.
- **Identificação visual:** lista de textos renderizados sem nomes de jogador ou adversários. Na partida rosa, CPUs verde/lilás/laranja. Na partida azul, CPUs e fantasmas observados em verde/lilás/laranja/rosa; nenhum adversário azul.
- **Fantasmas físicos:** em uma fase 2 controlada, ambos caíram e retornaram por salto. No estado observado com 18,85 s de simulação, o primeiro tinha uma queda, um salto, uma aterrissagem e quatro hesitações; o segundo, duas quedas, um salto, uma aterrissagem e quatro hesitações. Ambos continuavam vivos, sem relógio de eliminação (`clock: null`), e um deles estava novamente na terra. Não há reposicionamento automático de volta à plataforma ao cair.

As verificações usam estados controlados para isolar colisões, rampas e progressão. Não representam uma vitória natural nem teste em aparelho físico. A publicação é privada e mantém o acesso anterior.
