const prefs={fps:120,sound:true,vibration:true,meter:true,best:Array(levels.length).fill(0)};
let page=0,selected=0,progressStatus='';
function mergeProgress(data){
  if(!data || typeof data!=='object')return;
  if([30,60,90,120].includes(data.fps))prefs.fps=data.fps;
  for(const key of ['sound','vibration','meter'])if(typeof data[key]==='boolean')prefs[key]=data[key];
  if(Array.isArray(data.best))data.best.slice(0,levels.length).forEach((n,i)=>{
    if(Number.isSafeInteger(n)&&n>0)prefs.best[i]=Math.max(n,prefs.best[i]);
  });
}
try{mergeProgress(JSON.parse(localStorage.getItem('giza1')))}catch{}
try{if(window.Device)mergeProgress(JSON.parse(Device.loadProgress()))}catch{}
function save(){
  const data=JSON.stringify(prefs);
  try{localStorage.setItem('giza1',data)}catch{}
  if(window.Device){
    progressStatus=Device.saveProgress(data)?'':'Ошибка сохранения';
    Device.fps(prefs.fps);
  }
}
function restoreLegacy(scores){
  mergeProgress({best:scores.slice(0,5)});
  save();
  if(!progressStatus)progressStatus='Пройдено  '+prefs.best.filter(Boolean).length+' / '+levels.length;
  draw();
}
save();

function preview(i,source='levels'){
  selected=i;
  page=Math.floor(i/perChapter);
  previewParent=source;
  show('preview');
}
let region=0, atlasParent='levels', previewParent='levels', newBest=false;
let hud, hudKey='', hudButtons=[];
let screenId='home',returnScreen='home',game,field,buttons=[],particles=[],aim=false,audio;
const buzz=()=>{if(prefs.vibration && window.Device) Device.buzz()};
function tone(freq,duration=.09,delay=0){
  if(!prefs.sound || !audio)return;
  const osc=audio.createOscillator(), volume=audio.createGain(),t=audio.currentTime+delay;
  osc.type='sine';osc.frequency.value=freq;
  volume.gain.setValueAtTime(.001,t);
  volume.gain.linearRampToValueAtTime(.14,t+.008);
  volume.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(volume);volume.connect(audio.destination);
  osc.start(t);osc.stop(t+duration);
}
function effect(type,p,value){
  if(type==='shot')tone(330,.055);
  if(type==='boost'){tone(740);tone(990,.2,.08);buzz()}
  if(type==='match'){tone(520+value*135,.22);buzz()}
  if(type==='pop')for(let i=0;i<8;i++){
    particles.push({...p,vx:Math.random()*220-110,vy:Math.random()*220-140,t:.42,col:colors[value][0]});
  }
}

function show(id){
  pressed=null;swipe=null;aim=false;
  if(id==='play'){
    last=due=sampleStart=sampleCount=measured=0;
  }else if(!['pause','result','settings'].includes(id) && field){
    field.remove();field=null;game=null;
  }
  if(id!=='play' && canvas.animate){
    canvas.animate([{opacity:.78},{opacity:1}],{duration:155,easing:'ease-out'});
  }
  document.body.dataset.page=id;
  screenId=id;
  draw();
}
function start(i){
  if(field)field.remove();
  game=new Round(i,effect);
  page=Math.floor(i/perChapter);
  field=track(game);
  canvas.before(field);
  particles=[];hudKey='';
  newBest=false;
  show('play');
}
function settings(){returnScreen=screenId;show('settings')}
function pauseGame(){if(screenId==='play')show('pause')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
function goBack(){
  if(screenId==='home')return false;
  if(screenId==='play')pauseGame();
  else if(screenId==='settings')show(returnScreen);
  else if(screenId==='preview')show(previewParent);
  else if(screenId==='atlas')show(atlasParent);
  else if(screenId==='pause')show('play');
  else if(screenId==='result')show('levels');
  else show('home');
  return true;
}
function board(){
  const g=game,{x,y}=gun;
  c.clearRect(0,0,390,780);
  const key=[g.index,g.score,g.remaining].join('/');
  if(key!==hudKey){
    hudKey=key;
    hud=layer(390,120,()=>{
      drawHeader(g);
    });
    hudButtons=buttons.slice();
  }else buttons=hudButtons.slice();
  blit(hud,0,0,390,120);
  drawPieces(g,x,y);
}

function drawHeader(g){
  disc(39,46,'pause',pauseGame);
  disc(351,46,'gear',settings);
  const x=[109,195,281], labels=['УРОВЕНЬ','ОЧКИ','ШАРОВ'];
  [g.index+1,g.score,g.remaining].forEach((n,i)=>{
    label(labels[i],x[i],30,11.5,i===1?gold:teal);
    label(n,x[i],56,23,white,'bold','sans-serif','center',79);
  });
}
function drawPieces(g,x,y){
  const w=346/g.lanes.length;
  g.lanes.forEach((l,k)=>{
    const pct=Math.min(1,l.head/l.path.length),left=24+k*w;
    const col=g.freeze?teal:pct>.8?'#ff625d':l.factor>1.4?'#ff9b41':gold;
    box(left,85,w-5,6,3,'#001227','#506875',1);
    if(l.chain.length){
      box(left,85,(w-5)*pct,6,3,col);
      diamond(left+(w-5)*pct,88,5,white);
      if(!g.freeze && l.factor>1.4)label('×'+l.factor.toFixed(1),left+w*.5,103,13,gold);
    }else icon('check',left+w*.5,88,teal,.55);
  });
  if(aim){
    const dx=Math.cos(g.angle),dy=Math.sin(g.angle);
    const hit=g.target(g.angle);
    const stop=hit?hit.distance:500;
    for(let r=48;r<stop;r+=13){
      const px=x+dx*r,py=y+dy*r;
      if(py<110||py>645||px<0||px>390)break;
      circle(px,py,2.7,white,'#05102177',1);
    }
    if(hit)circle(hit.x,hit.y,16.5,null,g.bomb?'#ffb164':white,2.8);
  }
  for(const lane of g.lanes)drawLane(lane);
  scarab(x,y);
  c.save();c.translate(x,y);c.rotate(g.angle);
  poly([30,-10,46,0,30,10],gold,ink,2);c.restore();
  ball(x,y,g.bomb?5:g.current,22);
  ball(x,y+40,g.next,12);
  if(g.freeze>0)label('Лёд  '+Math.ceil(g.freeze),195,104,14,teal);
  if(g.shot)ball(g.shot.x,g.shot.y,g.shot.bomb?5:g.shot.color);
  for(const p of particles)diamond(p.x,p.y,p.t*11,p.col);
  const boostKey=g.uses.join('/')+g.bomb;
  if(boostKey!==boostCache.key){
    const count=buttons.length;
    boostCache.layer=layer(390,100,()=>{
      c.translate(0,-650);
      boosterRow(663,g.uses,true);
    });
    boostCache.key=boostKey;
    boostCache.buttons=buttons.slice(count);
  }else buttons.push(...boostCache.buttons);
  blit(boostCache.layer,0,650,390,100);
  if(prefs.meter)label(measured?measured+' FPS':'… FPS',195,759,11.5,muted);
  if(screenId!=='play')overlay(g);
}
const boostCache={};
const screens={home,levels:chapter,atlas,preview:briefing,settings:settingsScreen,help:helpScreen,play:board,result:board,pause:board};
function draw(){
  buttons=[];
  screens[screenId]();
}
function pointer(e){
  const rect=canvas.getBoundingClientRect();
  return {x:(e.clientX-rect.left)*390/rect.width,y:(e.clientY-rect.top)*780/rect.height};
}

let pressed=null,swipe=null;
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  if(window.AudioContext && prefs.sound){
    audio=audio||new AudioContext();audio.resume();
  }
  const p=pointer(e);
  if(screenId==='levels'||screenId==='atlas')swipe=p;
  pressed=buttons.find(b=>inside(p,b));
  if(pressed && screenId!=='play')draw();
  if(!pressed&&screenId==='play'&&p.y>98&&p.y<660){
    aim=true;canvas.onpointermove(e);
  }
};
function inside(p,b){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h}
canvas.onpointermove=e=>{
  if(!aim||!e.isPrimary)return;
  const p=pointer(e);
  game.angle=Math.atan2(p.y-gun.y,p.x-gun.x);
};
canvas.onpointercancel=()=>{aim=false;pressed=null;swipe=null;draw()};
canvas.onpointerup=e=>{
  if(!e.isPrimary)return;
  const p=pointer(e),tap=pressed,begin=swipe;
  pressed=null;swipe=null;
  if(begin&&Math.abs(p.x-begin.x)>48&&Math.abs(p.x-begin.x)>Math.abs(p.y-begin.y)){
    turnPage(p.x<begin.x?1:-1);
    tone(540,.05);
  }else if(tap&&inside(p,tap)){
    tap.fn();tone(610,.055);
    if(screenId!=='play')draw();
  }else if(aim&&screenId==='play'){
    if(dist(p,gun)<45)game.swap();
    else game.shoot(Math.atan2(p.y-gun.y,p.x-gun.x));
  }else if(tap)draw();
  aim=false;
};
let last=0,due=0,sampleStart=0,sampleCount=0,measured=0;
function frame(now){
  requestAnimationFrame(frame);
  if(screenId!=='play')return;
  // At 120 run on every display callback. Accumulate deadlines for lower caps.
  const period=1000/prefs.fps;
  if(prefs.fps<120 && now+.8<due)return;
  if(!due || now-due>=period)due=now;
  due+=period;
  const dt=last?Math.min(.075,(now-last)/1000):0;
  last=now;
  if(!sampleStart)sampleStart=now;
  else sampleCount++;
  if(now-sampleStart>=1000){
    measured=Math.round(sampleCount*1000/(now-sampleStart));
    sampleStart=now;sampleCount=0;
  }
  game.tick(dt);
  particles=particles.filter(p=>{
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=330*dt;p.t-=dt;return p.t>0;
  });
  if(game.result){
    if(game.result==='win'){
      newBest=game.score>prefs.best[game.index];
      prefs.best[game.index]=Math.max(prefs.best[game.index],game.score);save();
      [523,659,784,1046].forEach((f,i)=>tone(f,.3,.11*i));
    }else tone(147,.42);
    show('result');
  }else draw();
}
function boot(){
  document.body.dataset.page=screenId;
  draw();requestAnimationFrame(frame);
}
if(document.readyState==='complete')boot();
else window.addEventListener('load',boot,{once:true});

function drawLane(g){
  const inserting=g.motion && g.motion.type==='insert'?g.motion.index:-1;
  for(let i=g.visible()-1;i>=0;i--){
    if(i===inserting)continue;
    const p=g.pos(i);ball(p.x,p.y,g.chain[i]);
  }
  if(inserting>=0){
    const p=g.pos(inserting),u=g.motion.elapsed/g.motion.duration;
    circle(p.x,p.y,14+5*u,null,'rgba(255,232,158,'+(1-u)+')',2);
    ball(p.x,p.y,g.chain[inserting],14+1.4*Math.sin(Math.PI*u));
  }
}
