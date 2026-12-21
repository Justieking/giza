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
  g.boost(1);g.boost(1);g.shoot(0);g.hit(3);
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
