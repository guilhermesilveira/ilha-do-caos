import { CARS } from './rules.js';
import { createGame } from './game.js';

const $ = id => document.getElementById(id);
let selected = 'medium', scene, previousSafety = '', currentState, helpPaused = false;
try { selected = localStorage.getItem('ilha-car') || selected; } catch { /* Storage may be disabled. */ }
if (!CARS.some(c => c.id === selected)) selected = 'medium';

function carSVG(c) {
  const pattern = c.pattern === 'raio' ? '<path fill="#fff5cf" d="M16 4h5l-4 5h3l-7 7 2-6h-3z"/>' : c.pattern === 'listras' ? '<path fill="#fff5cf" d="M11 3h3v11h-3zm8 0h3v11h-3zM11 26h3v7h-3zm8 0h3v7h-3z"/>' : '<path fill="#fff5cf" d="M8 4h4v4H8zm8 0h4v4h-4zM12 8h4v4h-4zm8 0h4v4h-4z"/>';
  return `<svg viewBox="0 0 32 48" aria-hidden="true" shape-rendering="crispEdges"><path fill="#0d141b" d="M0 7h7v11H0zm25 0h7v11h-7zM0 32h7v12H0zm25 0h7v12h-7z"/><path fill="${c.dark}" d="M5 3h22v43H5z"/><path fill="${c.color}" d="M7 1h18v44H7zM4 7h24v32H4z"/><path fill="#eff9cc" d="M7 3h6v3H7zm13 0h5v3h-5z"/>${pattern}<path fill="#25434c" d="M8 15h16v10H8zM9 34h14v6H9z"/><path fill="#a6d4cb" d="M9 15h14v3H9z"/><path fill="#ff7b72" d="M7 42h5v3H7zm13 0h5v3h-5z"/></svg>`;
}
for (const car of CARS) {
  const button = document.createElement('button'); button.className = 'car-option';
  button.style.setProperty('--car-color',car.color); button.dataset.car = car.id;
  button.setAttribute('aria-pressed', String(car.id === selected));
  button.innerHTML = `${carSVG(car)}<span><strong>${car.name}</strong><small>${car.className} · ${car.weight.toLocaleString('pt-BR')} KG</small></span><i class="selected-dot" aria-hidden="true"></i>`;
  button.addEventListener('click',()=>selectCar(car.id)); $('car-options').append(button);
}
function selectCar(id) {
  selected = id; const car = CARS.find(c=>c.id===id);
  try { localStorage.setItem('ilha-car',id); } catch { /* Optional preference. */ }
  document.querySelectorAll('[data-car]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.car===id)));
  $('car-description').textContent = car.description;
  $('stats').style.setProperty('--car-color',car.color);
  $('stats').innerHTML = ['VELOCIDADE','EMPURRÃO','AGILIDADE'].map((label,i)=>`<div class="stat"><span>${label}</span><span class="stat-bars" role="img" aria-label="${label}: ${car.stats[i]} de 5">${Array.from({length:5},(_,j)=>`<i class="${j<car.stats[i]?'filled':''}"></i>`).join('')}</span></div>`).join('');
}
selectCar(selected);

function showBanner(data) {
  $('banner').hidden = !data; $('banner-action').hidden = true;
  if(data) { $('banner-kicker').textContent = data.kicker; $('banner-title').textContent = data.title; $('banner-text').textContent = data.text; }
}
function renderState(data) {
  currentState = data;
  const player = data.racers.find(r=>r.player);
  const time = `${Math.floor(data.elapsed/60).toString().padStart(2,'0')}:${Math.floor(data.elapsed%60).toString().padStart(2,'0')}`;
  $('match-time').textContent=time;$('speed').textContent=`${Math.round(data.speed)} KM/H`;
  $('phase-badge').textContent=`FASE 0${data.phase}`;
  $('arena-status').textContent=`ILHA 0${data.phase} / ${data.phase===1?'DISPUTA NA PLATAFORMA':'FINAL GIRATÓRIA'}`;
  $('phase-description').textContent=data.phase===1?'Fase 1 · Plataforma parada':'Fase 2 · Plataforma giratória';
  let safety = player?.safe ? 'NA PLATAFORMA ✓' : player?.air ? 'NO AR ↗' : player?.landed ? `VOLTE! ${player.clock.toFixed(1)}s` : `SALTE! ${Math.ceil(player?.clock||20)}s`;
  if(!player?.alive) safety='FIM DE JOGO';
  $('safety').textContent=safety;$('safety').classList.toggle('danger',!player?.safe&&player?.landed&&!player?.air);
  const stateKey=data.racers.map(r=>`${r.name}${r.alive}${r.safe}${r.air}${Math.ceil(r.clock)}`).join('|');
  if(stateKey!==previousSafety) {
    previousSafety=stateKey;
    $('racers').innerHTML=data.racers.map(r=>`<div class="racer ${!r.alive?'out':''}" style="--racer-color:${r.color}"><i class="racer-chip"></i><div><b>${r.name}</b><small>${!r.alive?'ELIMINADO':r.safe?'NA PLATAFORMA':r.air?'SALTANDO':r.landed?'VOLTANDO À RAMPA':'PRIMEIRO SALTO'}</small></div><span class="racer-clock">${!r.alive?'×':r.safe?'✓':`${Math.ceil(r.clock)}s`}</span></div>`).join('');
  }
  $('footer-state').textContent=player?.safe?'SEGURE SEU ESPAÇO. CUIDADO COM AS BORDAS.':player?.landed?'PISTA DE RETORNO → RAMPA → PLATAFORMA':'ACELERE RETO PELA RAMPA. O SALTO É AUTOMÁTICO.';
}
export const game=createGame();
game.events.once('island-ready',s=>{scene=s;game.sound.mute=true;$('start').disabled=false;});
$('start').disabled=true;
game.events.on('island-ui',({kind,data})=>{
  if(kind==='banner') showBanner(data);
  if(kind==='start') {
    $('selection').hidden=true;$('race-panel').hidden=false;$('arena-hud').hidden=false;$('attract-caption').hidden=true;$('pause').disabled=false;
    $('panel-label').textContent='02 / NA DISPUTA';$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pausar jogo');
    $('race-heading').textContent='Segura essa ilha.';document.querySelector('.ghost-note').hidden=false;
    $('arena-shell').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  if(kind==='menu') {
    $('selection').hidden=false;$('race-panel').hidden=true;$('arena-hud').hidden=true;$('attract-caption').hidden=false;$('pause').disabled=true;
    $('panel-label').textContent='01 / SUA GARAGEM';$('arena-status').textContent='ILHA 01 / AQUECIMENTO';$('footer-state').textContent='ESCOLHA SEU CARRO PARA COMEÇAR';$('speed').textContent='0 KM/H';
  }
  if(kind==='state') renderState(data);
  if(kind==='phase') {document.querySelector('.ghost-note').hidden=true;$('race-heading').textContent='Agora é a final.';}
  if(kind==='pause') {$('pause').textContent=data?'▶':'Ⅱ';$('pause').setAttribute('aria-label',data?'Continuar jogo':'Pausar jogo');}
  if(kind==='result') {
    showBanner({kicker:data.win?'ILHA CONQUISTADA. RESPEITA O PILOTO.':'A ILHA NÃO PERDOA.',title:data.win?'O CAOS TEM DONO.':'FOI POR POUCO.',text:data.win?`Você foi o último na plataforma! Partida de ${Math.round(data.elapsed)} segundos.`:'Dez segundos passam voando. Troque o peso ou tente outra vez.'});
    $('banner-action').hidden=false;$('pause').disabled=true;
  }
});
$('start').addEventListener('click',()=>scene?.start(selected));
$('banner-action').addEventListener('click',()=>scene?.start(selected));
$('garage-back').addEventListener('click',()=>scene?.menu());
$('pause').addEventListener('click',()=>scene?.togglePause());
$('sound').addEventListener('click',()=>{
  game.sound.mute=!game.sound.mute;
  $('sound').setAttribute('aria-pressed',String(!game.sound.mute));$('sound').setAttribute('aria-label',game.sound.mute?'Ativar som':'Desativar som');
  document.querySelector('.sound-label').textContent=game.sound.mute?' OFF':' ON';
  if(!game.sound.mute && scene?.mode==='playing') scene.ensureMusic();
});
$('fullscreen').addEventListener('click',async()=>{
  try {if(document.fullscreenElement) await document.exitFullscreen();else await $('arena-shell').requestFullscreen();}
  catch {$('footer-state').textContent='TELA CHEIA INDISPONÍVEL NESTE NAVEGADOR.';}
  game.scale.refresh();
});
function closeHelp() {$('help').close();if(helpPaused && scene?.mode==='paused') scene.togglePause();helpPaused=false;}
$('help-open').addEventListener('click',()=>{helpPaused=scene?.mode==='playing';if(helpPaused) scene.togglePause();$('help').showModal();});
$('help-close').addEventListener('click',closeHelp);$('help-done').addEventListener('click',closeHelp);
$('help').addEventListener('cancel',event=>{event.preventDefault();closeHelp();});
for(const b of document.querySelectorAll('[data-control]')) {
  const release=()=>{if(scene) scene.touch[b.dataset.control]=false;b.classList.remove('held');};
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(scene) scene.touch[b.dataset.control]=true;b.classList.add('held');});
  for(const name of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(name,release);
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
window.addEventListener('blur',()=>{document.querySelectorAll('[data-control]').forEach(b=>b.classList.remove('held'));});
window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)&&!$('help').open) e.preventDefault();
  if(e.key==='Enter' && scene?.mode==='menu' && !$('help').open) scene.start(selected);
});
// Expose a bounded diagnostic snapshot for development and reproducible QA.
// No game cheats or external data are accepted by the production UI.
window.islandDiagnostics=()=>({engine:`Phaser ${Phaser.VERSION}`,physics:'Matter',mode:scene?.mode,phase:scene?.phase,angle:scene?.angle,elapsed:scene?.elapsed,
  racers:scene?.cars.map(r=>({name:r.name,alive:r.alive,surface:r.surface,clock:r.clock,x:r.sprite.x,y:r.sprite.y,mass:r.sprite.body.mass})),ghosts:scene?.ghosts.length});
