export const CARS = [
  { id: 'light', name: 'Faísca', className: 'LEVE', weight: 650, mass: 1.3, speed: 6.8, power: 0.00105, turn: 0.064, grip: 0.16, color: '#b8ed63', dark: '#577f35', pattern: 'raio', description: 'Rápido nas curvas. Voa fácil nas batidas.', stats: [5, 2, 5] },
  { id: 'medium', name: 'Trovão', className: 'MÉDIO', weight: 1000, mass: 2.4, speed: 6, power: 0.00095, turn: 0.052, grip: 0.19, color: '#b4a0ff', dark: '#64509a', pattern: 'listras', description: 'O equilíbrio entre velocidade e empurrão.', stats: [4, 4, 4] },
  { id: 'heavy', name: 'Brutamontes', className: 'PESADO', weight: 1600, mass: 4, speed: 5.1, power: 0.00082, turn: 0.044, grip: 0.22, color: '#ffab69', dark: '#b15d41', pattern: 'xadrez', description: 'Mais difícil de derrubar. Curvas mais abertas.', stats: [3, 5, 3] },
];
export const ARENA = { x: 480, y: 278, halfW: 187, halfH: 156 };
export const OUT_SECONDS = 10;
export function onPlatform(x, y, angle = 0, margin = 10) {
  const dx = x - ARENA.x, dy = y - ARENA.y;
  const localX = dx * Math.cos(angle) + dy * Math.sin(angle);
  const localY = -dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(localX) <= ARENA.halfW - margin && Math.abs(localY) <= ARENA.halfH - margin;
}
export function advanceClock(previous, safe, deltaSeconds) {
  return safe ? OUT_SECONDS : Math.max(0, previous - Math.max(0, deltaSeconds));
}
export function matchOutcome(racers, phase) {
  const player = racers.find(r => r.player);
  if (!player?.alive) return 'lose';
  const alive = racers.filter(r => r.alive).length;
  if (alive === 1) return 'win';
  if (phase === 1 && alive === 2) return 'phase2';
  return null;
}
export function wrapAngle(angle) { return Math.atan2(Math.sin(angle), Math.cos(angle)); }
