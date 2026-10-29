import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARS, PAINTS, DECALS, PHASES, WORLD, ARENA, OUT_SECONDS, buildCar, normalizeChoices, advanceClock, matchOutcome, onPlatform } from '../src/rules.js';

test('a fall grants exactly 15 seconds and landing restores the full 15',()=>{
  assert.equal(OUT_SECONDS,15);
  let clock=OUT_SECONDS;
  for(let i=0;i<899;i++)clock=advanceClock(clock,false,1/60);
  assert.ok(clock>0&&clock<.02);
  clock=advanceClock(clock,false,1/60);assert.ok(clock<1e-9);
  assert.equal(advanceClock(clock,false,1),0);
  assert.equal(advanceClock(2.4,true,1/60),15);
});
test('rotation changes the real safe surface',()=>{
  assert.equal(onPlatform(ARENA.x,ARENA.y,Math.PI/3),true);
  assert.equal(onPlatform(ARENA.x+180,ARENA.y,0),false);
  assert.equal(onPlatform(ARENA.x,ARENA.y+170,0),false);
  assert.equal(onPlatform(ARENA.x,ARENA.y+170,Math.PI/2),true);
  assert.equal(onPlatform(ARENA.x+170,ARENA.y,Math.PI/2),false);
});
test('phase rosters match 3 CPUs / 0 ghosts, 2 / 2, then 1 / 4',()=>{
  assert.deepEqual(PHASES.map(p=>[p.cpus,p.ghosts]),[[3,0],[2,2],[1,4]]);
  assert.deepEqual(PHASES.map(p=>p.rotating),[false,true,true]);
});
test('all three phases are required before the last CPU is defeated',()=>{
  const racers=[{player:true,alive:true},{alive:true},{alive:true},{alive:true}];
  assert.equal(matchOutcome(racers,1),null);
  racers[1].alive=false;assert.equal(matchOutcome(racers,1),'phase2');
  assert.equal(matchOutcome(racers,2),null);
  racers[2].alive=false;assert.equal(matchOutcome(racers,2),'phase3');
  assert.equal(matchOutcome(racers,3),null);
  racers[3].alive=false;assert.equal(matchOutcome(racers,3),'win');
});
test('player elimination takes precedence, including simultaneous timeouts',()=>{
  for(const phase of [1,2,3])assert.equal(matchOutcome([{player:true,alive:false},{alive:false},{alive:true}],phase),'lose');
});
test('paint and lateral stamps can be combined with every weight without changing physics',()=>{
  const textures=new Set();
  for(const weight of CARS)for(const paint of PAINTS)for(const decal of DECALS){
    const car=buildCar({weight:weight.id,paint:paint.id,decal:decal.id});
    assert.equal(car.id,weight.id);assert.equal(car.mass,weight.mass);assert.equal(car.speed,weight.speed);assert.equal(car.turn,weight.turn);
    assert.equal(car.paint,paint.id);assert.equal(car.color,paint.color);assert.equal(car.decal,decal.id);textures.add(car.texture);
  }
  assert.equal(textures.size,CARS.length*PAINTS.length*DECALS.length);
});
test('invalid saved choices fall back independently',()=>{
  assert.deepEqual(normalizeChoices({weight:'heavy',paint:'invalid',decal:'bolt'}),{weight:'heavy',paint:'green',decal:'bolt'});
});
test('drivable ground outside the platform is more than three times the original area',()=>{
  const platform=ARENA.halfW*2*ARENA.halfH*2;
  const previous=676*618-platform;
  assert.ok(WORLD.ground.width*WORLD.ground.height-platform>previous*3);
  for(const clearance of [ARENA.x-ARENA.halfW-WORLD.ground.x,ARENA.y-ARENA.halfH-WORLD.ground.y,WORLD.ground.x+WORLD.ground.width-ARENA.x-ARENA.halfW,WORLD.ground.y+WORLD.ground.height-ARENA.y-ARENA.halfH])assert.ok(clearance>=200);
});
