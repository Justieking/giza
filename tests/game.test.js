const test=require('node:test'), assert=require('node:assert/strict');
const {Game,levels,gun,D,dist}=require('../src/main/assets/game');
for(let i=0;i<levels.length;i++) test('track '+(i+1),()=>{
  const g=new Game(i);
  for(let k=0;k<g.path.length;k+=4){
    const p=g.path[k];
    assert.ok(p.x>14&&p.x<376&&p.y>104&&p.y<651&&dist(p,gun)>60);
    for(let j=0;j<k-54;j+=4) assert.ok(dist(p,g.path[j])>30);
  }
  for(let t=0;t<9000;t++) g.tick(1/60);
  assert.equal(g.result,'loss');
});
test('shot and cascade',()=>{
  let g=new Game(0);
  g.chain=[1,1,0,0,1];g.current=0;
  const p=g.pos(2);
  g.shoot(Math.atan2(p.y-gun.y,p.x-gun.x));
  for(let i=0;i<30;i++) g.tick(1/30);
  assert.equal(g.result,'win');assert.equal(g.score,90);
});
test('boosts, swap, limited charges',()=>{
  const g=new Game(1), h=g.head;
  g.next=9;g.swap();assert.equal(g.current,9);g.swap();
  g.boost(0);g.tick(1);assert.equal(g.head,h);
  g.boost(2);assert.ok(g.head<h);g.boost(2);assert.equal(g.uses[2],0);
  g.tick(.5);g.boost(1);g.boost(1);g.shoot(0);g.hit(3);
  assert.equal(g.chain.length,33);assert.equal(g.uses[1],1);
});
test('each level can be cleared using aimed shots without boosters',()=>{
  const original=Math.random;
  let seed=123;
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  try{
    for(let i=0;i<levels.length;i++){
      const g=new Game(i);
      for(let t=0;t<6000 && !g.result;t++){
        if(!g.shot && t%15===0){
          let target=0,best=-1;
          for(let k=0;k<g.visible();k++){
            if(g.chain[k]!==g.current)continue;
            let score=+(g.chain[k-1]===g.current)+ +(g.chain[k+1]===g.current);
            if(score>best){target=k;best=score}
          }
          const p=g.pos(target);
          g.shoot(Math.atan2(p.y-gun.y,p.x-gun.x));
        }
        g.tick(1/30);
      }
      assert.equal(g.result,'win','level '+(i+1));
    }
  }finally{Math.random=original}
});
test('continuous movement on every single frame at 120 FPS',()=>{
  const g=new Game(0);
  let p=g.pos(0);
  for(let i=0;i<360;i++){
    g.tick(1/120);
    const q=g.pos(0);
    assert.ok(Math.abs(dist(p,q)-g.speed/120)<.001);
    p=q;
  }
});
test('insertion starts at contact and closes the gap before the next shot',()=>{
  const g=new Game(0);
  g.chain=[2,1,0,0,2,1,0];
  const p=g.pos(2),lead=g.pos(0);
  g.shot={x:p.x+22,y:p.y,color:0};
  g.hit(2);
  const k=g.motion.index;
  assert.equal(dist(lead,g.pos(0)),0);
  assert.ok(Math.abs(dist(g.pos(k),p)-22)<.01);
  g.tick(.066);
  assert.ok(Math.abs(dist(lead,g.pos(0))-D/2)<.1);
  assert.equal(g.score,0);
  g.tick(.07);
  assert.equal(g.motion.type,'close');
  assert.equal(g.score,30);
  g.shoot(.3);
  assert.equal(g.shot,null);
  g.tick(.2);
  assert.ok(g.shot);
  assert.equal(g.motion,null);
});
test('rollback starts in place and moves gradually',()=>{
  const g=new Game(0), p=g.pos(0);
  g.boost(2);
  assert.equal(dist(p,g.pos(0)),0);
  g.tick(.23);
  assert.ok(Math.abs(dist(p,g.pos(0))-3*D)<1);
  g.tick(.23);
  assert.equal(g.motion,null);
});
