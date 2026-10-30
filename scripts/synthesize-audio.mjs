// Original chip music and effects. Playback, mixing and lifecycle belong to Phaser.
export const SAMPLE_RATE = 22050;
const TAU = Math.PI * 2;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const pulse = phase => Math.sin(phase) >= 0 ? 1 : -1;
const triangle = phase => 2 / Math.PI * Math.asin(Math.sin(phase));
const attack = (t, duration) => Math.min(1, t / .008) * Math.min(1, (duration - t) / .025);

export function synthesizeAudio() {
  let seed = 7149;
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const render = (duration, fn) => Float32Array.from({ length: Math.round(duration * SAMPLE_RATE) }, (_, i) => fn(i / SAMPLE_RATE));
  // Eight bars at 120 BPM. The final note releases before the loop restarts.
  const lead = [
    76,0,79,81,79,76,74,0, 72,76,79,0,81,79,76,0,
    77,0,81,84,81,77,76,0, 74,77,81,0,79,77,74,0,
    76,79,83,0,81,79,76,74, 72,0,76,79,81,79,76,0,
    77,81,84,0,83,81,79,77, 74,0,71,74,79,0,0,0,
  ];
  const roots = [48,48,53,50,48,45,53,55];
  const thirds = [4,4,4,3,4,3,4,4];
  const music = render(16, t => {
    const step = Math.floor(t / .25), local = t % .25, bar = Math.floor(t / 2);
    const note = lead[step], root = roots[bar];
    let sample = note ? pulse(TAU * hz(note) * local) * attack(local, .25) * Math.exp(-local * 4) * .12 : 0;
    // Bouncing bass, quietly arpeggiated chord and a compact drum pattern.
    const bassTime = t % .5, bassNote = root - 12 + (Math.floor(t / .5) % 2 ? 7 : 0);
    sample += triangle(TAU * hz(bassNote) * bassTime) * attack(bassTime, .5) * .19;
    const arp = root + 12 + [0, thirds[bar], 7, 12][step % 4];
    sample += triangle(TAU * hz(arp) * local) * attack(local, .25) * .055;
    const drumTime = t % 1;
    if (drumTime < .18) sample += Math.sin(TAU * (53 * drumTime + 8 * (1 - Math.exp(-drumTime * 24)))) * Math.exp(-drumTime * 24) * .29;
    const snareTime = (t + .5) % 1;
    if (snareTime < .12) sample += noise() * Math.exp(-snareTime * 34) * .18;
    if (local < .045) sample += noise() * Math.exp(-local * 95) * (step % 2 ? .07 : .045);
    return sample * Math.min(1, t / .01) * Math.min(1, (16 - t) / .03);
  });
  // Integer periods throughout two seconds keep the motor loop seamless.
  const engine = render(2, t => {
    const phase = TAU * 64 * t;
    return (Math.sin(phase) * .48 + triangle(phase * 2) * .25 + Math.sin(phase * 4) * .12 + Math.sin(phase * 7) * .05) * (.86 + .14 * Math.cos(TAU * 8 * t));
  });
  const bump = render(.24, t => {
    const thump = Math.sin(TAU * (75 * t + 3 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 19);
    const crunch = noise() * Math.exp(-t * 32);
    const metal = Math.sin(TAU * 790 * t) * Math.exp(-t * 42);
    return (thump * .5 + crunch * .36 + metal * .14) * Math.min(1, t / .002) * Math.min(1, (.24 - t) / .025);
  });
  return { music, engine, bump };
}

export function encodeWav(samples) {
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF'); wav.writeUInt32LE(36 + samples.length * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24); wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), 44 + i * 2));
  return wav;
}
