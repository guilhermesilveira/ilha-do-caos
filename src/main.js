import { CARS, PAINTS, DECALS, PHASES, WORLD, OUT_SECONDS, buildCar, normalizeChoices } from './rules.js';
import { carSVG } from './car-art.js';
import { createGame } from './game.js';

const $ = id => document.getElementById(id);
let choices = normalizeChoices(), step = 0, scene, pendingStart = false;
export let game;
try { choices = normalizeChoices(JSON.parse(localStorage.getItem('ilha-customization') || '{}')); } catch { /* Optional preference. */ }
const steps = [
  { key: 'weight', title: 'Escolha o peso.', next: 'ESCOLHER COR', label: 'PESO', options: CARS },
  { key: 'paint', title: 'Escolha a cor.', next: 'ESCOLHER LATERAIS', label: 'COR', options: PAINTS },
  { key: 'decal', title: 'Escolha as laterais.', next: 'JOGAR', label: 'LATERAIS', options: DECALS },
];
function saveChoices() { try { localStorage.setItem('ilha-customization', JSON.stringify(choices)); } catch { /* Storage can be disabled. */ } }
function updatePreview() {
  const car = buildCar({ ...choices, decal: step === 2 ? choices.decal : 'none' });
  if (step === 0) { car.color = '#c4ccbd'; car.dark = '#718276'; }
  $('car-preview').dataset.view = step === 2 ? 'side' : 'top';
  $('car-preview').dataset.weight = choices.weight;
  $('car-preview').innerHTML = carSVG(car) + (step === 2 ? carSVG(car, true) : '');
  $('car-preview').setAttribute('aria-label', step === 0 ? `Carro ${CARS.find(c=>c.id===choices.weight).name.toLowerCase()}` : `Carro ${PAINTS.find(p=>p.id===choices.paint).name.toLowerCase()}${step===2?`, estampa lateral: ${DECALS.find(d=>d.id===choices.decal).name.toLowerCase()}`:''}`);
  $('choice-description').textContent = step === 0 ? CARS.find(c=>c.id===choices.weight).description : steps[step].options.find(o=>o.id===choices[steps[step].key]).name;
}
function renderStep(focus = false) {
  const info = steps[step];
  $('step-title').textContent = info.title;
  $('step-counter').textContent = `0${step+1} / 03`;
  $('step-footer').textContent = `0${step+1} — ${info.label}`;
  $('step-next').innerHTML = `${info.next} <span>→</span>`;
  $('step-back').hidden = step === 0;
  document.querySelectorAll('[data-step]').forEach(el=>{
    el.classList.toggle('completed',Number(el.dataset.step)<step);
    if(Number(el.dataset.step)===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
  $('choices').className = `choices ${step===1?'colors':step===2?'decals':''}`;
  $('choices').setAttribute('aria-label',info.title.slice(0,-1));
  $('choices').replaceChildren();
  for(const option of info.options) {
    const b=document.createElement('button');b.className=`choice ${step===1?'color-choice':step===2?'decal-choice':''}`;
    b.dataset.option=option.id;b.setAttribute('aria-pressed',String(option.id===choices[info.key]));
    b.setAttribute('aria-label',step===0?`${option.name}, ${option.weight.toLocaleString('pt-BR')} quilos`:option.name);
    if(step===1){b.style.setProperty('--paint',option.color);b.innerHTML='<i aria-hidden="true"></i>';}
    else if(step===0)b.innerHTML=`<b>${option.name}</b><small>${option.weight.toLocaleString('pt-BR')} KG</small>`;
    else b.innerHTML=`<span class="decal-icon" aria-hidden="true">${({none:'—',bolt:'ϟ',stripes:'///',checks:'▦'})[option.id]}</span><b>${option.name}</b>`;
    b.addEventListener('click',()=>choose(option.id));$('choices').append(b);
  }
  updatePreview();if(focus)$('step-title').focus({preventScroll:true});
}
function choose(id) {
  choices[steps[step].key]=id;saveChoices();
  document.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.option===id)));updatePreview();
}
function showBanner(data) {
  $('banner').hidden=!data;
  for(const id of ['banner-action','resume','customize'])$(id).hidden=true;
  if(data){$('banner-kicker').textContent=data.kicker;$('banner-title').textContent=data.title;$('banner-text').textContent=data.text;}
}
function renderState(data) {
  const player=data.racers.find(r=>r.player), cpus=data.racers.filter(r=>!r.player&&r.alive).length;
  $('phase-label').textContent=`FASE ${data.phase} / 3`;
  $('opponents').textContent=`${cpus} CPU${cpus!==1?'s':''} · ${data.ghosts} fantasma${data.ghosts!==1?'s':''}`;
  $('speed').textContent=`${Math.round(data.speed)} KM/H`;
  $('safety').textContent=!player?.alive?'FIM DE JOGO':player.safe?'NA PLATAFORMA ✓':player.air?'NO AR ↗':player.landed?`VOLTE! ${player.clock.toFixed(1)}s`:`PRIMEIRO SALTO · ${Math.ceil(player.clock)}s`;
  $('safety').classList.toggle('danger',Boolean(player?.landed&&!player.safe&&!player.air));
  $('game-tip').textContent=player?.landed&&!player.safe?`VOLTE PELA RAMPA · ${OUT_SECONDS} SEGUNDOS`:'↑ ACELERA · ← → VIRA · ↓ RÉ · ESPAÇO FREIA';
}
function attachGame(audioContext) {
  game=createGame(audioContext);
  new ResizeObserver(syncGameSize).observe($('game'));
  game.events.once('island-ready',s=>{scene=s;game.sound.mute=false;if(pendingStart){pendingStart=false;scene.start(choices);}});
  game.events.on('island-ui',({kind,data})=>{
    if(kind==='banner')showBanner(data);
    if(kind==='start'){$('pause').disabled=true;$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pausar jogo');}
    if(kind==='state'){renderState(data);$('pause').disabled=!['playing','paused'].includes(data.mode);}
    if(kind==='pause'){
      $('pause').textContent=data?'▶':'Ⅱ';$('pause').setAttribute('aria-label',data?'Continuar jogo':'Pausar jogo');
      if(data){$('resume').hidden=false;$('customize').hidden=false;}
    }
    if(kind==='result'){
      showBanner({kicker:data.win?'ILHA CONQUISTADA.':'TENTE OUTRA VEZ.',title:data.win?'O caos tem dono.':'Fim de jogo.',text:data.win?`Você venceu as três fases em ${Math.round(data.elapsed)} segundos.`:'Escolha outro carro ou volte para a disputa.'});
      $('banner-action').hidden=false;$('customize').hidden=false;$('pause').disabled=true;
    }
  });
}
export async function beginGame() {
  saveChoices();$('setup-screen').hidden=true;$('play-screen').hidden=false;
  // Resume from this actual Play gesture, before awaiting browser fullscreen.
  // Phaser receives an already-running context even though assets load later.
  let audioContext=game?.sound.context;
  try {const Context=window.AudioContext||window.webkitAudioContext;if(!game&&Context)audioContext=new Context();} catch { /* Phaser can fall back to HTML audio. */ }
  const audioReady=audioContext?.resume().catch(()=>{});
  // Best effort browser fullscreen, with the whole viewport used in all browsers.
  let fullscreenReady;
  try {if(!document.fullscreenElement&&document.documentElement.requestFullscreen)fullscreenReady=document.documentElement.requestFullscreen().catch(()=>{});} catch { /* Viewport mode already fills the screen. */ }
  await audioReady;
  if(!game){pendingStart=true;showBanner({kicker:'ILHA DO CAOS',title:'Preparando…',text:''});attachGame(audioContext);}
  else {syncGameSize();scene.start(choices);}
  await fullscreenReady;syncGameSize();
}
function wakeAudio() {game?.sound.context?.resume().catch(()=>{});}
$('step-next').addEventListener('click',()=>{if(step<2){step++;renderStep(true);}else beginGame();});
$('step-back').addEventListener('click',()=>{if(step>0){step--;renderStep(true);}});
$('banner-action').addEventListener('click',()=>{wakeAudio();scene?.start(choices);});
$('resume').addEventListener('click',()=>{wakeAudio();scene?.togglePause();});
$('customize').addEventListener('click',()=>{
  scene?.menu();$('play-screen').hidden=true;$('setup-screen').hidden=false;step=0;renderStep(true);
});
$('pause').addEventListener('click',()=>{wakeAudio();scene?.togglePause();});
$('sound').addEventListener('click',()=>{
  if(!game)return;
  const muted=!game.sound.mute;game.sound.mute=muted;
  // The Web Audio gain getter may still report the previous render quantum.
  $('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',muted?'Ativar som':'Desativar som');
  if(!muted){wakeAudio();if(scene?.mode==='playing')scene.ensureMusic();}
});
$('fullscreen').addEventListener('click',async()=>{
  try {if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();} catch { /* Viewport fallback. */ }
});
function syncGameSize() {
  if(!game||$('play-screen').hidden)return;
  const rect=$('game').getBoundingClientRect(),width=Math.round(rect.width),height=Math.round(rect.height);
  if(width>0&&height>0&&(game.scale.gameSize.width!==width||game.scale.gameSize.height!==height))game.scale.resize(width,height);
}
for(const name of ['fullscreenchange','resize'])window.addEventListener(name,()=>requestAnimationFrame(syncGameSize));
for(const b of document.querySelectorAll('[data-control]')) {
  const release=()=>{if(scene)scene.touch[b.dataset.control]=false;b.classList.remove('held');};
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(scene)scene.touch[b.dataset.control]=true;b.classList.add('held');});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,release);
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
window.addEventListener('blur',()=>{document.querySelectorAll('[data-control]').forEach(b=>b.classList.remove('held'));});
window.addEventListener('keydown',e=>{
  // During play Phaser must receive the original event before it captures it.
  if($('setup-screen').hidden)return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    const info=steps[step],index=info.options.findIndex(o=>o.id===choices[info.key]);
    choose(info.options[(index+(e.key==='ArrowRight'?1:-1)+info.options.length)%info.options.length].id);
  }
});
renderStep();
const diagnosticCar=r=>({id:r.name,player:r.player,alive:r.alive,surface:r.surface,air:!!r.air,clock:r.clock,x:r.sprite.x,y:r.sprite.y,mass:r.sprite.body.mass,paint:r.config.paint,decal:r.config.decal,texture:r.sprite.texture.key,falls:r.falls,jumps:r.jumps,landings:r.landings,mistakes:r.mistakes});
window.islandDiagnostics=()=>({engine:`Phaser ${Phaser.VERSION}`,physics:'Matter',setupStep:step+1,choices:{...choices},world:WORLD,mode:scene?.mode||'setup',phase:scene?.phase,angle:scene?.angle,elapsed:scene?.elapsed,
  racers:scene?.cars.map(diagnosticCar),ghosts:scene?.ghosts.length||0,ghostCars:scene?.ghosts.map(diagnosticCar),
  audio:{muted:game?.sound.mute,context:game?.sound.context?.state,collisions:scene?.bumpCount||0,
    loops:game?.sound.sounds.filter(s=>s.loop).map(s=>({key:s.key,playing:s.isPlaying,paused:s.isPaused,rate:s.rate,volume:s.volume}))}});
