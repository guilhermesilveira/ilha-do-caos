import { ARENA, CARS, OUT_SECONDS, advanceClock, matchOutcome, onPlatform, wrapAngle } from './rules.js';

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
    this.load.audio('bump', toneData([110, 70, 40], .12, .15));
    this.load.audio('fall', toneData([330, 260, 170, 90], .5));
    this.load.audio('win', toneData([392, 494, 587, 784, 587, 784], 1.1));
    this.load.audio('music', toneData([196, 0, 294, 330, 392, 0, 330, 294, 220, 0, 330, 392, 440, 392, 330, 0, 174, 0, 262, 294, 349, 0, 294, 262, 196, 294, 392, 440, 392, 330, 294, 0], 8, .08));
  }
  create() {
    this.mode = 'menu'; this.phase = 1; this.angle = 0; this.elapsed = 0;
    this.cars = []; this.ghosts = []; this.demo = []; this.walls = []; this.touch = {};
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.makeTextures(); this.drawWorld();
    this.deckShadow = this.add.image(ARENA.x + 9, ARENA.y + 15, 'platform').setTint(0x071c26).setAlpha(.7).setDepth(1);
    this.deck = this.add.image(ARENA.x, ARENA.y, 'platform').setDepth(2);
    this.centerMark = this.add.text(ARENA.x, ARENA.y, '+', { fontFamily: 'monospace', fontSize: '54px', color: '#8daf7a' }).setOrigin(.5).setAlpha(.28).setDepth(3);
    this.makeGroundWalls();
    this.matter.world.setBounds(142, 48, 676, 633, 40);
    this.matter.world.pause();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,P,ESC,R');
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-R', () => { if (['playing', 'paused', 'result'].includes(this.mode)) this.start(this.selected); });
    this.game.events.on('blur', () => { if (this.mode === 'playing') this.togglePause(); this.touch = {}; });
    this.matter.world.on('collisionstart', event => {
      if (this.mode !== 'playing') return;
      for (const pair of event.pairs) {
        const a = pair.bodyA.gameObject, b = pair.bodyB.gameObject;
        if (a?.getData('car') && b?.getData('car') && this.elapsed - (this.lastBump || 0) > .15) {
          this.lastBump = this.elapsed; this.sfx('bump', .26);
          this.sparks((a.x + b.x) / 2, (a.y + b.y) / 2, 0xffd887);
          if (!this.reducedMotion && (a === this.player?.sprite || b === this.player?.sprite)) this.cameras.main.shake(75, .0018);
        }
      }
    });
    this.demo = [
      this.add.image(405, 270, 'car-light').setRotation(.55).setDepth(5),
      this.add.image(550, 330, 'car-medium').setRotation(-.9).setDepth(5),
      this.add.image(503, 207, 'car-heavy').setRotation(2.8).setDepth(5),
      this.add.image(340, 367, 'ghost').setAlpha(.5).setRotation(.8).setDepth(5),
    ];
    this.game.events.emit('island-ready', this);
  }
  makeTextures() {
    const texture = (key, width, height, draw) => {
      if (this.textures.exists(key)) return;
      const t = this.textures.createCanvas(key, width, height), c = t.context;
      c.imageSmoothingEnabled = false; draw(c); t.refresh();
    };
    for (const car of CARS) texture(`car-${car.id}`, 32, 48, c => {
      c.fillStyle = '#101a24'; c.fillRect(0, 7, 7, 11); c.fillRect(25, 7, 7, 11); c.fillRect(0, 32, 7, 12); c.fillRect(25, 32, 7, 12);
      c.fillStyle = car.dark; c.fillRect(5, 3, 22, 43); c.fillStyle = car.color; c.fillRect(7, 1, 18, 44); c.fillRect(4, 7, 24, 32);
      c.fillStyle = '#d8f6dc'; c.fillRect(7, 3, 6, 3); c.fillRect(20, 3, 5, 3);
      c.fillStyle = '#25434c'; c.fillRect(8, 15, 16, 10); c.fillStyle = '#a6d4cb'; c.fillRect(9, 15, 14, 3);
      c.fillStyle = '#283a46'; c.fillRect(9, 34, 14, 6);
      c.fillStyle = '#fff4cb';
      if (car.pattern === 'raio') { c.fillRect(16, 5, 4, 5); c.fillRect(12, 9, 6, 4); c.fillRect(12, 12, 3, 3); }
      if (car.pattern === 'listras') { c.fillRect(11, 3, 3, 11); c.fillRect(19, 3, 3, 11); c.fillRect(11, 26, 3, 7); c.fillRect(19, 26, 3, 7); }
      if (car.pattern === 'xadrez') for (let x = 8; x < 24; x += 4) for (let y = 5; y < 13; y += 4) if ((x + y) % 8 === 5) c.fillRect(x, y, 4, 4);
      c.fillStyle = '#ff7b72'; c.fillRect(7, 42, 5, 3); c.fillRect(20, 42, 5, 3);
    });
    texture('ghost', 32, 48, c => {
      c.fillStyle = '#302d53'; c.fillRect(0, 7, 7, 11); c.fillRect(25, 7, 7, 11); c.fillRect(0, 32, 7, 12); c.fillRect(25, 32, 7, 12);
      c.fillStyle = '#a9b7dc'; c.fillRect(5, 5, 22, 37); c.fillRect(9, 1, 14, 44);
      c.fillStyle = '#e2f5ef'; c.fillRect(8, 9, 16, 16); c.fillRect(8, 25, 4, 5); c.fillRect(16, 25, 4, 5);
      c.fillStyle = '#59457a'; c.fillRect(10, 15, 4, 5); c.fillRect(19, 15, 4, 5);
    });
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
  drawWorld() {
    const g = this.add.graphics().setDepth(0), rect = (x,y,w,h,c) => g.fillStyle(c).fillRect(x,y,w,h);
    rect(0,0,960,720,0x12313c);
    const random = new Phaser.Math.RandomDataGenerator(['ilha-do-caos']);
    for (let i = 0; i < 340; i++) rect(random.between(0, 238) * 4, random.between(0, 178) * 4, random.pick([8,12,16]), 3, random.pick([0x1a3d47,0x1c414a,0x183842]));
    rect(154,61,661,621,0x092731); rect(142,48,676,618,0x47645b);
    rect(151,56,658,601,0xb4ae83); rect(163,68,634,579,0xc7be91);
    for (let i=0;i<170;i++) rect(random.between(45,195)*4,random.between(19,158)*4,4,4,random.pick([0xb4ad81,0xd6cc9c,0xb9b78d]));
    // A lower loop leads back to the one fixed ramp.
    rect(222,83,516,520,0x65726a); rect(238,99,484,487,0x485d59); rect(255,115,450,453,0xb9b58b);
    rect(411,445,138,202,0x42565a); rect(420,445,120,202,0x657771);
    for(let y=460;y<637;y+=24) {rect(411,y,7,12,0xdce4b0);rect(542,y,7,12,0xdce4b0);}
    rect(407,480,146,48,0x192f38);rect(412,476,136,46,0xcab568);rect(420,476,120,38,0x8b8f62);
    for(let y=478;y<516;y+=9) rect(420,y,120,3,0xbfc27a);
    for(let x=427;x<537;x+=20) {rect(x,486,6,12,0xe3edb1);rect(x-4,490,14,4,0xe3edb1);}
    for(let x=420;x<540;x+=12) for(let y=618;y<642;y+=12) rect(x,y,12,12,((x+y)/12)%2===0?0xe3e4bf:0x324c50);
    // Small top-down palms, vegetation and mooring buoys.
    for(const [x,y] of [[182,96],[769,94],[181,607],[774,604]]) {
      rect(x+3,y+5,18,26,0x8c8d63);rect(x+9,y+8,5,28,0x756f4e);
      rect(x-8,y+3,38,11,0x4d7357);rect(x+4,y-10,13,35,0x4d7357);rect(x-3,y-3,26,24,0x5c8860);rect(x+6,y+3,9,10,0x86a16b);
    }
    for(const [x,y] of [[116,138],[848,151],[98,540],[851,561]]) {rect(x-5,y+5,22,12,0x0d2933);rect(x,y,12,12,0xe7be77);rect(x+2,y-2,8,4,0xffdda0);}
    this.add.text(480, 561, '↑  RAMPA  ↑', {fontFamily:'monospace',fontSize:'12px',color:'#dbe6b7'}).setOrigin(.5).setDepth(1);
    this.add.text(758, 349, 'VOLTE\nPELA\nRAMPA ↓', {fontFamily:'monospace',fontSize:'11px',align:'center',color:'#526758',lineSpacing:5}).setOrigin(.5).setDepth(1);
    this.add.text(202, 345, '↑\nPISTA\nDE\nRETORNO', {fontFamily:'monospace',fontSize:'10px',align:'center',color:'#526758',lineSpacing:3}).setOrigin(.5).setDepth(1);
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
  start(selected = 'medium') {
    this.tweens.killAll(); this.tweens.resumeAll(); this.time.removeAllEvents();
    for (const r of [...this.cars,...this.ghosts]) this.removeCar(r);
    for (const s of this.demo) s.destroy(); this.demo=[];
    this.cars=[]; this.ghosts=[]; this.selected=selected; this.mode='countdown'; this.phase=1; this.angle=0; this.elapsed=0; this.phaseElapsed=0; this.lastBump=-1; this.touch={};
    this.deck.setRotation(0);this.deckShadow.setRotation(0);this.updateWalls();this.matter.world.pause();
    this.player=this.makeCar(480,610,CARS.find(c=>c.id===selected),true,'VOCÊ');
    const others=CARS.filter(c=>c.id!==selected);
    this.makeCar(430,643,others[0],false,'BYTE');
    this.makeCar(530,643,others[1],false,'NOVA');
    this.emit('start');
    this.emit('banner',{kicker:'UMA RAMPA. UM OBJETIVO.',title:'3',text:'Segure ↑ ou W. Pegue velocidade e salte!'});
    let count=3;
    this.time.addEvent({delay:750,repeat:2,callback:()=>{
      count--; if(count>0) this.emit('banner',{kicker:'PREPARE O SALTO',title:String(count),text:'Segure ↑ ou W. A rampa faz o resto.'});
      else { this.mode='playing'; this.matter.world.resume(); this.spawnGhosts(); this.emit('banner',null); this.ensureMusic(); }
    }});
    this.publishState();
  }
  makeCar(x,y,config,player,name,ghost=false) {
    const sprite=this.matter.add.image(x,y,ghost?'ghost':`car-${config.id}`,null,{shape:{type:'rectangle',width:26,height:40},frictionAir:.035,restitution:.65,friction:0});
    sprite.setMass(ghost?1.8:config.mass).setFixedRotation().setData('car',true).setDepth(5);
    const shadow=this.add.ellipse(x+4,y+5,30,38,0x0a2027,.3).setDepth(4);
    const label=this.add.text(x,y-36,ghost?'':name,{fontFamily:'monospace',fontSize:'10px',color:player?'#efffc5':'#e1e6d4',backgroundColor:player?'#243c32':'#23333c',padding:{x:5,y:3}}).setOrigin(.5).setDepth(8);
    const timer=this.add.text(x,y+33,'',{fontFamily:'monospace',fontSize:'14px',color:'#ffb29b',stroke:'#182329',strokeThickness:4}).setOrigin(.5).setDepth(8);
    const r={sprite,shadow,label,timer,config,player,name,ghost,alive:true,surface:ghost?'deck':'ground',clock:20,landed:ghost,air:null,aiPath:0,decisionAt:0,target:{x:480,y:270},cooldown:0};
    if(ghost) {sprite.setAlpha(.52);this.ghosts.push(r);}else this.cars.push(r);
    this.setSurface(r,r.surface);return r;
  }
  spawnGhosts() {
    for(let i=0;i<3;i++) {
      const a=i*Math.PI*2/3;
      const r=this.makeCar(480+Math.cos(a)*125,278+Math.sin(a)*95,CARS[1],false,`FANTASMA ${i+1}`,true);
      r.sprite.setRotation(a);r.decisionAt=1.5+i*.7;
    }
  }
  setSurface(r,surface) {
    r.surface=surface;
    r.sprite.setCollisionCategory(surface==='deck'?DECK:GROUND).setCollidesWith(surface==='deck'?[DECK]:[GROUND,WALL]);
  }
  removeCar(r) {r.sprite.destroy();r.shadow.destroy();r.label.destroy();r.timer.destroy();}
  emit(kind,data) {this.game.events.emit('island-ui',{kind,data});}
  sfx(key,volume=.4) {if(!this.sound.mute && this.cache.audio.exists(key)) this.sound.play(key,{volume});}
  ensureMusic() {if(!this.sound.get('music')) this.sound.add('music',{loop:true,volume:.5}).play();else if(!this.sound.get('music').isPlaying) this.sound.get('music').play();}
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
    if(r.surface==='ground') {
      // Return around the raised deck instead of driving through its side.
      if(r.aiPath===0) {
        const side=s.x<480?235:725;
        r.target={x:side,y:574};
        if(s.y>553) r.aiPath=1;
      }
      if(r.aiPath===1) {r.target={x:480,y:618};if(Math.hypot(s.x-480,s.y-618)<43) r.aiPath=2;}
      if(r.aiPath===2) r.target={x:480,y:430};
    } else if(this.elapsed>r.decisionAt) {
      r.decisionAt=this.elapsed+Phaser.Math.FloatBetween(.65,1.2);
      const targets=this.cars.filter(c=>c.alive&&c!==r&&c.surface==='deck');
      const target=targets.length?Phaser.Utils.Array.GetRandom(targets):null;
      if(target && (r.ghost||Math.random()<.65)) {
        const dx=target.sprite.x-s.x,dy=target.sprite.y-s.y,len=Math.hypot(dx,dy)||1;
        r.target={x:target.sprite.x+dx/len*40,y:target.sprite.y+dy/len*40};
      } else {r.target={x:ARENA.x+Phaser.Math.Between(-115,115),y:ARENA.y+Phaser.Math.Between(-85,85)};}
      // Robots make imperfect decisions; no scripted eliminations.
      if(!r.ghost && !onPlatform(s.x,s.y,this.angle,45) && Math.random()<.77) r.target={x:ARENA.x,y:ARENA.y};
    }
    const desired=Math.atan2(r.target.x-s.x,-(r.target.y-s.y)),diff=wrapAngle(desired-s.rotation);
    const turn=clamp(diff*1.9,-1,1),gas=Math.abs(diff)>1.6?.24:Math.abs(diff)>.8?.55:1;
    return {gas,turn,brake:false};
  }
  tryJump(r) {
    const s=r.sprite, v=s.body.velocity;
    if(r.surface==='ground' && s.y<514 && s.y>454 && Math.abs(s.x-480)<57 && v.y< -2.1 && this.elapsed>r.cooldown) {
      const start={x:s.x,y:s.y},end={x:clamp(s.x+v.x*22,210,750),y:s.y-115-Math.abs(v.y)*10};
      r.air={progress:0,start,end};s.setStatic(true).setCollidesWith([]);this.sfx('jump',.25);
      this.tweens.add({targets:r.air,progress:1,duration:650,ease:'Linear',onComplete:()=>{
        if(!r.alive) return;
        r.air=null;s.setScale(1);s.setStatic(false).setMass(r.ghost?1.8:r.config.mass).setFixedRotation();
        s.setVelocity(v.x*.55,v.y*.4);r.cooldown=this.elapsed+1;
        if(onPlatform(s.x,s.y,this.angle)) {
          this.setSurface(r,'deck');r.landed=true;r.clock=OUT_SECONDS;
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
    this.setSurface(r,'ground');r.clock=OUT_SECONDS;r.aiPath=0;r.cooldown=this.elapsed+.5;this.pushOutside(r);
    if(r.player) {this.sfx('fall',.25);this.emit('fell');}
  }
  eliminate(r) {
    r.alive=false;r.sprite.setStatic(true).setCollidesWith([]);r.label.setText('FORA');r.timer.setText('');
    this.tweens.add({targets:[r.sprite,r.shadow,r.label],alpha:0,duration:500});
    if(!r.ghost) this.sfx('fall',.3);
  }
  beginFinal() {
    this.mode='transition';this.matter.world.pause();
    for(const g of this.ghosts) this.removeCar(g);this.ghosts=[];
    this.emit('banner',{kicker:'OS FANTASMAS SAÍRAM. AGORA É ENTRE VOCÊS.',title:'A ilha vai girar.',text:'Fique perto do centro e empurre o último rival.'});
    this.time.delayedCall(2600,()=>{
      this.phase=2;this.phaseElapsed=0;this.mode='playing';
      // Both finalists start the new phase safely, with equal opportunity.
      this.cars.filter(r=>r.alive).forEach((r,i)=>{
        if(r.air) this.tweens.killTweensOf(r.air);r.air=null;
        r.sprite.setScale(1).setStatic(false).setMass(r.config.mass).setFixedRotation().setPosition(415+i*130,278).setVelocity(0,0).setRotation(i? -Math.PI/2:Math.PI/2);
        this.setSurface(r,'deck');r.clock=OUT_SECONDS;r.landed=true;
      });
      this.matter.world.resume();this.emit('banner',null);this.emit('phase',2);
    });
  }
  finish(win) {
    this.mode='result';this.matter.world.pause();this.tweens.pauseAll();
    if(win) this.sfx('win',.35);
    this.emit('result',{win,elapsed:this.elapsed});this.publishState();
  }
  togglePause() {
    if(this.mode==='playing') {
      this.mode='paused';this.matter.world.pause();this.tweens.pauseAll();this.touch={};
      this.sound.get('music')?.pause();this.emit('banner',{kicker:'DÁ UM RESPIRO.',title:'Pit stop.',text:'Pressione P, Esc ou o botão de pausa para continuar.'});this.emit('pause',true);
    }else if(this.mode==='paused') {
      this.mode='playing';this.matter.world.resume();this.tweens.resumeAll();this.sound.get('music')?.resume();this.emit('banner',null);this.emit('pause',false);
    }
  }
  menu() {
    this.tweens.killAll();this.tweens.resumeAll();this.time.removeAllEvents();this.touch={};this.matter.world.pause();
    for(const r of [...this.cars,...this.ghosts]) this.removeCar(r);this.cars=[];this.ghosts=[];
    this.mode='menu';this.phase=1;this.angle=0;this.deck.setRotation(0);this.deckShadow.setRotation(0);this.sound.get('music')?.stop();
    this.demo=[this.add.image(415,270,'car-light').setRotation(.4).setDepth(5),this.add.image(550,330,'car-medium').setRotation(-.9).setDepth(5),this.add.image(505,200,'car-heavy').setRotation(2.8).setDepth(5)];
    this.emit('menu');this.emit('banner',null);
  }
  publishState() {
    this.emit('state',{mode:this.mode,phase:this.phase,elapsed:this.elapsed,speed:this.player?.alive?Math.hypot(this.player.sprite.body.velocity.x,this.player.sprite.body.velocity.y)*18:0,
      racers:this.cars.map(r=>({name:r.name,player:r.player,alive:r.alive,color:r.config.color,clock:r.clock,landed:r.landed,safe:r.surface==='deck'&&!r.air,air:!!r.air}))});
  }
  update(time,delta) {
    if(this.mode==='menu') {if(!this.reducedMotion) this.demo.forEach((s,i)=>{s.y+=Math.sin(time*.001+i*2)*.12;s.rotation+=.001;});return;}
    if(this.mode!=='playing') return;
    const dt=Math.min(delta/1000,.05);this.elapsed+=dt;this.phaseElapsed+=dt;
    if(this.phase===2) {
      // Rotation is applied to the surface AND its passengers, plus outward slip.
      const omega=.22+Math.min(this.phaseElapsed/90,.18),da=omega*dt;this.angle+=da;
      this.deck.setRotation(this.angle);this.deckShadow.setRotation(this.angle);this.updateWalls();
      for(const r of this.cars.filter(r=>r.alive&&r.surface==='deck'&&!r.air)) {
        const s=r.sprite,dx=s.x-ARENA.x,dy=s.y-ARENA.y;
        s.setPosition(ARENA.x+dx*Math.cos(da)-dy*Math.sin(da),ARENA.y+dx*Math.sin(da)+dy*Math.cos(da));
        s.setRotation(s.rotation+da);
        const outward=.0000018*(1+this.phaseElapsed/35)*r.config.mass;
        s.applyForce({x:dx*outward,y:dy*outward});
      }
    }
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
          if(r.ghost) {
            const a=Phaser.Math.FloatBetween(0,Math.PI*2);s.setPosition(480+Math.cos(a)*125,278+Math.sin(a)*90).setVelocity(0,0);r.decisionAt=0;
          }else this.drop(r);
        }
        r.shadow.setPosition(s.x+4,s.y+5).setScale(1);
      }
      r.shadow.setRotation(s.rotation);r.label.setPosition(s.x,s.y-36);r.timer.setPosition(s.x,s.y+34);
      if(!r.ghost) {
        const safe=r.surface==='deck'&&!r.air;
        r.clock=advanceClock(r.clock,safe,dt);
        r.timer.setText(!safe && r.landed?`${r.clock.toFixed(1)}s`:'');
        if(r.clock<=0) this.eliminate(r);
      }
    }
    // Resolve all timers together: player loss takes precedence over a tie.
    const outcome=matchOutcome(this.cars,this.phase);
    if(outcome==='lose') this.finish(false);
    else if(outcome==='win') this.finish(true);
    else if(outcome==='phase2') this.beginFinal();
    if(time>(this.lastUI||0)+70) {this.lastUI=time;this.publishState();}
  }
}

export function createGame() {
  return new Phaser.Game({type:Phaser.AUTO,parent:'game',width:960,height:720,backgroundColor:'#12313c',pixelArt:true,roundPixels:true,
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
    physics:{default:'matter',matter:{gravity:{x:0,y:0},enableSleeping:false,positionIterations:8,velocityIterations:8}},
    input:{activePointers:4},audio:{disableWebAudio:false},scene:[IslandScene],banner:false});
}
