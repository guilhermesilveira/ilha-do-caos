import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARS, PAINTS, DECALS, PHASES, WORLD, ARENA, RAMP, PLATFORM_SWEEP_RADIUS, OUT_SECONDS, buildCar, normalizeChoices, opponentPaints, isRampLaunch, jumpTarget, advanceClock, matchOutcome, onPlatform } from '../src/rules.js';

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
test('every player paint is excluded from the complete opponent palette',()=>{
  for(const player of PAINTS){
    const opponents=opponentPaints(player.id);
    assert.equal(opponents.length,5);
    assert.ok(opponents.every(p=>p.id!==player.id&&p.color!==player.color));
    assert.equal(new Set(opponents.map(p=>p.id)).size,5);
  }
});
test('the ramp stays clear of the entire rotating collision barrier',()=>{
  assert.ok(RAMP.frontY-(ARENA.y+PLATFORM_SWEEP_RADIUS)>=38);
  // Test actual barrier corners throughout a full rotation, with car nose room.
  const corners=[[198,172],[-198,172],[203,162],[-203,162]];
  for(let degrees=0;degrees<360;degrees++)for(const[x,y]of corners){
    const a=degrees*Math.PI/180,worldY=ARENA.y+x*Math.sin(a)+y*Math.cos(a);
    assert.ok(worldY+30<RAMP.takeoffY-18);
  }
});
test('aligned jumps at all weights and speeds fit the platform throughout its rotation',()=>{
  for(const car of CARS)for(const speed of [2.2,3,car.speed])for(const offset of [-75,0,75])for(const vx of [-4,0,4]){
    const start={x:RAMP.x+offset,y:RAMP.takeoffY},velocity={x:vx,y:-speed};
    assert.ok(isRampLaunch(start,velocity));
    const landing=jumpTarget(start,velocity);
    for(let degrees=0;degrees<360;degrees+=5)assert.ok(onPlatform(landing.x,landing.y,degrees*Math.PI/180,36));
  }
});
test('a jump requires forward speed on the ramp, not entry from the side or below',()=>{
  const p={x:RAMP.x,y:RAMP.takeoffY};
  assert.equal(isRampLaunch(p,{x:0,y:0}),false);
  assert.equal(isRampLaunch(p,{x:0,y:3}),false);
  assert.equal(isRampLaunch({x:RAMP.x+100,y:p.y},{x:0,y:-4}),false);
  assert.equal(isRampLaunch({x:p.x,y:RAMP.frontY-20},{x:0,y:-4}),false);
});
