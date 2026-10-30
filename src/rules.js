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
  { number: 1, cpus: 3, ghosts: 1, rotating: false, name: 'Primeira disputa' },
  { number: 2, cpus: 2, ghosts: 2, rotating: true, name: 'A ilha gira' },
  { number: 3, cpus: 1, ghosts: 4, rotating: true, name: 'Última disputa' },
];
export const WORLD = { width: 1280, height: 960, ground: { x: 24, y: 24, width: 1232, height: 912 } };
export const ARENA = { x: 640, y: 410, halfW: 187, halfH: 156 };
// Includes all corners of the rotating ground barriers, not just the deck art.
export const PLATFORM_SWEEP_RADIUS = Math.hypot(ARENA.halfW + 16, ARENA.halfH + 16);
export const RAMP = { x: 640, frontY: 716, height: 62, takeoffY: 746, halfWidth: 76, approachY: 868, flightMs: 850 };
export const OUT_SECONDS = 13;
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
export function opponentPaints(playerPaint) {
  return PAINTS.filter(p => p.id !== playerPaint);
}
export function isRampLaunch(position, velocity) {
  return position.y < RAMP.takeoffY + 10 && position.y > RAMP.takeoffY - 18
    && Math.abs(position.x - RAMP.x) < RAMP.halfWidth && velocity.y < -2.1;
}
export function jumpTarget(position, velocity) {
  // This inner landing region fits inside the platform at every rotation.
  // Keep directional influence without letting the longer gap cause shortfalls.
  const x = Math.max(-90, Math.min(90, position.x - ARENA.x + velocity.x * 10));
  const y = Math.max(25, Math.min(60, 85 - Math.abs(velocity.y) * 8));
  return { x: ARENA.x + x, y: ARENA.y + y };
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
