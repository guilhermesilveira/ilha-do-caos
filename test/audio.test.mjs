import { test } from 'node:test';
import assert from 'node:assert/strict';
import { synthesizeAudio, encodeWav, SAMPLE_RATE } from '../scripts/synthesize-audio.mjs';
import { engineMix } from '../src/audio.js';

const sounds = synthesizeAudio();
test('original music, motor and impact encode to audible, unclipped PCM WAV files', () => {
  for (const [key, seconds] of [['music',16],['engine',2],['bump',.24]]) {
    const samples=sounds[key], wav=encodeWav(samples);
    assert.equal(samples.length, Math.round(seconds*SAMPLE_RATE));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.toString('ascii',8,16),'WAVEfmt ');
    assert.equal(wav.readUInt32LE(24),SAMPLE_RATE);
    assert.equal(wav.readUInt32LE(40),samples.length*2);
    assert.equal(wav.length,44+samples.length*2);
    let energy=0,peak=0;
    for(const sample of samples){assert.ok(Number.isFinite(sample));energy+=sample*sample;peak=Math.max(peak,Math.abs(sample));}
    assert.ok(Math.sqrt(energy/samples.length)>.04,`${key} must carry an audible signal`);
    assert.ok(peak<1,`${key} must not clip`);
  }
});
test('loop boundaries have no large discontinuity', () => {
  for(const key of ['music','engine']){
    const samples=sounds[key];assert.ok(Math.abs(samples[0]-samples.at(-1))<.05);
  }
});
test('acceleration raises motor pitch and volume for every car weight', () => {
  for(const topSpeed of [5.1,6,6.8]){
    const idle=engineMix(0,topSpeed,0),gas=engineMix(0,topSpeed,1),fast=engineMix(topSpeed,topSpeed,1);
    assert.ok(idle.rate<gas.rate&&gas.rate<fast.rate);
    assert.ok(idle.volume<gas.volume&&gas.volume<fast.volume);
    assert.ok(engineMix(topSpeed,topSpeed,-1).rate>idle.rate);
    assert.ok(engineMix(topSpeed,topSpeed,1,true).rate>fast.rate);
    assert.deepEqual(engineMix(topSpeed*2,topSpeed,1),fast);
    assert.ok(fast.volume<=.25&&fast.rate<=2.5);
  }
});
