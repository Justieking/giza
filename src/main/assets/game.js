const levels = [
  ['Врата солнца', 30, 3, 16, [[35,530],[34,238],[65,172],[195,146],[325,172],[356,238],[355,530],[305,598],[170,619],[101,576],[97,465]]],
  ['Излучина Нила', 40, 4, 18, [[34,180],[185,147],[327,182],[346,265],[240,303],[92,291],[36,354],[56,550],[156,612],[297,598],[350,503],[302,408]]],
  ['Два горизонта', 50, 4, 21, [[36,584],[36,237],[97,154],[264,147],[351,210],[320,280],[207,292],[106,246],[105,360],[97,513],[185,610],[310,590],[351,431],[284,374],[261,487]]],
  ['Храм луны', 58, 5, 22, [[301,605],[105,610],[35,520],[52,224],[131,151],[274,154],[353,245],[339,479],[244,555],[129,502],[105,383],[178,274],[266,286],[285,367]]],
  ['Сердце Гизы', 70, 5, 26, [[35,230],[103,152],[280,152],[352,220],[350,536],[288,611],[101,611],[40,538],[42,351],[142,235],[256,235],[297,319],[281,471],[198,529],[117,481],[116,380]]]
];
const D = 26, gun = {x:195,y:408};
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const randomOf = arr => arr[Math.floor(Math.random()*arr.length)];

// Sample a Catmull-Rom spline at one logical pixel intervals for constant travel speed.
function pathFor(points) {
  const path=[{x:points[0][0],y:points[0][1]}];
  let prev=path[0], total=0;
  for(let i=0;i<points.length-1;i++){
    let [a,b,c,d]=[-1,0,1,2].map(k=>points[Math.max(0,Math.min(points.length-1,i+k))]);
    for(let j=1;j<=200;j++){
      let t=j/200;
      let [x,y]=[0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))));
      let len=dist(prev,{x,y});
      while(path.length<=total+len){
        let f=(path.length-total)/len;
        path.push({x:prev.x+(x-prev.x)*f,y:prev.y+(y-prev.y)*f});
      }
      total+=len;
      prev={x,y};
    }
  }
  return path;
}

const chapters=['Пески Гизы','Речной порт','Оазис','Долина царей','Белые скалы','Город солнца','Аллея сфинксов','Лунный храм','Небесный Нил','Трон фараона'];
const difficulties=['Лёгкий','Средний','Тяжёлый','Очень тяжёлый'];
const rhythms=['Ровный ход','Волна','Рывок','Двойной рывок','Разгон'];
const limits=[[2,2,1],[2,1,1],[1,1,1],[1,1,0]];
const themes=['Причал','Колонны','Святилище','Порог','Водопад','Обелиск','Сокровищница','Лабиринт','Цитадель','Испытание'];
// Divide the perimeter into independent arcs with a physical gap at each gate.
function arcs(i,n){
  // Alternate the open perimeter with long winding routes and paired switchbacks.
  if(n===1 && i%2===0){
    return [levels[Math.floor(i/2)%5][4].map(([x,y])=>[
      i%4?390-x:x, i%8<4?408-(y-408)*.87:y
    ])];
  }
  if(n===2 && i%3===0){
    const offset=i%20;
    const top=[[37,363],[37,212],[90,152],[300,152],[351,210],[328,277],[242,288+offset],[146,254],[96,295],[97,368]];
    return [top,top.map(([x,y])=>[390-x,770-y]).reverse()];
  }
  if(n===3 && i%2===0){
    const y=207+i%25;
    const left=[[38,312],[34,516],[82,600],[155,589],[154,514],[94,474],[101,345]];
    return [[[32,236],[86,158],[194,148],[307,161],[352,237],[267,261],[172,y],[102,245]],left,left.map(([x,y])=>[390-x,y]).reverse()];
  }
  const phase=i*.37;
  return Array.from({length:n},(_,k)=>{
    const points=[],steps=72/n;
    for(let j=0;j<=steps;j++){
      const t=phase+k*2*Math.PI/n+(2*Math.PI/n-.44)*j/steps;
      const x=Math.cos(t),y=Math.sin(t);
      const r=1-.13*(1+Math.cos((3+i%3)*t+phase))/2;
      const square=v=>Math.sign(v)*Math.abs(v)**(.57+.1*(i%4));
      points.push([195+159*r*square(x),382+230*r*square(y)]);
    }
    return (i+k)%2?points.reverse():points;
  });
}
for(let i=0;i<100;i++){
  const rank=Math.floor(i/10), slot=i%10;
  const n=i<5?1:i<10?[1,2,1,2,2][slot-5]:[1,2,1,2,3,1,2,2,3,3][slot];
  const tier=i<5?0:Math.min(3,1+Number(rank>=4 || n===3)+Number(rank>=8 || (rank>=5 && slot===9)));
  if(i<5)levels[i][3]=[25,28,30,32,34][i];
  else {
    const total=n===1?46+rank*3+slot:n===2?36+rank*2+slot:30+rank*2+slot;
    const speed=[0,34,20,12][n]+rank*[0,1.5,.8,.45][n]+slot*.22;
    const colors=rank>=5?5:4;
    levels.push([themes[slot]+' · '+(i+1),total,colors,speed]);
  }
  const level=levels[i], routes=i<5?[level[4]]:arcs(i,n);
  Object.assign(level,{routes,tier,boosts:limits[tier],pattern:i<5?0:1+(i-5)%4});
}
function pace(pattern,time){
  const t=time%10;
  const pulse=center=>Math.max(0,1-Math.abs(t-center)/1.3);
  switch(pattern){
    case 1:return 1.1-.45*Math.cos(t*Math.PI/5);
    case 2:return .88+1.38*pulse(6);
    case 3:return .84+.98*(pulse(4)+pulse(7));
    case 4:return .72+.12*Math.min(t,(10-t)*4);
    default:return 1;
  }
}

class Lane {
  constructor(index,effect,k){
    const level=levels[index],n=level.routes.length;
    const count=Math.floor((level[1]+n-1-k)/n), colors=level[2];
    this.pattern=level.pattern?1+(level.pattern-1+k)%4:0;
    this.speed=level[3];
    this.time=0;
    this.factor=1;
    this.path=pathFor(level.routes[k]);
    if(n>1)this.speed*=Math.min(1,this.path.length/(n===3?455:685));
    this.head=Math.min(11*D,this.path.length*.23);
    this.chain=[];
    while(this.chain.length<count){
      const color=Math.floor(Math.random()*colors);
      if(this.chain[this.chain.length-1]===color) continue;
      this.chain.push(color);
      if(this.chain.length<count && Math.random()<.59) this.chain.push(color);
    }
    this.effect=effect;
    this.score=0;
    this.result='';
    this.motion=null;
  }
  visible(){
    const m=this.motion;
    if(m && m.type==='reverse'){
      const t=m.elapsed/m.duration;
      return Math.min(this.chain.length,1+Math.floor((this.head+m.offset*(1-t*t*(3-2*t)))/D));
    }
    const last=m && m.type==='insert'?this.head-D:this.head;
    const tail=Math.floor(last/D)+1;
    return Math.min(this.chain.length,tail+(m && m.type==='insert'?1:0));
  }
  point(s){
    // Preserve subpixel motion between the one-unit spline samples.
    s=Math.max(0,Math.min(this.path.length-1,s));
    const k=Math.floor(s),a=this.path[k],b=this.path[k+1]||a;
    return {x:a.x+(b.x-a.x)*(s-k),y:a.y+(b.y-a.y)*(s-k)};
  }
  pos(i){
    let s=this.head-i*D;
    const m=this.motion;
    if(!m)return this.point(s);
    const t=m.elapsed/m.duration, ease=t*t*(3-2*t);
    if(m.type==='insert' && i===m.index){
      const dest=this.point(s),u=1-(1-t)**2;
      return {x:m.from.x+(dest.x-m.from.x)*u,y:m.from.y+(dest.y-m.from.y)*u};
    }
    if(i<m.index)s+=m.offset*(1-ease);
    return this.point(s);
  }
  animate(type,index,offset,duration,extra={}){
    this.motion={type,index,offset,duration,elapsed:0,...extra};
  }
  remove(start,end,mult){
    const n=end-start;
    for(let i=start;i<end;i++) this.effect('pop',this.pos(i),this.chain[i]);
    this.chain.splice(start,n);
    const before=this.head;
    this.head=Math.max(0,this.head-D*n);
    this.score+=n*10*mult;
    this.effect('match',this.pos(start),mult);
    this.animate('close',start,before-this.head,.19,{mult:mult+1});
  }
  resolve(i,mult=1){
    if(i<0 || i>=this.chain.length)return;
    let l=i,r=i+1;
    while(l>0 && this.chain[l-1]===this.chain[i]) l--;
    while(r<this.chain.length && this.chain[r]===this.chain[i]) r++;
    if(r-l>=3)this.remove(l,r,mult);
  }
  hit(i,s){
    if(s.bomb){
      this.remove(Math.max(0,i-3),Math.min(this.chain.length,i+4),1);
    }else{
      const p=this.pos(i),a=this.point(this.head-i*D-2),b=this.point(this.head-i*D+2);
      if((s.x-p.x)*(b.x-a.x)+(s.y-p.y)*(b.y-a.y)<0) i++;
      this.chain.splice(i,0,s.color);
      this.head+=D;
      this.animate('insert',i,-D,.132,{from:s,mult:1});
    }
  }
  finishMotion(){
    const m=this.motion;
    this.motion=null;
    if(m.type!=='reverse')this.resolve(m.index,m.mult);
    if(this.motion)return;
    if(!this.chain.length){this.result='win';return}
    if(this.head>=this.path.length-1)this.result='loss';
  }
  tick(dt,frozen){
    if(this.result)return;
    if(this.motion){
      const m=this.motion;
      m.elapsed+=dt;
      if(m.elapsed>=m.duration){
        this.finishMotion();
        const left=m.elapsed-m.duration;
        this.tick(left,Math.max(0,frozen-dt+left));
      }
      return;
    }
    const elapsed=dt-frozen;
    this.time+=elapsed;
    this.factor=pace(this.pattern,this.time);
    this.head+=elapsed*this.speed*this.factor;
    const feed=Math.min(this.chain.length-1,4)*D;
    if(this.head<feed)this.head=Math.min(feed,this.head+elapsed*92);
    if(this.head>=this.path.length-1)this.result='loss';
  }
}

class Round {
  constructor(index,effect=()=>{}){
    this.index=index;
    this.effect=effect;
    const level=levels[index];
    this.lanes=level.routes.map((_,k)=>new Lane(index,effect,k));
    this.current=this.lanes[0].chain[0];
    this.next=this.pick();
    this.uses=level.boosts.slice();
    this.result='';
    this.freeze=0;
    this.angle=-Math.PI/2;
    this.bomb=false;
    this.queued=this.shot=null;
  }
  get score(){return this.lanes.reduce((sum,l)=>sum+l.score,0)}
  get remaining(){return this.lanes.reduce((sum,l)=>sum+l.chain.length,0)}
  get busy(){return this.lanes.some(l=>l.motion)}
  pick(){
    const live=this.lanes.filter(l=>l.chain.length);
    if(!live.length)return 0;
    const lane=randomOf(live);
    return lane.chain[Math.floor(Math.random()*lane.visible())];
  }
  boost(k){
    if(!this.uses[k] || this.result || (k===1 && this.bomb))return;
    if(k===2){
      if(this.shot || this.busy)return;
      const movable=this.lanes.filter(l=>l.chain.length && l.head>2*D);
      if(!movable.length)return;
      for(const l of movable){
        const offset=Math.min(9*D,l.head-2*D);
        l.head-=offset;
        l.animate('reverse',l.chain.length,offset,.46);
      }
    }
    if(k===0)this.freeze+=6;
    if(k===1)this.bomb=true;
    this.uses[k]--;
    this.effect('boost',gun);
  }
  swap(){
    if(!this.bomb)[this.current,this.next]=[this.next,this.current];
  }
  shoot(angle){
    if(this.shot || this.result)return;
    if(this.busy){this.queued=angle;return}
    this.angle=angle;
    this.shot={...gun,dx:Math.cos(angle),dy:Math.sin(angle),color:this.current,bomb:this.bomb};
    if(!this.bomb){this.current=this.next;this.next=this.pick()}
    this.bomb=false;
    this.effect('shot',gun);
  }
  tick(dt){
    if(this.result)return;
    const frozen=Math.min(dt,this.freeze);
    this.freeze-=frozen;
    for(const l of this.lanes)l.tick(dt,frozen);
    if(this.lanes.some(l=>l.result==='loss'))this.result='loss';
    else if(this.lanes.every(l=>l.result==='win'))this.result='win';
    if(this.result)return;
    if(!this.busy){
      for(const key of ['current','next']){
        if(!this.lanes.some(l=>l.chain.includes(this[key])))this[key]=this.pick();
      }
      if(this.queued!==null){
        const angle=this.queued;
        this.queued=null;
        this.shoot(angle);
      }
    }
    const s=this.shot;
    if(!s)return;
    const steps=Math.ceil(dt*990/5);
    for(let k=0;k<steps;k++){
      s.x+=s.dx*dt*990/steps;
      s.y+=s.dy*dt*990/steps;
      let target,idx,min=D-1;
      for(const l of this.lanes){
        for(let i=0;i<l.visible();i++){
          const d=dist(l.pos(i),s);
          if(d<min){target=l;idx=i;min=d}
        }
      }
      if(target){
        target.hit(idx,s);
        this.shot=null;
        return;
      }
      if(s.x<-14||s.x>404||s.y<80||s.y>680){this.shot=null;return}
    }
  }
}
if(typeof module!=='undefined')module.exports={Round,levels,gun,D,dist,pace};
