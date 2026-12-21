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

class Game {
  constructor(index, effect=()=>{}){
    this.index=index;
    const [,count,colors,speed,points]=levels[index];
    this.speed=speed;
    this.path=pathFor(points);
    this.head=11*D;
    this.chain=[];
    while(this.chain.length<count){
      const color=Math.floor(Math.random()*colors);
      if(this.chain[this.chain.length-1]===color) continue;
      this.chain.push(color);
      if(this.chain.length<count && Math.random()<.59) this.chain.push(color);
    }
    this.current=this.chain[0];
    this.next=this.pick();
    this.effect=effect;
    this.score=0;
    this.freeze=0;
    this.uses=[2,2,1];
    this.bomb=false;
    this.angle=-Math.PI/2;
    this.shot=null;
    this.result='';
    this.motion=null;
    this.queued=null;
  }
  pick(){return randomOf(this.chain.slice(0,this.visible()))}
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
  boost(k){
    if(!this.uses[k] || this.result || (k===1 && this.bomb)) return;
    if(k===2 && (this.motion || this.shot || this.head<=5*D))return;
    this.uses[k]--;
    if(k===0) this.freeze+=6;
    if(k===1) this.bomb=true;
    if(k===2){
      const offset=Math.min(9*D,this.head-5*D);
      this.head-=offset;
      this.animate('reverse',this.chain.length,offset,.46);
    }
    this.effect('boost',gun);
  }
  swap(){
    if(!this.bomb) [this.current,this.next]=[this.next,this.current];
  }
  shoot(angle){
    if(this.shot || this.result) return;
    if(this.motion){this.queued=angle;return}
    this.angle=angle;
    this.shot={...gun,dx:Math.cos(angle),dy:Math.sin(angle),color:this.current,bomb:this.bomb};
    if(!this.bomb){this.current=this.next;this.next=this.pick()}
    this.bomb=false;
    this.effect('shot',gun);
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
  hit(i){
    const s=this.shot;
    this.shot=null;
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
    if(!this.chain.includes(this.current)) this.current=this.pick();
    if(!this.chain.includes(this.next)) this.next=this.pick();
    if(this.head>=this.path.length-1){this.result='loss';return}
    if(this.queued!==null){
      const angle=this.queued;
      this.queued=null;
      this.shoot(angle);
    }
  }
  tick(dt){
    if(this.result) return;
    if(this.motion){
      const m=this.motion;
      m.elapsed+=dt;
      if(m.elapsed>=m.duration){
        this.finishMotion();
        this.tick(m.elapsed-m.duration);
      }
      return;
    }
    if(this.freeze>0) this.freeze=Math.max(0,this.freeze-dt);
    else this.head+=dt*this.speed;
    if(this.head<Math.min(this.chain.length-1,6)*D) this.head+=dt*140;
    const s=this.shot;
    if(s){
      const steps=Math.ceil(dt*990/5);
      for(let k=0;k<steps && this.shot;k++){
        s.x+=s.dx*dt*990/steps;
        s.y+=s.dy*dt*990/steps;
        let closest=-1,min=D-1;
        for(let i=0;i<this.visible();i++){
          const d=dist(this.pos(i),s);
          if(d<min){closest=i;min=d}
        }
        if(closest>=0) this.hit(closest);
        else if(s.x<-14||s.x>404||s.y<80||s.y>680) this.shot=null;
      }
    }
    if(!this.motion && this.head>=this.path.length-1 && this.chain.length) this.result='loss';
  }
}
if(typeof module!=='undefined') module.exports={Game,levels,gun,D,dist};
