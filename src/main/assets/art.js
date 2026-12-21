const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
ctx.scale(2,2);
let c=ctx;
const gold='#ffd789', teal='#56efd1', white='#fff6dc', ink='#082236';
function gradient(y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function paint(fill,stroke,w=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function circle(x,y,r,f,s,w){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(f,s,w);
}
function box(x,y,w,h,r,f,s,l){
  r=Math.min(w/2,h/2,r);
  c.beginPath();c.moveTo(x+r,y);
  for(const [a,b,u,v] of [[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y],[x,y,x+w,y]]) c.arcTo(a,b,u,v,r);
  c.closePath();paint(f,s,l);
}
function poly(coords,f,s,w){
  c.beginPath();
  for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  if(f)c.closePath();
  paint(f,s,w);
}
function label(str,x,y,size,color=white,font='bold',family='sans-serif'){
  c.font=font+' '+size+'px '+family;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y);
}
function diamond(x,y,r,f){poly([x,y-r,x+r,y,x,y+r,x-r,y],f)}
function rule(x,y,w){
  poly([x-w,y,x+w,y],null,'#b48848');
  for(let i=-1;i<=1;i++)diamond(x+i*11,y,i?2:5,gold);
}
function layer(w,h,draw){
  const buffer=document.createElement('canvas');
  buffer.width=w*2;buffer.height=h*2;
  const old=c;c=buffer.getContext('2d');c.scale(2,2);
  draw();c=old;
  return buffer;
}
function blit(img,x=0,y=0,w=390,h=780){c.drawImage(img,x,y,w,h)}
const colors=[
  ['#ffb3a0','#ff4756','#980b36'],['#99fff1','#00d5a8','#006061'],
  ['#fffb96','#ffb620','#b34b08'],['#b4eaff','#348bff','#162e9b'],
  ['#ffb5ff','#bf53fa','#641389'],['#998aa1','#312c46','#080c18']
];
const gems=colors.map(([light,mid,low],i)=>layer(64,64,()=>{
  const g=c.createRadialGradient(23,18,2,32,32,29);
  [light,mid,low,mid].forEach((v,k)=>g.addColorStop([0,.51,.88,1][k],v));
  circle(32,34,30,'#0008');circle(32,31,28,g,'#060d21',2);
  circle(32,31,26,null,light+'88',1.5);
  const mark='#fffd';
  if(i===0)diamond(32,33,10,mark);
  if(i===1)circle(32,33,7,null,mark,4);
  if(i===2)poly([32,23,42,41,22,41],mark);
  if(i===3)for(let k of [-1,1])poly([25,33-7*k,39,33+7*k],null,mark,5);
  if(i===4)poly([23,33,29,39,42,26],null,mark,5);
  if(i===5){
    circle(32,35,14,ink,gold,2);
    poly([32,21,37,15,44,17],null,gold,3);diamond(46,16,6,gold);
  }
  c.save();c.translate(20,15);c.rotate(-.55);
  c.beginPath();c.ellipse(0,0,8,4,0,0,7);paint('#fffe');c.restore();
  circle(35,10,2,'white');
}));
function ball(x,y,i,r=14){blit(gems[i],x-r*1.1,y-r*1.1,r*2.2,r*2.2)}
const landscape=layer(390,780,()=>{
  box(0,0,390,780,0,gradient(0,550,'#061427','#13506b','#e68161','#ffd27c'));
  for(let i=1;i<135;i++){
    const x=(i*113.63)%390,y=(i*i*47.9)%318;
    diamond(x,y,i%9?1:2.6,'#ffe9b58a');
  }
  const glow=c.createRadialGradient(195,310,55,195,310,188);
  glow.addColorStop(0,'#ffad46ee');glow.addColorStop(1,'#ff904000');
  circle(195,310,188,glow);
  for(let i=0;i<40;i++){
    c.save();c.translate(195,312);c.rotate(i*Math.PI/20);
    poly([-2,80,0,138,2,80],'#ffdb8460');c.restore();
  }
  circle(195,312,86,null,'#ffdf9990');
  circle(195,312,75,gradient(237,150,'#fff9b5','#ffc55a','#ff8041'));
  for(let [x,y,w] of [[62,306,134],[324,284,152],[189,248,191]]){
    poly([x-w,420,x,y,x+w,420],gradient(y,420-y,'#ffe090','#be573d'));
    poly([x,y,x+w,420,x-9,420],gradient(y,420-y,'#9a4535','#412336'));
    poly([x,y,x-23,y+23* (420-y)/w,x+23,y+23*(420-y)/w],gold);
    for(let j=1;j<14;j++){
      let h=y+(420-y)*j/14;
      poly([x-w*j/14,h,x+w*j/14,h],null,'#60213040');
    }
  }
  for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(0,375+i*20);
    c.bezierCurveTo(170,310+i*40,200,480-i*17,390,365+i*26);
    c.lineTo(390,780);c.lineTo(0,780);
    paint(['#ab5042','#613147','#27243a','#081c2c'][i]);
  }
  for(let side of [-1,1]){
    c.save();c.translate(side===1?0:390,0);c.scale(side,1);
    for(let [x,y,s] of [[32,294,1],[69,367,.68]]){
      c.save();c.translate(x,y);c.scale(s,s);
      poly([0,0,4,0,-3,70,-20,168,-38,168,-12,64],'#071c2c');
      for(let k=-3;k<=3;k++){
        c.save();c.rotate(k*.56);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(27,-62,68,-20);
        c.quadraticCurveTo(40,-36,0,0);paint('#071c2c');
        for(let j=1;j<=9;j++)poly([j*6,-Math.sin(j*.24)*31,j*6+6,-Math.sin(j*.24)*31,j*7,-Math.sin(j*.24)*22+5],'#071c2c');
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  box(0,430,390,350,0,gradient(430,350,'#081c2c00','#051524'));
});
function track(g){
  return layer(390,780,()=>{
    blit(landscape);
    box(0,0,390,780,0,'#00172bee');
    for(let x=0;x<420;x+=36) for(let y=0;y<800;y+=36){
      poly([x-18,y,x,y-18,x+18,y,x,y+18,x-18,y],null,'#79bab413');
      diamond(x,y,2,'#f6db981a');
    }
    c.lineCap='round';c.lineJoin='round';
    c.beginPath();
    for(let i=0;i<g.path.length;i+=3)c.lineTo(g.path[i].x,g.path[i].y);
    for(const [w,col] of [[40,'#010c19'],[37,'#ad804a'],[34,'#114054'],[29,'#03111e']]) paint(null,col,w);
    for(let i=0;i<g.path.length;i+=24){
      const p=g.path[i],q=g.point(i+3);
      c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
      poly([-3,-5,2,0,-3,5],null,'#255261',2);c.restore();
    }
    const end=g.path[g.path.length-1];
    circle(end.x,end.y,23,'#512532',gold,2);
    circle(end.x,end.y,17,'#170c20','#fc6449',2);
    label('×',end.x,end.y,28,'#ff7959');
  });
}
function scarab(x,y){
  c.save();c.translate(x,y);
  for(const side of [1,-1]){
    c.save();c.scale(side,1);
    for(let i=4;i>=0;i--){
      poly([12,-7,67-i*5,-24+i*13,59-i*5,-10+i*12,20,18],
        i%2?'#168391':'#17b6ad',gold,1.5);
    }
    c.restore();
  }
  circle(0,0,37,'#061522','#bc8040',3);
  circle(0,0,33,'#124756',gold,2);
  circle(0,0,26,'#071528','#b68945',2);
  c.restore();
}

function icon(type,x,y,color){
  c.save();c.translate(x,y);c.lineCap='round';
  if(type==='settings'){
    for(let i=0;i<8;i++){
      box(-2,-12,4,6,1,color);c.rotate(Math.PI/4);
    }
    circle(0,0,9,color);circle(0,0,4,ink);
  }else if(type==='pause'){
    for(let x of [-7,2])box(x,-9,5,18,1,color);
  }else if(type==='ice'){
    for(let i=0;i<6;i++){
      poly([0,0,0,-13],null,color,2);
      poly([-4,-10,0,-6,4,-10],null,color,2);
      c.rotate(Math.PI/3);
    }
  }else{
    c.beginPath();c.arc(0,0,10,-2.75,2.3);paint(null,color,3);
    poly([-14,-12,-11,0,-2,-7],color);
  }
  c.restore();
}
