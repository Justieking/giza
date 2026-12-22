const test=require('node:test'),assert=require('node:assert/strict');
const {Round,levels,gun,D,dist,pace}=require('../src/main/assets/game');
test('campaign, tracks and gate clearance',()=>{
  assert.equal(levels.length,300);
  assert.equal(new Set(levels.map(l=>l.tier)).size,4);
  for(let i=0;i<levels.length;i++){
    let g=new Round(i);
    assert.equal(g.remaining,levels[i][1]);
    for(let l of g.lanes){
      assert.equal(!!l.pattern,i>=5);
      for(let k=0;k<l.path.length;k+=5){
        const p=l.path[k];
        assert.ok(p.x>14&&p.x<376&&p.y>104&&p.y<651&&dist(p,gun)>64);
        for(let j=0;j<k-54;j+=5)assert.ok(dist(p,l.path[j])>30);
        for(let a of g.lanes)if(a!==l)
          for(let j=0;j<a.path.length;j+=6)assert.ok(dist(p,a.path[j])>44);
      }
    }
    for(let t=0;t<1800 && !g.result;t++)g.tick(.1);
    assert.equal(g.result,'loss');
  }
});
test('shot, insertion and cascade',()=>{
  let g=new Round(0),l=g.lanes[0];
  l.chain=[1,1,0,0,1];g.current=0;
  const p=l.pos(2);
  g.shoot(Math.atan2(p.y-gun.y,p.x-gun.x));
  let insert=false,close=false;
  for(let i=0;i<120;i++){
    g.tick(1/120);
    if(l.motion?.type==='insert')insert=true;
    if(l.motion?.type==='close')close=true;
  }
  assert.ok(insert&&close);
  assert.equal(g.result,'win');assert.equal(g.score,90);
});
test('freeze and rollback affect all lanes, finite refill on new attempt only',()=>{
  const g=new Round(14),h=g.lanes.map(l=>l.head);
  g.boost(0);g.tick(1);assert.deepEqual(g.lanes.map(l=>l.head),h);
  g.boost(2);g.lanes.forEach((l,k)=>assert.ok(l.head<h[k]));
  g.tick(.5);
  g.boost(1);g.boost(1);assert.equal(g.uses[1],0);
  assert.deepEqual(new Round(14).uses,[1,1,1]);
  const a=g.current,b=g.next;g.swap();assert.equal(g.current,a);
  g.shoot(.3);g.swap();assert.equal(g.current,b);
});
test('all chains required, a single gate loses',()=>{
  const g=new Round(14);
  g.lanes[0].chain=[];g.lanes[0].result='win';g.tick(.1);
  assert.equal(g.result,'');
  g.lanes[2].head=g.lanes[2].path.length-1;g.tick(.1);
  assert.equal(g.result,'loss');
});
test('smooth motion on 120Hz, varying pace after level five',()=>{
  const g=new Round(0),l=g.lanes[0];
  for(let i=0;i<360;i++){
    let p=l.pos(0);g.tick(1/120);
    assert.ok(Math.abs(dist(p,l.pos(0))-l.speed/120)<.001);
  }
  for(let i=1;i<=7;i++)assert.ok(Math.max(...Array.from({length:100},(_,k)=>pace(i,k/10)))>1.45);
});
test('original 100 levels still playable without boosters',()=>{
  const original=Math.random;
  let seed=123;
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  let failed=[];
  try{
    for(let i=0;i<100;i++){
      const g=new Round(i);
      for(let t=0;t<6000&&!g.result;t++){
        if(!g.shot&&!g.busy&&t%12===0){
          let target,best=-1,swap=false;
          for(let l of g.lanes)for(let k=0;k<l.visible();k++){
            let col=l.chain[k];
            if(col!==g.current && col!==g.next)continue;
            let score=l.head/l.path.length*3+Number(l.chain[k-1]===col||l.chain[k+1]===col);
            if(score>best){target=l.pos(k);best=score;swap=col!==g.current}
          }
          if(target){
            if(swap)g.swap();
            g.shoot(Math.atan2(target.y-gun.y,target.x-gun.x));
          }else g.shoot(0);
        }
        g.tick(1/30);
      }
      if(g.result!=='win')failed.push(i+1);
    }
    assert.deepEqual(failed,[]);
  }finally{Math.random=original}
});
test('native progress survives an empty web cache and migration never lowers scores',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const code=fs.readFileSync('src/main/assets/ui.js','utf8').split('function preview')[0];
  let stored='{}';
  const Device={fps(){},loadProgress:()=>stored,saveProgress:s=>{stored=s;return true}};
  function launch(extra){
    vm.runInNewContext(code+extra,{Device,window:{Device},levels,draw(){},localStorage:{getItem:()=>null,setItem(){}}});
  }
  launch('restoreLegacy([200,500,0,800,100]);prefs.best[99]=1870;prefs.fps=60;save()');
  launch('restoreLegacy([100,0,200,0,0])');
  const result=JSON.parse(stored);
  assert.deepEqual(result.best.slice(0,5),[200,500,200,800,100]);
  assert.equal(result.best[99],1870);assert.equal(result.fps,60);
});
// Use the same line-of-sight check as the aiming reticle. Hidden balls
// behind the first chain are not available to a human player either.
function takeAim(g){
  let best=-Infinity,plan;
  for(const lane of g.lanes)for(let k=0;k<lane.visible();k++){
    const p=lane.pos(k),angle=Math.atan2(p.y-gun.y,p.x-gun.x);
    const hit=g.target(angle);
    if(!hit || hit.lane!==lane || hit.index!==k)continue;
    const col=lane.chain[k],pair=lane.chain[k+1]===col||lane.chain[k-1]===col;
    const pressure=lane.head/lane.path.length,match=col===g.current||col===g.next;
    const score=match?8+pressure*3+Number(pair)+Number(col===g.current)*.05:1-pressure;
    if(score>best){
      plan={angle,swap:col!==g.current && col===g.next};
      best=score;
    }
  }
  if(plan?.swap)g.swap();
  g.shoot(plan?.angle||0);
}

test('200 new levels can be cleared with unobstructed shots and no boosters',()=>{
  const original=Math.random;
  let seed=123;
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  const failed=[];
  try{
    for(let i=100;i<levels.length;i++){
      const g=new Round(i);
      for(let t=0;t<6000&&!g.result;t++){
        if(!g.shot&&!g.busy&&t%12===0)takeAim(g);
        g.tick(1/30);
      }
      if(g.result!=='win')failed.push(i+1);
    }
    assert.deepEqual(failed,[]);
  }finally{Math.random=original}
});

test('targeting picks the first ball on the ray and ignores balls behind the gun',()=>{
  const g=new Round(14);
  g.lanes.forEach((l,k)=>{l.visible=()=>1;l.pos=()=>({x:[345,250,80][k],y:gun.y})});
  assert.equal(g.target(0).lane,g.lanes[1]);
  assert.equal(g.target(Math.PI).lane,g.lanes[2]);
  assert.equal(g.target(Math.PI/2),null);
});

test('all new routes are distinct and the chapter and pattern indices are valid',()=>{
  const {chapters,perChapter,regions,lanePattern}=require('../src/main/assets/game');
  assert.equal(chapters.length*perChapter,levels.length);
  assert.equal(regions.length,3);
  const routes=new Set(levels.slice(100).map(l=>JSON.stringify(l.routes)));
  assert.equal(routes.size,200);
  for(const [index,level] of levels.entries()){
    const round=new Round(index);
    assert.ok(level.routes.length>=1&&level.routes.length<=3);
    for(const [k] of level.routes.entries())assert.equal(lanePattern(index,k),round.lanes[k].pattern);
  }
});

test('v0.3 saved games expand to 300 and survive the next restart',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const code=fs.readFileSync('src/main/assets/ui.js','utf8').split('function preview')[0];
  const old=Array.from({length:100},(_,i)=>i%3?i*20:0);
  let native=JSON.stringify({best:old,sound:false,vibration:false,fps:90});
  const Device={fps(){},loadProgress:()=>native,saveProgress:s=>{native=s;return true}};
  const load=body=>vm.runInNewContext(code+body,{Device,window:{Device},levels,localStorage:{getItem:()=>null,setItem(){}}});
  load('prefs.best[299]=400;prefs.meter=false;save()');
  load('');
  const saved=JSON.parse(native);
  assert.equal(saved.best.length,300);
  assert.deepEqual(saved.best.slice(0,100),old);
  assert.ok(saved.best.slice(100,299).every(n=>n===0));
  assert.equal(saved.best[299],400);
  assert.equal(saved.meter,false);assert.equal(saved.fps,90);
  assert.equal(saved.vibration,false);assert.equal(saved.sound,false);
});
