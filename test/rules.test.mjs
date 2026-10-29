import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARS, ARENA, OUT_SECONDS, advanceClock, matchOutcome, onPlatform } from '../src/rules.js';

test('a fall grants exactly ten seconds, expires at zero, and a safe return restores all ten',()=>{
  let clock=OUT_SECONDS;
  for(let i=0;i<599;i++) clock=advanceClock(clock,false,1/60);
  assert.ok(clock>0&&clock<.02);
  clock=advanceClock(clock,false,1/60);assert.ok(clock<1e-9);
  clock=advanceClock(clock,false,1);assert.equal(clock,0);
  assert.equal(advanceClock(2.4,true,1/60),10);
});
test('the actual rotated platform defines safety, including its edges',()=>{
  assert.equal(onPlatform(ARENA.x,ARENA.y,Math.PI/3),true);
  assert.equal(onPlatform(ARENA.x+180,ARENA.y,0),false);
  assert.equal(onPlatform(ARENA.x,ARENA.y+170,0),false);
  assert.equal(onPlatform(ARENA.x,ARENA.y+170,Math.PI/2),true);
  assert.equal(onPlatform(ARENA.x+170,ARENA.y,Math.PI/2),false);
});
test('three racers become two finalists, then exactly one champion',()=>{
  const racers=[{player:true,alive:true},{alive:true},{alive:true}];
  assert.equal(matchOutcome(racers,1),null);
  racers[1].alive=false;assert.equal(matchOutcome(racers,1),'phase2');
  assert.equal(matchOutcome(racers,2),null);
  racers[2].alive=false;assert.equal(matchOutcome(racers,2),'win');
});
test('player elimination ends the game even on a simultaneous timeout',()=>{
  assert.equal(matchOutcome([{player:true,alive:false},{alive:false},{alive:false}],1),'lose');
  assert.equal(matchOutcome([{player:true,alive:false},{alive:true}],2),'lose');
});
test('every weight really changes mass, acceleration, steering and top speed',()=>{
  for(const key of ['mass','power','turn','speed','color','pattern']) assert.equal(new Set(CARS.map(c=>c[key])).size,3,key);
  assert.ok(CARS[0].mass<CARS[1].mass&&CARS[1].mass<CARS[2].mass);
  assert.ok(CARS[0].speed>CARS[1].speed&&CARS[1].speed>CARS[2].speed);
});
