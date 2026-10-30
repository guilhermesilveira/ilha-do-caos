import { ARENA, CARS, DECALS, PHASES, WORLD, RAMP, OUT_SECONDS, buildCar, normalizeChoices, opponentPaints, isRampLaunch, jumpTarget, advanceClock, matchOutcome, onPlatform, wrapAngle } from './rules.js';
import { drawCar } from './car-art.js';
import { engineMix } from './audio.js';

const { Body } = Phaser.Physics.Matter.Matter;
const GROUND = 1, DECK = 2, WALL = 8;
const clamp = Phaser.Math.Clamp;

function toneData(notes, seconds, volume = .2) {
  const rate = 22050, count = Math.floor(rate * seconds);
  const data = new Uint8Array(44 + count * 2), view = new DataView(data.buffer);
  const str = (p, s) => [...s].forEach((c, i) => view.setUint8(p + i, c.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, 36 + count * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  str(36, 'data'); view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const t = i / rate, beat = seconds / notes.length, f = notes[Math.floor(t / beat)];
    const envelope = Math.min(1, (t % beat) * 90) * Math.max(0, 1 - (t % beat) / beat);
    const sample = f ? Math.sign(Math.sin(t * f * Math.PI * 2)) * envelope * volume : 0;
    view.setInt16(44 + i * 2, sample * 32767, true);
  }
  let binary = '';
  for (let i = 0; i < data.length; i += 8192) binary += String.fromCharCode(...data.subarray(i, i + 8192));
  return 'data:audio/wav;base64,' + btoa(binary);
}

export class IslandScene extends Phaser.Scene {
  constructor() { super('island'); }
  preload() {
    this.load.audio('jump', toneData([240, 340, 480, 640], .25));
    this.load.audio('bump', 'audio/bump.wav');
    this.load.audio('engine', 'audio/engine.wav');
    this.load.audio('fall', toneData([330, 260, 170, 90], .5));
    this.load.audio('win', toneData([392, 494, 587, 784, 587, 784], 1.1));
    this.load.audio('music', 'audio/music.wav');
  }
  create() {
    this.mode = 'menu'; this.phase = 1; this.angle = 0; this.elapsed = 0;
    this.cars = []; this.ghosts = []; this.walls = []; this.touch = {};
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.makeTextures(); this.drawWorld();
    this.deckShadow = this.add.image(ARENA.x + 9, ARENA.y + 15, 'platform').setTint(0x071c26).setAlpha(.7).setDepth(1);
    this.deck = this.add.image(ARENA.x, ARENA.y, 'platform').setDepth(2);
    this.centerMark = this.add.text(ARENA.x, ARENA.y, '+', { fontFamily: 'monospace', fontSize: '54px', color: '#8daf7a' }).setOrigin(.5).setAlpha(.28).setDepth(3);
    this.makeGroundWalls();
    const g = WORLD.ground;
    this.matter.world.setBounds(g.x, g.y, g.width, g.height, 40);
    this.matter.world.pause();
    this.scale.on('resize',this.fitCamera,this);this.fitCamera();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,P,ESC,R');
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-R', () => { if (['playing', 'paused', 'result'].includes(this.mode)) this.start(this.selected); });
    this.game.events.on('blur', () => { if (this.mode === 'playing') this.togglePause(); this.touch = {}; });
    this.matter.world.on('collisionstart', event => {
      if (this.mode !== 'playing') return;
      for (const pair of event.pairs) {
        const a = pair.bodyA.gameObject, b = pair.bodyB.gameObject;
        if (a?.getData('car') && b?.getData('car') && this.elapsed - this.lastBump > .12) {
          const impact=Math.hypot(pair.bodyA.velocity.x-pair.bodyB.velocity.x,pair.bodyA.velocity.y-pair.bodyB.velocity.y);
          const distance=Math.hypot((a.x+b.x)/2-this.player.sprite.x,(a.y+b.y)/2-this.player.sprite.y);
          this.lastBump = this.elapsed; this.sfx('bump', clamp(.32+impact*.07,.32,.85)*clamp(1-distance/1100,.3,1));
          this.bumpCount=(this.bumpCount||0)+1;
          this.sparks((a.x + b.x) / 2, (a.y + b.y) / 2, 0xffd887);
          if (!this.reducedMotion && (a === this.player?.sprite || b === this.player?.sprite)) this.cameras.main.shake(75, .0018);
        }
      }
    });
    this.game.events.emit('island-ready', this);
  }
  makeTextures() {
    const texture = (key, width, height, draw) => {
      if (this.textures.exists(key)) return;
      const t = this.textures.createCanvas(key, width, height), c = t.context;
      c.imageSmoothingEnabled = false; draw(c); t.refresh();
    };
    texture('platform', 384, 322, c => {
      c.fillStyle = '#182c32'; c.fillRect(0, 0, 384, 322);
      c.fillStyle = '#def194'; c.fillRect(4, 4, 376, 314);
      c.fillStyle = '#577b5d'; c.fillRect(11, 11, 362, 300);
      for (let x = 15; x < 368; x += 25) for (let y = 15; y < 310; y += 25) {
        c.fillStyle = (x + y) % 50 === 30 ? '#658968' : '#608364'; c.fillRect(x, y, 24, 24);
        c.fillStyle = '#729674'; c.fillRect(x + 2, y + 2, 2, 2);
      }
      c.strokeStyle = '#bed78e'; c.lineWidth = 2; c.setLineDash([7, 8]); c.strokeRect(25, 25, 334, 272);
      for (const [x, y] of [[4,4], [364,4], [4,302], [364,302]]) { c.fillStyle='#f1f8c3'; c.fillRect(x,y,16,16); c.fillStyle='#769b65'; c.fillRect(x+5,y+5,6,6); }
      c.fillStyle='#bbd88b'; c.fillRect(154,2,76,7); c.fillRect(154,313,76,7);
    });
    texture('pixel', 4, 4, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 4, 4); });
  }
  ensureCarTexture(car) {
    if(this.textures.exists(car.texture)) return;
    const texture=this.textures.createCanvas(car.texture,40,60),ctx=texture.context;
    ctx.imageSmoothingEnabled=false;ctx.scale(1.25,1.25);drawCar(ctx,car);texture.refresh();
  }
  ensureGhostTexture(car) {
    const key=`ghost-${car.paint}`;
    if(!this.textures.exists(key)){
      const texture=this.textures.createCanvas(key,40,60),c=texture.context;
      c.imageSmoothingEnabled=false;c.scale(1.25,1.25);drawCar(c,car);
      c.fillStyle='#f3f8e8';c.fillRect(8,8,16,16);c.fillRect(8,24,4,5);c.fillRect(16,24,4,5);
      c.fillStyle='#33434b';c.fillRect(10,14,4,5);c.fillRect(19,14,4,5);texture.refresh();
    }
    return key;
  }
  fitCamera() {
    const {width,height}=this.scale.gameSize;
    const fit=Math.min(width/WORLD.width,height/WORLD.height);
    const zoom=width<height?Math.max(fit,.75):fit;
    const camera=this.cameras.main;
    camera.setBackgroundColor('#12313c').setBounds(0,0,WORLD.width,WORLD.height).setZoom(zoom);
    if(this.player?.alive)camera.startFollow(this.player.sprite,true,.12,.12);
    else camera.centerOn(WORLD.width/2,WORLD.height/2);
  }
  drawWorld() {
    const g=this.add.graphics().setDepth(0),rect=(x,y,w,h,c)=>g.fillStyle(c).fillRect(x,y,w,h);
    rect(0,0,WORLD.width,WORLD.height,0x12313c);
    const random=new Phaser.Math.RandomDataGenerator(['ilha-do-caos-v2']);
    for(let i=0;i<360;i++) rect(random.between(0,318)*4,random.between(0,238)*4,12,3,0x1c414a);
    rect(28,36,1232,912,0x092731);rect(24,24,1232,912,0x53715b);
    rect(32,32,1216,896,0xb4ae83);rect(44,44,1192,872,0xc7be91);
    for(let i=0;i<800;i++) rect(random.between(13,306)*4,random.between(13,225)*4,4,4,random.pick([0xb4ad81,0xd6cc9c,0xb9b78d]));
    // Generous drivable ground on every side; a wide loop returns to the ramp.
    rect(282,114,716,736,0x778574);rect(292,124,696,716,0x566c60);rect(352,184,576,596,0xc7be91);
    for(let y=143;y<815;y+=38){rect(320,y,4,20,0xaabd91);rect(958,y,4,20,0xaabd91);}
    for(let x=358;x<936;x+=38){rect(x,151,20,4,0xaabd91);rect(x,809,20,4,0xaabd91);}
    const front=RAMP.frontY,back=front+RAMP.height;
    rect(540,back-6,200,922-back,0x42565a);rect(552,back-6,176,922-back,0x657771);
    for(let y=back;y<910;y+=24){rect(540,y,8,12,0xdce4b0);rect(732,y,8,12,0xdce4b0);}
    // A visible jump gap stays clear even when the deck's corner points south.
    rect(536,front-38,208,38,0x233f43);rect(536,front-38,208,4,0x88a08a);
    rect(537,front+4,206,RAMP.height+3,0x192f38);rect(544,front,192,RAMP.height,0xcab568);rect(552,front,176,RAMP.height-8,0x8b8f62);
    for(let y=front+4;y<back-8;y+=10)rect(552,y,176,3,0xbfc27a);
    for(let x=569;x<722;x+=24){rect(x,front+18,6,15,0xe3edb1);rect(x-4,front+21,14,4,0xe3edb1);}
    for(let x=552;x<728;x+=16)for(let y=876;y<908;y+=16)rect(x,y,16,16,((x+y)/16)%2===0?0xe3e4bf:0x324c50);
    for(const[x,y]of[[95,98],[1180,95],[100,835],[1180,837],[170,400],[1110,395]]){
      rect(x+9,y+8,7,30,0x756f4e);rect(x-8,y+3,40,12,0x4d7357);rect(x+4,y-10,14,38,0x4d7357);rect(x-3,y-3,28,26,0x5c8860);rect(x+6,y+3,10,11,0x86a16b);
    }
    this.add.text(640,RAMP.frontY+RAMP.height+49,'↑  RAMPA  ↑',{fontFamily:'monospace',fontSize:'17px',color:'#dbe6b7'}).setOrigin(.5).setDepth(1);
    for(const x of [320,960])this.add.text(x,694,'↓ RETORNO',{fontFamily:'monospace',fontSize:'14px',color:'#d0d7ac'}).setOrigin(.5).setDepth(1);
  }
  makeGroundWalls() {
    this.walls = [
      {dx:0,dy:-167,w:396,h:10}, {dx:0,dy:167,w:396,h:10},
      {dx:-198,dy:0,w:10,h:324}, {dx:198,dy:0,w:10,h:324},
    ].map(w => ({ ...w, body:this.matter.add.rectangle(ARENA.x+w.dx,ARENA.y+w.dy,w.w,w.h,{isStatic:true,collisionFilter:{category:WALL,mask:GROUND},friction:0,restitution:.3}) }));
  }
  updateWalls() {
    for(const w of this.walls) {
      Body.setPosition(w.body, {x:ARENA.x + w.dx*Math.cos(this.angle)-w.dy*Math.sin(this.angle), y:ARENA.y+w.dx*Math.sin(this.angle)+w.dy*Math.cos(this.angle)});
      Body.setAngle(w.body, this.angle);
    }
  }
  start(choices = {}) {
    this.stopEngine();this.sound.get('music')?.stop();
    this.tweens.killAll();this.tweens.resumeAll();this.time.removeAllEvents();
    for(const r of [...this.cars,...this.ghosts])this.removeCar(r);
    this.cars=[];this.ghosts=[];this.selected=normalizeChoices(choices);this.mode='countdown';this.phase=1;this.angle=0;this.elapsed=0;this.phaseElapsed=0;this.lastBump=-1;this.touch={};
    this.deck.setRotation(0);this.deckShadow.setRotation(0);this.updateWalls();this.matter.world.pause();
    this.player=this.makeCar(640,815,buildCar(this.selected),true,'player');
    this.fitCamera();this.cameras.main.centerOn(this.player.sprite.x,this.player.sprite.y);
    const spawns=[[575,860],[705,860],[640,902]];
    const paints=opponentPaints(this.selected.paint);
    spawns.forEach((spawn,i)=>this.makeCar(...spawn,buildCar({weight:CARS[i].id,paint:paints[i].id,decal:DECALS[(i+1)%DECALS.length].id}),false,`cpu-${i+1}`));
    this.spawnGhosts(PHASES[0].ghosts);
    this.emit('start');
    this.emit('banner',{kicker:'FASE 1 · VOCÊ + 3 CPUs · 1 FANTASMA',title:'3',text:'Segure ↑ ou W e acelere pela rampa.'});
    let count=3;
    this.time.addEvent({delay:750,repeat:2,callback:()=>{
      count--;if(count>0)this.emit('banner',{kicker:'PREPARE O SALTO',title:String(count),text:'Segure ↑ ou W. A rampa faz o resto.'});
      else{this.mode='playing';this.matter.world.resume();this.emit('banner',null);this.ensureMusic();this.updateEngine(0,.016);}
    }});
    this.publishState();
  }
  makeCar(x,y,config,player,name,ghost=false) {
    if(!ghost)this.ensureCarTexture(config);
    const texture=ghost?this.ensureGhostTexture(config):config.texture;
    const sprite=this.matter.add.image(x,y,texture,null,{shape:{type:'rectangle',width:32,height:48},frictionAir:.035,restitution:.65,friction:0});
    sprite.setMass(ghost?1.8:config.mass).setFixedRotation().setData('car',true).setDepth(5);
    const shadow=this.add.ellipse(x+4,y+5,36,45,0x0a2027,.3).setDepth(4);
    const timer=this.add.text(x,y+39,'',{fontFamily:'monospace',fontSize:'14px',color:'#ffb29b',stroke:'#182329',strokeThickness:4}).setOrigin(.5).setDepth(8);
    const r={sprite,shadow,timer,config,player,name,ghost,alive:true,surface:ghost?'deck':'ground',clock:ghost?null:OUT_SECONDS,landed:ghost,air:null,aiPath:y>740?2:0,decisionAt:0,target:{x:ARENA.x,y:ARENA.y},cooldown:0,falls:0,jumps:0,landings:0,nextMistake:this.elapsed+Phaser.Math.FloatBetween(2,4),mistakeUntil:0,steerBias:0,mistakes:0};
    if(ghost) {sprite.setAlpha(.65);this.ghosts.push(r);}else this.cars.push(r);
    this.setSurface(r,r.surface);return r;
  }
  spawnGhosts(count) {
    for(const g of this.ghosts)this.removeCar(g);this.ghosts=[];
    const cpuPaints=new Set(this.cars.filter(r=>r.alive).map(r=>r.config.paint));
    const paints=opponentPaints(this.selected.paint).filter(p=>!cpuPaints.has(p.id));
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+Math.PI/4;
      const r=this.makeCar(ARENA.x+Math.cos(a)*140,ARENA.y+Math.sin(a)*107,{...buildCar({paint:paints[i%paints.length].id}),mass:1.8},false,`ghost-${i+1}`,true);
      r.sprite.setRotation(a);r.decisionAt=this.elapsed+1+i*.3;
    }
  }
  setSurface(r,surface) {
    r.surface=surface;
    r.sprite.setCollisionCategory(surface==='deck'?DECK:GROUND).setCollidesWith(surface==='deck'?[DECK]:[GROUND,WALL]);
  }
  removeCar(r) {r.sprite.destroy();r.shadow.destroy();r.timer.destroy();}
  emit(kind,data) {this.game.events.emit('island-ui',{kind,data});}
  sfx(key,volume=.4) {if(!this.sound.mute && this.cache.audio.exists(key)) this.sound.play(key,{volume});}
  ensureMusic() {
    if(!this.cache.audio.exists('music'))return;
    const music=this.sound.get('music')||this.sound.add('music',{loop:true,volume:.48});
    if(music.isPaused)music.resume();else if(!music.isPlaying)music.play();
  }
  updateEngine(gas,dt) {
    if(!this.cache.audio.exists('engine')||!this.player?.alive)return;
    const engine=this.sound.get('engine')||this.sound.add('engine',{loop:true,volume:.045,rate:.72});
    if(engine.isPaused)engine.resume();else if(!engine.isPlaying)engine.play();
    const s=this.player.sprite, mix=engineMix(Math.hypot(s.body.velocity.x,s.body.velocity.y),this.player.config.speed,gas,!!this.player.air);
    const blend=1-Math.exp(-dt*9);
    engine.setRate(Phaser.Math.Linear(engine.rate,mix.rate,blend));
    engine.setVolume(Phaser.Math.Linear(engine.volume,mix.volume,blend));
  }
  stopEngine() {this.sound.get('engine')?.stop();}
  sparks(x,y,tint) {
    for(let i=0;i<5;i++) {
      const p=this.add.image(x,y,'pixel').setTint(tint).setDepth(9);
      this.tweens.add({targets:p,x:x+Phaser.Math.Between(-25,25),y:y+Phaser.Math.Between(-25,25),alpha:0,duration:220,onComplete:()=>p.destroy()});
    }
  }
  steer(r,gas,turn,brake,dt) {
    const s=r.sprite,vel=s.body.velocity,forward={x:Math.sin(s.rotation),y:-Math.cos(s.rotation)};
    const longitudinal=vel.x*forward.x+vel.y*forward.y, side={x:Math.cos(s.rotation),y:Math.sin(s.rotation)};
    const lateral=vel.x*side.x+vel.y*side.y, grip=brake ? .03 : r.config.grip;
    s.setVelocity(vel.x-side.x*lateral*grip,vel.y-side.y*lateral*grip);
    const reverse=longitudinal<-.8?-1:1;
    if(turn) s.setRotation(s.rotation+turn*r.config.turn*clamp(Math.abs(longitudinal)/3,.3,1)*reverse*dt*60);
    if(gas) {
      const power=gas>0?1:.55;
      s.applyForce({x:forward.x*r.config.mass*r.config.power*gas*power,y:forward.y*r.config.mass*r.config.power*gas*power});
    }
    if(brake) s.setVelocity(s.body.velocity.x*.87,s.body.velocity.y*.87);
    const max=r.config.speed*(r.ghost ? .8 : 1),speed=Math.hypot(s.body.velocity.x,s.body.velocity.y);
    if(speed>max) s.setVelocity(s.body.velocity.x*max/speed,s.body.velocity.y*max/speed);
  }
  aiControls(r) {
    const s=r.sprite;
    if(r.ghost&&this.elapsed>r.nextMistake){
      r.nextMistake=this.elapsed+Phaser.Math.FloatBetween(3,5);r.mistakeUntil=this.elapsed+Phaser.Math.FloatBetween(.35,.8);r.steerBias=Phaser.Math.FloatBetween(-.4,.4);r.mistakes++;
    }
    if(r.ghost&&this.elapsed<r.mistakeUntil)return {gas:.15,turn:r.steerBias,brake:false};
    if(r.surface==='ground') {
      const side=s.x<ARENA.x?320:960;
      if(r.aiPath===0){r.target={x:side,y:s.y};if(s.y>RAMP.approachY-70)r.aiPath=2;else if(Math.abs(s.x-ARENA.x)>285)r.aiPath=1;}
      if(r.aiPath===1){r.target={x:side,y:RAMP.approachY+10};if(s.y>RAMP.approachY-45)r.aiPath=2;}
      if(r.aiPath===2){r.target={x:RAMP.x,y:RAMP.approachY};if(Math.hypot(s.x-RAMP.x,s.y-RAMP.approachY)<45)r.aiPath=3;}
      if(r.aiPath===3)r.target={x:RAMP.x,y:RAMP.takeoffY-60};
    } else if(this.elapsed>r.decisionAt) {
      r.decisionAt=this.elapsed+Phaser.Math.FloatBetween(.65,1.2);
      const targets=this.cars.filter(c=>c.alive&&c!==r&&c.surface==='deck');
      const target=targets.length?Phaser.Utils.Array.GetRandom(targets):null;
      if(target && Math.random()<(r.ghost ? .85 : .65)) {
        const dx=target.sprite.x-s.x,dy=target.sprite.y-s.y,len=Math.hypot(dx,dy)||1;
        r.target={x:target.sprite.x+dx/len*40,y:target.sprite.y+dy/len*40};
      } else {r.target={x:ARENA.x+Phaser.Math.Between(-115,115),y:ARENA.y+Phaser.Math.Between(-85,85)};}
      // Robots make imperfect decisions; no scripted eliminations.
      if(!onPlatform(s.x,s.y,this.angle,45) && Math.random()<(r.ghost ? .35 : .77)) r.target={x:ARENA.x,y:ARENA.y};
    }
    const desired=Math.atan2(r.target.x-s.x,-(r.target.y-s.y)),diff=wrapAngle(desired-s.rotation);
    const turn=clamp(diff*1.9,-1,1),gas=Math.abs(diff)>1.6 ? .24 : Math.abs(diff)>.8 ? .55 : 1;
    return {gas,turn,brake:false};
  }
  tryJump(r) {
    const s=r.sprite, v=s.body.velocity;
    if(r.surface==='ground' && isRampLaunch(s,v) && this.elapsed>r.cooldown) {
      const start={x:s.x,y:s.y},end=jumpTarget(start,v);r.jumps++;
      const landingVelocity={x:v.x*.35,y:v.y*.25};
      r.air={progress:0,start,end};s.setStatic(true).setCollidesWith([]);this.sfx('jump',.25);
      this.tweens.add({targets:r.air,progress:1,duration:RAMP.flightMs,ease:'Linear',onComplete:()=>{
        if(!r.alive) return;
        r.air=null;s.setScale(1);s.setStatic(false).setMass(r.ghost?1.8:r.config.mass).setFixedRotation();
        s.setVelocity(landingVelocity.x,landingVelocity.y);r.cooldown=this.elapsed+1;
        if(onPlatform(s.x,s.y,this.angle)) {
          this.setSurface(r,'deck');r.landed=true;r.clock=r.ghost?null:OUT_SECONDS;r.landings++;
          if(r.player) this.emit('landed');this.sparks(s.x,s.y,0xd5ed9f);
        }else {this.setSurface(r,'ground');r.aiPath=0;this.pushOutside(r);}
      }});
    }
  }
  pushOutside(r) {
    const s=r.sprite,dx=s.x-ARENA.x,dy=s.y-ARENA.y,c=Math.cos(this.angle),sn=Math.sin(this.angle);
    let x=dx*c+dy*sn,y=-dx*sn+dy*c;
    const nx=Math.abs(x)/(ARENA.halfW+34),ny=Math.abs(y)/(ARENA.halfH+34);
    if(nx>ny) x=Math.sign(x||1)*(ARENA.halfW+34);else y=Math.sign(y||1)*(ARENA.halfH+34);
    s.setPosition(ARENA.x+x*c-y*sn,ARENA.y+x*sn+y*c);
  }
  drop(r) {
    this.setSurface(r,'ground');r.clock=r.ghost?null:OUT_SECONDS;r.falls++;r.aiPath=0;r.cooldown=this.elapsed+.5;this.pushOutside(r);
    if(r.player) {this.sfx('fall',.25);this.emit('fell');}
  }
  eliminate(r) {
    r.alive=false;r.sprite.setStatic(true).setCollidesWith([]);r.timer.setText('');
    this.tweens.add({targets:[r.sprite,r.shadow],alpha:0,duration:500});
    if(!r.ghost) this.sfx('fall',.3);
  }
  beginPhase(next) {
    this.stopEngine();
    this.mode='transition';this.matter.world.pause();this.tweens.pauseAll();this.touch={};
    const phase=PHASES[next-1];
    this.emit('banner',{kicker:`FASE ${next} · VOCÊ + ${phase.cpus} CPU${phase.cpus>1?'s':''} + ${phase.ghosts} FANTASMAS`,title:phase.name,text:next===2?'A plataforma começa a girar. Fique perto do centro.':'Mais fantasmas. Mais giro. Derrube o último rival.'});
    this.time.delayedCall(2600,()=>{
      this.phase=next;this.phaseElapsed=0;this.angle=0;this.deck.setRotation(0);this.deckShadow.setRotation(0);this.updateWalls();this.tweens.resumeAll();
      const survivors=this.cars.filter(r=>r.alive);
      survivors.forEach((r,i)=>{
        if(r.air)this.tweens.killTweensOf(r.air);r.air=null;
        const a=i*Math.PI*2/survivors.length;
        r.sprite.setScale(1).setStatic(false).setMass(r.config.mass).setFixedRotation().setPosition(ARENA.x+Math.cos(a)*85,ARENA.y+Math.sin(a)*65).setVelocity(0,0).setRotation(a-Math.PI/2);
        this.setSurface(r,'deck');r.clock=OUT_SECONDS;r.landed=true;r.decisionAt=0;
      });
      this.spawnGhosts(phase.ghosts);this.mode='playing';this.matter.world.resume();this.emit('banner',null);this.emit('phase',next);this.publishState();
    });
  }
  finish(win) {
    this.stopEngine();
    this.mode='result';this.matter.world.pause();this.tweens.pauseAll();
    if(win) this.sfx('win',.35);
    this.emit('result',{win,elapsed:this.elapsed});this.publishState();
  }
  togglePause() {
    if(this.mode==='playing') {
      this.mode='paused';this.matter.world.pause();this.tweens.pauseAll();this.touch={};
      this.sound.get('music')?.pause();this.sound.get('engine')?.pause();this.emit('banner',{kicker:'DÁ UM RESPIRO.',title:'Pit stop.',text:'Pressione P, Esc ou o botão de pausa para continuar.'});this.emit('pause',true);
    }else if(this.mode==='paused') {
      this.mode='playing';this.matter.world.resume();this.tweens.resumeAll();this.ensureMusic();this.updateEngine(0,.016);this.emit('banner',null);this.emit('pause',false);
    }
  }
  menu() {
    this.stopEngine();
    this.tweens.killAll();this.tweens.resumeAll();this.time.removeAllEvents();this.touch={};this.matter.world.pause();
    for(const r of [...this.cars,...this.ghosts]) this.removeCar(r);this.cars=[];this.ghosts=[];
    this.mode='menu';this.phase=1;this.angle=0;this.deck.setRotation(0);this.deckShadow.setRotation(0);this.sound.get('music')?.stop();
    this.cameras.main.stopFollow();
    this.emit('menu');this.emit('banner',null);
  }
  publishState() {
    this.emit('state',{mode:this.mode,phase:this.phase,ghosts:this.ghosts.length,elapsed:this.elapsed,speed:this.player?.alive?Math.hypot(this.player.sprite.body.velocity.x,this.player.sprite.body.velocity.y)*18:0,
      racers:this.cars.map(r=>({name:r.name,player:r.player,alive:r.alive,color:r.config.color,clock:r.clock,landed:r.landed,safe:r.surface==='deck'&&!r.air,air:!!r.air}))});
  }
  update(time,delta) {
    if(this.mode==='menu')return;
    if(this.mode!=='playing') return;
    const dt=Math.min(delta/1000,.05);this.elapsed+=dt;this.phaseElapsed+=dt;
    const playerGas=(this.keys.UP.isDown||this.keys.W.isDown||this.touch.gas?1:0)-(this.keys.DOWN.isDown||this.keys.S.isDown||this.touch.reverse?1:0);
    this.updateEngine(playerGas,dt);
    if(PHASES[this.phase-1].rotating) {
      // Rotation is applied to the surface AND its passengers, plus outward slip.
      const omega=(this.phase===3 ? .29 : .18)+Math.min(this.phaseElapsed/90,.12),da=omega*dt;this.angle+=da;
      this.deck.setRotation(this.angle);this.deckShadow.setRotation(this.angle);this.updateWalls();
      for(const r of [...this.cars,...this.ghosts].filter(r=>r.alive&&r.surface==='deck'&&!r.air)) {
        const s=r.sprite,dx=s.x-ARENA.x,dy=s.y-ARENA.y;
        s.setPosition(ARENA.x+dx*Math.cos(da)-dy*Math.sin(da),ARENA.y+dx*Math.sin(da)+dy*Math.cos(da));
        s.setRotation(s.rotation+da);
        const outward=.0000018*(1+this.phaseElapsed/35)*r.config.mass;
        s.applyForce({x:dx*outward,y:dy*outward});
      }
    }
    const expired=[];
    for(const r of [...this.cars,...this.ghosts]) {
      if(!r.alive) continue;
      const s=r.sprite;
      if(r.air) {
        const a=r.air,t=a.progress;
        s.setPosition(Phaser.Math.Linear(a.start.x,a.end.x,t),Phaser.Math.Linear(a.start.y,a.end.y,t));s.setScale(1+Math.sin(t*Math.PI)*.32);
        r.shadow.setPosition(s.x+6,s.y+6+Math.sin(t*Math.PI)*32).setScale(1-Math.sin(t*Math.PI)*.25);
      } else {
        let input;
        if(r.player) input={gas:(this.keys.UP.isDown||this.keys.W.isDown||this.touch.gas?1:0)-(this.keys.DOWN.isDown||this.keys.S.isDown||this.touch.reverse?1:0),turn:(this.keys.RIGHT.isDown||this.keys.D.isDown||this.touch.right?1:0)-(this.keys.LEFT.isDown||this.keys.A.isDown||this.touch.left?1:0),brake:this.keys.SPACE.isDown||this.touch.brake};
        else input=this.aiControls(r);
        this.steer(r,input.gas,input.turn,input.brake,dt);
        this.tryJump(r);
        if(r.surface==='deck'&&!onPlatform(s.x,s.y,this.angle,3)) {
          this.drop(r);
        }
        r.shadow.setPosition(s.x+4,s.y+5).setScale(1);
      }
      r.shadow.setRotation(s.rotation);r.timer.setPosition(s.x,s.y+40);
      if(!r.ghost) {
        const safe=r.surface==='deck'&&!r.air;
        r.clock=advanceClock(r.clock,safe,dt);
        r.timer.setText(!safe && r.landed?`${r.clock.toFixed(1)}s`:'');
        if(r.clock<=0)expired.push(r);
      }
    }
    // Resolve ties once per phase: player loss first, otherwise one CPU is last.
    const eliminated=expired.find(r=>r.player)||expired[0];
    if(eliminated)this.eliminate(eliminated);
    const outcome=matchOutcome(this.cars,this.phase);
    if(outcome==='lose') this.finish(false);
    else if(outcome==='win') this.finish(true);
    else if(outcome?.startsWith('phase'))this.beginPhase(Number(outcome.slice(5)));
    if(time>(this.lastUI||0)+70) {this.lastUI=time;this.publishState();}
  }
}

export function createGame(audioContext) {
  return new Phaser.Game({type:Phaser.AUTO,parent:'game',width:WORLD.width,height:WORLD.height,backgroundColor:'#12313c',pixelArt:true,roundPixels:true,
    scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},
    physics:{default:'matter',matter:{gravity:{x:0,y:0},enableSleeping:false,positionIterations:8,velocityIterations:8}},
    input:{activePointers:4},audio:{disableWebAudio:false,...(audioContext?{context:audioContext}:{})},scene:[IslandScene],banner:false});
}
