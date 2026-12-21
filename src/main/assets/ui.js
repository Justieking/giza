const prefs={fps:120,sound:true,vibration:true,best:Array(levels.length).fill(0)};
let page=0,selected=0,progressStatus='';
function mergeProgress(data){
  if(!data || typeof data!=='object')return;
  if([30,60,90,120].includes(data.fps))prefs.fps=data.fps;
  for(const key of ['sound','vibration'])if(typeof data[key]==='boolean')prefs[key]=data[key];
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
  if(!progressStatus)progressStatus='Пройдено  '+prefs.best.filter(Boolean).length+' / 100';
  draw();
}
save();
function preview(i){
  selected=i;
  page=Math.floor(i/10);
  show('preview');
}
function selectChapter(){
  page=Math.floor(Math.max(0,prefs.best.findIndex(n=>!n))/10);
  show('levels');
}
const tierColor=['#69f7bf','#88d3ff','#ffbc60','#ff8482'];
function chapter(){
  header('Главы');
  button(21,108,52,52,'‹',()=>page=(page+9)%10,false,32);
  button(317,108,52,52,'›',()=>page=(page+1)%10,false,32);
  label(chapters[page],195,121,20,gold);
  label('Глава '+(page+1)+' из 10',195,149,14,teal);
  for(let j=0;j<10;j++){
    const i=page*10+j,x=18+(j%2)*181,y=188+Math.floor(j/2)*101;
    const l=levels[i],done=prefs.best[i];
    button(x,y,172,88,'',()=>preview(i));
    label('Уровень '+(i+1),x+86,y+21,17);
    label(difficulties[l.tier],x+86,y+45,14,tierColor[l.tier]);
    label(done?'Рекорд  '+done:'Цепочек  '+l.routes.length,x+86,y+68,13,done?teal:'#bdd1db');
  }
  label('Пройдено  '+prefs.best.filter(Boolean).length+' / 100',195,728,17,gold);
}
function briefing(){
  const l=levels[selected];
  header('Уровень '+(selected+1));
  label(chapters[page],195,111,19,white);
  label(difficulties[l.tier],195,155,27,tierColor[l.tier]);
  c.save();c.translate(195,301);c.scale(.48,.48);c.translate(-195,-382);
  for(const route of l.routes){
    const path=pathFor(route);
    c.beginPath();
    for(let j=0;j<path.length;j+=4)c.lineTo(path[j].x,path[j].y);
    paint(null,gold,16);paint(null,ink,10);
    const end=path[path.length-1];
    circle(end.x,end.y,18,'#ff5f62',white,3);
    for(let k=0;k<4;k++)ball(path[30*k].x,path[30*k].y,k);
  }
  scarab(195,408);ball(195,408,1,20);c.restore();
  label('Цепочек  '+l.routes.length+'     •     Шаров  '+l[1],195,444,18);
  label(l.routes.map((_,k)=>rhythms[l.pattern?1+(l.pattern-1+k)%4:0]).join('  ·  '),195,476,14,teal);
  rule(195,513,130);
  label('Бустеры на попытку',195,549,18,gold);
  ['Лёд','Бомба','Откат'].forEach((s,k)=>label(s+' × '+l.boosts[k],75+120*k,588,17));
  label(prefs.best[selected]?'Рекорд  '+prefs.best[selected]:'Защити все ворота',195,638,16,teal);
  button(45,681,300,60,'Начать',()=>start(selected),true,21);
}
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
  screenId=id;aim=false;
  if(id==='play'){last=due=sampleStart=sampleCount=measured=0}
  draw();
}
function start(i){
  if(field)field.remove();
  game=new Round(i,effect);
  field=track(game);
  canvas.before(field);
  particles=[];hudKey='';
  show('play');
}
function settings(){returnScreen=screenId;show('settings')}
function pauseGame(){if(screenId==='play')show('pause')}
document.addEventListener('visibilitychange',()=>{if(document.hidden) pauseGame()});
function goBack(){
  if(screenId==='home')return false;
  if(screenId==='play')pauseGame();
  else if(screenId==='settings')show(returnScreen);
  else if(screenId==='preview')show('levels');
  else if(screenId==='pause')show('play');
  else show('home');
  return true;
}
function button(x,y,w,h,title,fn,active=false,size=17){
  buttons.push({x,y,w,h,fn});
  box(x,y+4,w,h,15,active?'#94461a':'#020e19');
  box(x,y,w,h,15,active?gradient(y,h,'#ffeb99','#ffb43d','#f7952b'):gradient(y,h,'#1a4c60','#0a2a40'),active?'#fff1b7':'#508091',1.5);
  box(x+4,y+4,w-8,h-8,12,null,active?'#b95a2155':'#ffffff13');
  if(title==='⚙'||title==='Ⅱ') icon(title==='⚙'?'settings':'pause',x+w/2,y+h/2,white);
  else label(title,x+w/2,y+h/2+1,size,active?'#44220e':white);
}
function header(str){
  button(19,29,48,48,'‹',goBack,false,32);
  label(str,200,54,23,gold);
}
function home(){
  blit(landscape);
  button(320,24,48,48,'⚙',settings,false,26);
  label('GIZA',195,137,89,'#542f28','bold','serif');
  label('GIZA',195,132,89,gradient(93,73,'#fffad8','#ffdf80','#e59036'),'bold','serif');
  label('С О К Р О В И Щ А   Н И Л А',195,195,13,white);
  rule(195,216,68);
  scarab(195,445);ball(195,445,1,23);
  const fresh=prefs.best.findIndex(n=>!n);
  button(48,513,294,66,fresh<0?'Играть снова':'Играть  ·  '+(fresh+1)+' уровень',()=>preview(Math.max(0,fresh)),true,21);
  button(48,598,294,56,'Выбор уровня',selectChapter);
  button(48,670,294,56,'Как играть',()=>show('help'));
  rule(195,753,40);
}
function menu(){
  blit(landscape);box(0,0,390,780,0,'#041a2bea');
  if(screenId==='levels'){
    chapter();
  }else if(screenId==='preview'){
    briefing();
  }else if(screenId==='settings'){
    header('Настройки');
    label('Частота кадров',195,162,21);
    [30,60,90,120].forEach((rate,i)=>button(23+i*88,202,79,53,rate,()=>{
      prefs.fps=rate;save();
    },prefs.fps===rate));
    label('Доступный FPS зависит от экрана',195,287,14,'#add0dc','normal');
    for(let [key,title,y] of [['sound','Звук',355],['vibration','Вибрация',434]]){
      label(title,101,y+25,19);
      button(220,y,124,50,prefs[key]?'Вкл':'Выкл',()=>{
        prefs[key]=!prefs[key];save();if(key==='vibration')buzz();
      },prefs[key]);
    }
    if(window.Device)button(48,525,294,54,'Перенести из Giza 0.2',()=>Device.legacy());
    label(progressStatus||'Рекорды сохраняются на устройстве',195,610,14,teal);
    button(48,643,294,58,'Готово',goBack,true);
  }else{
    header('Как играть');
    [0,0,0].forEach((n,i)=>ball(150+i*45,143,n,23));
    ['Собери в ряд три шара одного цвета','или больше, пока цепочка не дошла','до красных ворот.','','Веди пальцем, чтобы прицелиться.','Отпусти, чтобы выстрелить.','Коснись скарабея, чтобы поменять','текущий шар со следующим.'].forEach((s,i)=>label(s,195,202+i*26,17,white,'normal'));
    rule(195,426,115);
    ['Лёд останавливает цепочку на 6 с','Бомба убирает до семи шаров','Откат отодвигает цепочку назад'].forEach((s,i)=>label(s,195,474+i*44,16,teal));
    label('Запас обновляется при старте уровня.',195,612,14);
    button(48,669,294,56,'Понятно',goBack,true);
  }
}
function board(){
  const g=game,{x,y}=gun;
  c.clearRect(0,0,390,780);
  const key=[g.index,g.score,g.remaining,...g.uses,g.bomb,measured].join('/');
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
  button(18,26,49,49,'Ⅱ',pauseGame,false,20);
  label('УРОВЕНЬ '+(g.index+1),135,37,13,teal);
  label(g.score,135,63,24);
  label('ШАРОВ',254,37,13,teal);label(g.remaining,254,63,23);
  button(322,26,49,49,'⚙',settings,false,25);
  label(measured?measured+' FPS':'… FPS',195,15,12,teal);
}
function drawPieces(g,x,y){
  const w=346/g.lanes.length;
  g.lanes.forEach((l,k)=>{
    const pct=Math.min(1,l.head/l.path.length);
    box(22+k*w,93,w-5,5,2,'#224253');
    if(l.chain.length)box(22+k*w,93,(w-5)*pct,5,2,pct>.8?'#ff625d':l.factor>1.4?'#ff9b41':gold);
    if(!g.freeze && l.factor>1.4 && l.chain.length)label('×'+l.factor.toFixed(1),22+w*(k+.5),110,13,gold);
  });
  if(aim){
    const targets=[];
    for(const lane of g.lanes)for(let i=0;i<lane.visible();i++)targets.push(lane.pos(i));
    for(let r=47;r<500;r+=13){
      const p={x:x+Math.cos(g.angle)*r,y:y+Math.sin(g.angle)*r};
      if(p.y<110||p.y>645)break;
      if(targets.some(q=>(p.x-q.x)**2+(p.y-q.y)**2<D*D))break;
      circle(p.x,p.y,2.3,white);
    }
  }
  for(const lane of g.lanes)drawLane(lane);
  scarab(x,y);
  c.save();c.translate(x,y);c.rotate(g.angle);
  poly([31,-11,48,0,31,11],gold,ink,2);c.restore();
  ball(x,y,g.bomb?5:g.current,22);
  circle(x,y+42,14,ink,gold,1.5);ball(x,y+42,g.next,12);
  if(g.freeze>0)label('Лёд  '+Math.ceil(g.freeze),x,y-56,15,teal);
  if(g.shot)ball(g.shot.x,g.shot.y,g.shot.bomb?5:g.shot.color);
  for(let p of particles)diamond(p.x,p.y,p.t*11,p.col);
  const boostKey=g.uses.join('/')+g.bomb;
  if(boostKey!==boostCache.key){
    const n=buttons.length;
    boostCache.layer=layer(390,100,()=>{
      c.translate(0,-650);
      drawBoosts(g);
    });
    boostCache.key=boostKey;
    boostCache.buttons=buttons.slice(n);
  }else buttons.push(...boostCache.buttons);
  blit(boostCache.layer,0,650,390,100);
  if(screenId!=='play')overlay(g);
}
const boostCache={};
function drawBoosts(g){
  ['Лёд','Бомба','Откат'].forEach((str,k)=>{
    let left=12+k*124;
    button(left,665,118,79,'',()=>game.boost(k),k===1&&g.bomb);
    const col=g.uses[k]?teal:'#70919d';
    if(k===1)ball(left+51,690,5,16);
    else icon(k?'back':'ice',left+51,690,col);
    label(g.uses[k],left+88,690,17,k===1&&g.bomb?ink:gold);
    label(str,left+59,722,15,k===1&&g.bomb?ink:white);
  });
}
function overlay(g){
  buttons=[];
  box(0,0,390,780,0,'#000d1bc9');
  box(30,188,330,414,25,gradient(188,414,'#164458','#07192c'),gold,2);
  const win=g.result==='win',paused=screenId==='pause';
  label(paused?'Пауза':win?'Победа!':'Ворота открыты',195,247,29,gold);
  label(levels[g.index][0]+'  ·  '+g.score+' очк.',195,291,17);
  rule(195,321,96);
  button(59,355,272,56,paused?'Продолжить':win?(g.index===levels.length-1?'К уровням':'Следующий уровень'):'Ещё раз',()=>{
    if(paused)show('play');
    else if(win && g.index===levels.length-1)show('levels');
    else preview(g.index+(win?1:0));
  },true);
  button(59,431,272,54,paused||win?'Начать заново':'К уровням',()=>paused||win?preview(g.index):show('levels'));
  button(59,504,272,54,'Главное меню',()=>show('home'));
}
function draw(){
  buttons=[];
  if(screenId==='home')home();
  else if(['play','pause','result'].includes(screenId))board();
  else menu();
}
function pointer(e){
  const rect=canvas.getBoundingClientRect();
  return {x:(e.clientX-rect.left)*390/rect.width,y:(e.clientY-rect.top)*780/rect.height};
}
let pressed=null;
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  if(window.AudioContext && prefs.sound){
    audio=audio||new AudioContext();audio.resume();
  }
  const p=pointer(e);
  pressed=buttons.find(b=>inside(p,b));
  if(!pressed&&screenId==='play'&&p.y>98&&p.y<665){
    aim=true;canvas.onpointermove(e);
  }
};
function inside(p,b){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h}
canvas.onpointermove=e=>{
  if(!aim||!e.isPrimary)return;
  let p=pointer(e);
  game.angle=Math.atan2(p.y-gun.y,p.x-gun.x);
};
canvas.onpointercancel=()=>{aim=false;pressed=null};
canvas.onpointerup=e=>{
  if(!e.isPrimary)return;
  const p=pointer(e);
  if(pressed && inside(p,pressed)){
    pressed.fn();tone(610,.055);draw();
  }else if(aim && screenId==='play'){
    if(dist(p,gun)<45)game.swap();
    else game.shoot(Math.atan2(p.y-gun.y,p.x-gun.x));
  }
  pressed=null;aim=false;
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
      prefs.best[game.index]=Math.max(prefs.best[game.index],game.score);save();
      [523,659,784,1046].forEach((f,i)=>tone(f,.3,.11*i));
    }else tone(147,.42);
    show('result');
  }else draw();
}
draw();requestAnimationFrame(frame);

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
