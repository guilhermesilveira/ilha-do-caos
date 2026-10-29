export const CARS = [
  { id: 'light', name: 'Leve', weight: 650, mass: 1.3, speed: 6.8, power: .00105, turn: .064, grip: .16, description: 'Mais ágil. Mais fácil de empurrar.' },
  { id: 'medium', name: 'Médio', weight: 1000, mass: 2.4, speed: 6, power: .00095, turn: .052, grip: .19, description: 'Equilíbrio entre agilidade e força.' },
  { id: 'heavy', name: 'Pesado', weight: 1600, mass: 4, speed: 5.1, power: .00082, turn: .044, grip: .22, description: 'Mais força. Curvas mais abertas.' },
];
export const PAINTS = [
  { id: 'green', name: 'Verde', color: '#b8ed63', dark: '#577f35' },
  { id: 'purple', name: 'Lilás', color: '#b4a0ff', dark: '#64509a' },
  { id: 'orange', name: 'Laranja', color: '#ffab69', dark: '#b15d41' },
  { id: 'blue', name: 'Azul', color: '#76d5f5', dark: '#377d9c' },
  { id: 'pink', name: 'Rosa', color: '#f897c5', dark: '#a65380' },
  { id: 'white', name: 'Branco', color: '#e9eedb', dark: '#85968a' },
];
export const DECALS = [
  { id: 'none', name: 'Sem estampa' }, { id: 'bolt', name: 'Raio' },
  { id: 'stripes', name: 'Listras' }, { id: 'checks', name: 'Xadrez' },
];
export const PHASES = [
  { number: 1, cpus: 3, ghosts: 0, rotating: false, name: 'Primeira disputa' },
  { number: 2, cpus: 2, ghosts: 2, rotating: true, name: 'A ilha gira' },
  { number: 3, cpus: 1, ghosts: 4, rotating: true, name: 'Última disputa' },
];
export const WORLD = { width: 1280, height: 960, ground: { x: 24, y: 24, width: 1232, height: 912 } };
export const ARENA = { x: 640, y: 410, halfW: 187, halfH: 156 };
export const RAMP = { x: 640, takeoffY: 604, halfWidth: 76, approachY: 820 };
export const OUT_SECONDS = 15;
export function normalizeChoices(input = {}) {
  return {
    weight: CARS.some(c => c.id === input.weight) ? input.weight : 'medium',
    paint: PAINTS.some(c => c.id === input.paint) ? input.paint : 'green',
    decal: DECALS.some(c => c.id === input.decal) ? input.decal : 'none',
  };
}
export function buildCar(input = {}) {
  const choices = normalizeChoices(input);
  return { ...CARS.find(c => c.id === choices.weight), ...PAINTS.find(p => p.id === choices.paint),
    id: choices.weight, paint: choices.paint, decal: choices.decal, texture: `car-${choices.weight}-${choices.paint}-${choices.decal}` };
}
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
  if (phase < 3 && alive < PHASES[phase - 1].cpus + 1) return `phase${phase + 1}`;
  return null;
}
export function wrapAngle(angle) { return Math.atan2(Math.sin(angle), Math.cos(angle)); }
