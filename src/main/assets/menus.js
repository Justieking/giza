// Layout uses the same 390 x 780 game coordinates as the touch handler.
const tierColor=['#88f8ab','#8cdcff','#ffca65','#ff969a'];
const boostNames=['Лёд','Бомба','Откат'];
const boostIcons=['ice','bomb','rewind'];
const boostColors=['#85e8ff','#ffac71','#72f1c9'];
const mapStops=[
  [[244,627],[150,596],[114,504],[199,463],[284,412],
    [229,346],[138,310],[92,233],[166,181],[251,132]],
  [[265,620],[174,581],[85,566],[106,470],[194,428],
    [248,360],[163,329],[91,259],[165,200],[220,131]],
  [[267,630],[184,606],[104,557],[161,490],[240,453],
    [284,376],[217,314],[125,274],[177,200],[253,128]]
];
function firstUnfinished(){
  const next=prefs.best.findIndex(n=>!n);
  return next===-1?0:next;
}
function completed(pageIndex){
  const from=pageIndex*perChapter;
  return prefs.best.slice(from,from+perChapter).filter(Boolean).length;
}
function bind(x,y,w,h,fn){
  buttons.push({x,y,w,h,fn});
  return pressed && pressed.x===x && pressed.y===y && pressed.w===w;
}
function panel(x,y,w,h,r=23){
  box(x,y+5,w,h,r,'#02091192');
  box(x,y,w,h,r,gradient(y,h,'#18475e','#0a293e','#071d33'),'#eeb966',1.7);
  box(x+4,y+4,w-8,h-8,r-3,null,'#61c2c738',1);
}
function button(x,y,w,h,title,fn,active=false,size=17,symbol=''){
  const down=bind(x,y,w,h,fn);
  const r=Math.min(h*.47,25);
  const top=y+(down?3:0);
  const shell=active?
    gradient(top,h,'#fff9bf','#ffda6c','#ffae29','#ffca49'):
    gradient(top,h,'#21718a','#11536d','#0b3c56','#114563');
  box(x,y+6,w,h,r,'#020d1da0');
  box(x,y+4,w,h,r,active?'#873912':'#04192a','#031126',2);
  box(x,top,w,h,r,shell,active?'#fff0a6':'#daa453',1.5);
  box(x+3.5,top+3.5,w-7,h-7,r-3.5,null,active?'#af531d9a':'#7bfbee35',1.25);
  const tone=active?'#532806':white;
  let center=x+w/2;
  if(symbol){
    c.font='bold '+size+'px sans-serif';
    const left=center-Math.min(w-68,c.measureText(title).width)/2-15;
    icon(symbol,left,top+h/2,active?tone:gold,.91);
    center+=14;
  }
  label(title,center,top+h/2+1,size,tone,'bold','sans-serif','center',w-(symbol?63:16));
}
function disc(x,y,symbol,fn,r=22){
  const down=bind(x-r-3,y-r-3,2*r+6,2*r+6,fn);
  const cy=y+(down?2:0);
  plated(x,cy,r,gradient(cy-r,2*r,'#22768b','#133553','#0a2238'));
  icon(symbol,x,cy,white,r/23);
}
function header(title){
  disc(40,48,'back',goBack);
  label(title,195,48,23,gold,'bold','sans-serif','center',243);
}
function darkScene(){
  scene('sunset');
  shade(0,780,'#02133099','#041b34dc','#041629e8');
}
function home(){
  scene('sunset');
  shade(438,342,'#03152800','#031a3399','#031a3350','#00122690');
  wordmark();
  disc(42,44,'help',()=>show('help'));
  disc(348,44,'gear',settings);
  const done=prefs.best.filter(Boolean).length;
  const next=firstUnfinished();
  bind(127,18,136,47,()=>openAtlas('home'));
  box(129,22,132,36,18,'#061c3cd9','#f5bc64',1.4);
  icon('trophy',150,40,gold,.84);
  label(done+' / '+levels.length,205,41,16);
  const chapterId=Math.floor(next/perChapter);
  c.save();c.shadowColor=ink;c.shadowBlur=10;c.shadowOffsetY=3;
  label('ГЛАВА '+(chapterId+1),195,505,13,gold);
  label(chapters[chapterId],195,532,25,white,'bold','serif');
  c.restore();
  button(45,565,300,67,done===levels.length?'Играть снова':'Уровень '+(next+1),()=>preview(next,'home'),true,23,'play');
  button(70,657,250,55,'Карта уровней',selectChapter,false,18,'map');
}
function openAtlas(parent){
  atlasParent=parent;
  region=Math.floor((parent==='home'?Math.floor(firstUnfinished()/perChapter):page)/10);
  show('atlas');
}
function selectChapter(){
  page=Math.floor(firstUnfinished()/perChapter);
  show('levels');
}
function turnPage(step){
  if(screenId==='atlas')region=(region+regions.length+step)%regions.length;
  if(screenId==='levels')page=(page+chapters.length+step)%chapters.length;
  draw();
}
function atlas(){
  darkScene();
  header('Все главы');
  disc(350,48,'home',()=>show('home'));
  label(regions[region],195,101,22,white,'bold','serif');
  const first=region*10;
  for(let j=0;j<10;j++){
    const p=first+j, y=129+j*52,n=completed(p);
    const highlight=p===Math.floor(firstUnfinished()/perChapter);
    const down=bind(20,y,350,48,()=>{page=p;show('levels')});
    box(20,y,350,47,13,highlight?'#19635d':down?'#20546b':'#0a2a43dd',highlight?'#ffd68c':'#6cb4ca4d',1.3);
    circle(44,y+23.5,15,n===perChapter?'#137c72':'#07182b','#ce9b50',1.3);
    label(p+1,44,y+24,14,gold);
    label(chapters[p],72,y+15,15.5,white,'bold','sans-serif','left',195);
    label('Уровни '+(p*10+1)+' – '+(p*10+10),72,y+34,12.5,muted,'normal','sans-serif','left');
    label(n+' / 10',299,y+24,14,n===perChapter?teal:muted);
    icon('next',349,y+24,gold,.6);
  }
  for(let i=0;i<regions.length;i++){
    const from=i*100+1;
    button(18+i*120,682,114,50,from+' – '+(from+99),()=>region=i,i===region,15);
  }
}
function chapter(){
  c.save();
  // Reverse the river together with all ten stops, so each route follows the water.
  const flip=page%2;
  if(flip){c.translate(390,0);c.scale(-1,1)}
  const set=Math.floor(page/10),sheet=background('regions');
  if(set===0||!sheet.naturalWidth)scene('river');
  else{
    const w=sheet.naturalWidth/2;
    c.drawImage(sheet,(set-1)*w+2,0,w-4,sheet.naturalHeight,0,0,390,780);
  }
  c.restore();
  box(0,0,390,780,0,'#10345112');
  shade(0,145,'#032246fb','#03162cc7','#01142d00');
  shade(605,175,'#051b3000','#04182dba','#02142aef');
  disc(38,49,'back',goBack);
  disc(352,49,'list',()=>openAtlas('levels'));
  c.save();c.shadowColor='#011127';c.shadowBlur=7;
  label('ГЛАВА '+(page+1)+'  /  '+chapters.length,195,28,13,gold);
  label(chapters[page],195,57,24,white,'bold','serif','center',250);
  c.restore();
  const nodes=mapStops[set].map(([x,y])=>[flip?390-x:x,y]);
  const path=pathFor(nodes);
  for(let j=0;j<path.length;j+=12){
    const p=path[j];
    circle(p.x,p.y+1,3.8,'#07335894');
    circle(p.x,p.y,3.2,'#fff1a0','#855025',.7);
  }
  const first=firstUnfinished();
  nodes.forEach(([x,y],j)=>{
    const i=page*perChapter+j,done=!!prefs.best[i],target=!done&&i===first;
    const r=target?31:26;
    const down=bind(x-r-3,y-r-3,2*r+6,2*r+6,()=>preview(i,'levels'));
    if(down)y+=3;
    if(target){
      circle(x,y,36,'#ffd24455','#fff5be',2);
      for(let d of [-1,1])spark(x+d*31,y-d*18,5,white);
    }
    const fills=done?['#37efbe','#08856f','#075259']:target?['#fff9c5','#ffcc39','#fe8728']:['#397895','#184062','#071c3d'];
    plated(x,y,r,gradient(y-r,r*2,...fills));
    label(i+1,x,y+1,i>=99?18:21,target?'#572907':white);
    if(done){
      circle(x+18,y+18,10,'#016a60',gold,1.2);
      icon('check',x+18,y+18,white,.6);
    }
    if(j===9){
      c.save();c.shadowColor=ink;c.shadowBlur=4;icon('crown',x,y-r-5,gold,.93);c.restore();
    }
  });
  disc(46,708,'back',()=>turnPage(-1));
  button(89,681,212,53,'Все главы',()=>openAtlas('levels'),false,17,'list');
  disc(344,708,'next',()=>turnPage(1));
  label('Пройдено в главе  '+completed(page)+' / '+perChapter,195,756,13,white);
}
function boosterRow(y,counts,onTap){
  for(let k=0;k<3;k++){
    const x=19+119*k,qty=counts[k];
    const active=k===1 && onTap && game.bomb;
    if(onTap)bind(x,y,114,78,()=>game.boost(k));
    const col=active?gold:qty?boostColors[k]:'#8497a4';
    box(x,y+3,114,77,18,'#001021c9');
    box(x,y,114,77,18,active?gradient(y,77,'#9b5019','#431728'):gradient(y,77,'#16435bec','#061c31f5'),active?gold:qty?'#789ead':'#355265',1.4);
    if(!qty && !active)c.globalAlpha=.55;
    icon(boostIcons[k],x+43,y+28,col,1.13);
    circle(x+80,y+28,13,ink,col,1.2);
    if(active)icon('check',x+80,y+28,gold,.75);
    else label(qty,x+80,y+29,15,col);
    label(boostNames[k],x+57,y+58,15,white);
    c.globalAlpha=1;
  }
}
function briefing(){
  const l=levels[selected];
  darkScene();
  header('Уровень '+(selected+1));
  disc(350,48,'map',()=>show('levels'));
  label(chapters[page],195,92,21,white,'bold','serif');
  box(108,115,174,32,16,'#031528c9',tierColor[l.tier],1);
  label(difficulties[l.tier],195,132,15,tierColor[l.tier]);
  // Path sampling in the preview matches the actual collision geometry.
  c.save();c.translate(195,273);c.scale(.46,.46);c.translate(-195,-382);
  for(const route of l.routes){
    const path=pathFor(route);
    road(path,true);
    for(let k=0;k<4;k++)ball(path[31*k].x,path[31*k].y,k,16);
  }
  scarab(195,408);ball(195,408,1,21);c.restore();
  label('Цепочек  '+l.routes.length+'     •     Шаров  '+l[1],195,410,17);
  label(l.routes.map((_,k)=>rhythms[lanePattern(selected,k)]).join('  ·  '),195,440,14,teal,'bold','sans-serif','center',347);
  rule(195,469,140);
  label('Бустеры на попытку',195,499,17,gold);
  boosterRow(525,l.boosts,false);
  label(prefs.best[selected]?'Рекорд  '+prefs.best[selected]:'Защити все ворота',195,635,16,white);
  button(44,671,302,62,'Начать',()=>start(selected),true,22,'play');
}
function settingsScreen(){
  darkScene();header('Настройки');
  panel(19,107,352,146);
  label('Частота кадров',195,140,18);
  for(const [i,rate] of [30,60,90,120].entries()){
    button(31+i*83,169,78,49,rate,()=>{prefs.fps=rate;save()},prefs.fps===rate);
  }
  label('Частота зависит от экрана устройства',195,279,14,muted,'normal');
  const rows=[['sound','Звук','sound'],['vibration','Вибрация','vibration'],['meter','Счётчик FPS','fps']];
  rows.forEach(([id,title,symbol],k)=>{
    const y=308+k*70,active=prefs[id];
    bind(22,y,346,66,()=>{
      prefs[id]=!prefs[id];save();
      if(id==='vibration')buzz();
    });
    box(22,y,346,62,18,'#0b2e46ef','#568097',1);
    icon(symbol,54,y+31,gold);
    label(title,83,y+32,17,white,'bold','sans-serif','left');
    box(284,y+14,65,34,17,active?'#13a78a':'#334960',active?teal:'#627b8a',1);
    circle(active?332:301,y+31,13,white);
    if(active)icon('check',332,y+31,'#006e61',.63);
  });
  if(window.Device)button(47,551,296,50,'Перенести из Giza 0.2',()=>Device.legacy(),false,16);
  label(progressStatus||'Рекорды сохраняются на устройстве',195,632,14,teal);
  button(45,669,300,60,'Готово',goBack,true,20);
}
function helpScreen(){
  darkScene();header('Как играть');
  panel(20,106,350,282);
  for(let j=0;j<3;j++)ball(153+j*42,150,0,21);
  const lines=['Собери в ряд три шара одного цвета','или больше. Убери все цепочки,','пока они не дошли до ворот.','Веди пальцем, чтобы прицелиться.','Отпусти, чтобы выстрелить.','Коснись скарабея, чтобы поменять','шар на следующий.'];
  lines.forEach((t,i)=>label(t,195,205+i*24+(i>=3?10:0),16,white,'normal','sans-serif','center',318));
  label('Бустеры',195,423,19,gold);
  ['Лёд останавливает цепочки на 6 с','Бомба убирает до семи шаров','Откат отодвигает цепочки назад'].forEach((t,i)=>{
    icon(boostIcons[i],45,469+48*i,boostColors[i]);
    label(t,75,470+48*i,15,white,'normal','sans-serif','left',294);
  });
  label('Запас общий для всех цепочек.',195,613,14,teal);
  label('Новая попытка восстанавливает запас.',195,633,14,teal);
  button(45,673,300,58,'Понятно',goBack,true,19);
}
function overlay(g){
  buttons=[];
  box(0,0,390,780,0,'#00091cbd');
  const paused=screenId==='pause',win=g.result==='win',lastLevel=g.index===levels.length-1;
  panel(25,157,340,477,27);
  plated(195,160,37,gradient(128,66,'#1d6d7c','#08263d'));
  if(!paused&&!win)gate(195,160,1.3);
  else icon(paused?'pause':'trophy',195,160,gold,1.44);
  label(paused?'Пауза':win?'Победа!':'Ворота открыты',195,231,29,gold,'bold','serif');
  label('Уровень '+(g.index+1)+'  ·  '+chapters[page],195,271,16,white,'bold','sans-serif','center',305);
  label(g.score,195,320,36,white);
  label(win&&newBest?'Новый рекорд!':'Очки',195,353,15,teal);
  rule(195,382,122);
  const primary=paused?'Продолжить':win?(lastLevel?'Карта уровней':'Следующий уровень'):'Ещё раз';
  button(52,408,286,58,primary,()=>{
    if(paused)show('play');
    else if(win && lastLevel)show('levels');
    else if(win)preview(g.index+1,'levels');
    else start(g.index);
  },true,18,paused?'play':win?'next':'rewind');
  button(52,485,286,54,paused||win?'Начать заново':'Карта уровней',()=>paused||win?start(g.index):show('levels'),false,17,paused||win?'rewind':'map');
  button(52,557,286,51,'Главное меню',()=>show('home'),false,16,'home');
}
