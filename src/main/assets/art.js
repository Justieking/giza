const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
ctx.scale(2,2);
let c=ctx;
const gold='#ffda89', teal='#77f8de', white='#fff9eb', ink='#061a30', muted='#b6cede';
const background = name => document.getElementById(name);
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
function label(str,x,y,size,color=white,font='bold',family='sans-serif',align='center',width=380){
  c.font=font+' '+size+'px '+family;
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(str),x,y,width);
}
function diamond(x,y,r,f){poly([x,y-r,x+r,y,x,y+r,x-r,y],f)}
function rule(x,y,w){
  poly([x-w,y,x+w,y],null,'#b48848');
  for(let i=-1;i<=1;i++)diamond(x+i*11,y,i?2:5,gold);
}
function layer(w,h,draw){
  const buffer=document.createElement('canvas');
  buffer.width=w*2;buffer.height=h*2;
  const old=c;
  try{
    c=buffer.getContext('2d');
    c.scale(2,2);
    draw();
  }finally{ c=old }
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
  circle(32,34,30,'#000a');circle(32,31,28,g,'#110e22',2);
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

// Full-size scenes and small reusable ornaments. Only dynamic pieces are drawn each game frame.
function scene(name){
  const img=background(name);
  if(img && img.naturalWidth){
    blit(img);
  }else box(0,0,390,780,0,gradient(0,780,'#143d62','#0c4855',ink));
}
function shade(y,h,...colors){
  box(0,y,390,h,0,gradient(y,h,...colors));
}
function spark(x,y,r,col){
  c.save();c.translate(x,y);
  poly([-r,0,-r*.18,-r*.18,0,-r*1.32,r*.18,-r*.18,r,0,r*.18,r*.18,0,r*1.32,-r*.18,r*.18],col);
  c.restore();
}
function plated(x,y,r,fill){
  circle(x,y+3,r+1,'#010e20ba');
  circle(x,y,r,gradient(y-r,r*2,'#fff2ab','#ba651b','#ffdda3'),'#301a12',1.3);
  circle(x,y,r-3,fill,'#60351c',1.25);
  circle(x,y,r-5,null,'#ffebad44');
}
function wings(x,y,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  for(const side of [1,-1]){
    c.save();c.scale(side,1);c.lineJoin='round';
    for(let i=5;i>=0;i--){
      const right=77-i*7,base=-21+i*8.2;
      c.beginPath();c.moveTo(9,8);
      c.lineTo(right,base);
      c.quadraticCurveTo(right-2,base+9,right-11,base+11);
      c.lineTo(8,19);
      c.closePath();
      paint(gradient(base,30,'#32f9df','#058795','#09396e'),'#6f3816',3.7);
      paint(null,'#fac965',1.6);
    }
    poly([14,-9,45,-9,81,-24,76,-15,49,-3,20,3],gradient(-20,23,'#fff5bc','#d48528','#ffe08b'),'#542815',1);
    c.restore();
  }
  c.restore();
}
function emblem(x,y,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  wings(0,0);
  plated(0,0,24,'#113755');
  ball(0,0,1,18);
  diamond(0,23,5,gold);
  c.restore();
}
function wordmark(){
  emblem(195,89,.88);
  c.save();
  c.translate(195,157);
  c.font='bold 91px serif';
  c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
  c.scale(272/c.measureText('GIZA').width,1);
  for(const [dy,w,col] of [[6,9,'#08152e'],[4,6,'#893309'],[0,5,'#391f19'],[0,2.8,'#fff2a7']]){
    c.strokeStyle=col;c.lineWidth=w;
    c.strokeText('GIZA',0,dy);
  }
  c.fillStyle=gradient(-35,69,'#fffde1','#ffdf6d','#ffad1d','#ffde7c');
  c.fillText('GIZA',0,0);
  c.restore();
  spark(86,123,7,white);spark(299,158,5,white);
  c.save();c.shadowColor='#071127';c.shadowBlur=6;c.shadowOffsetY=3;
  label('С О К Р О В И Щ А   Н И Л А',195,216,14,white);
  c.restore();
  for(const s of [-1,1]){
    poly([195+s*116,216,195+s*147,216],null,gold,1.6);
    diamond(195+s*151,216,4,gold);
  }
}
function gate(x,y,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  plated(0,0,22,gradient(-17,34,'#be2e39','#471431','#26091e'));
  circle(0,0,14,'#160a1c','#ff7949',1.5);
  for(let i=0;i<8;i++){
    poly([-2,-18,2,-18,0,-12],gold);c.rotate(Math.PI/4);
  }
  c.lineCap='round';
  poly([-4,-4,4,4],null,'#ff6f5e',3);
  poly([-4,4,4,-4],null,'#ff6f5e',3);
  c.restore();
}
function road(path,mini=false){
  c.save();
  c.lineCap='round';c.lineJoin='round';
  c.beginPath();
  for(let j=0;j<path.length;j+=3)c.lineTo(path[j].x,path[j].y);
  const bands=mini?[[26,'#f4c46a'],[19,'#062537']]:
    [[41,'#02081480'],[37,'#b78447'],[34,'#473327'],[32,'#146174'],[29,'#031928'],[25,'#072237']];
  for(const [width,col] of bands)paint(null,col,width);
  if(!mini)for(let j=12;j<path.length-4;j+=33){
    const p=path[j],q=path[j+3];
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
    poly([-2,-4,2,0,-2,4],null,'#386277',1.7);
    c.restore();
  }
  const end=path[path.length-1];
  gate(end.x,end.y,mini?1.15:1);
  c.restore();
}
function track(round){
  return layer(390,780,()=>{
    scene('temple');
    const region=Math.floor(round.index/100);
    if(region)box(0,0,390,780,0,region===1?'#07514334':'#32116e52');
    shade(0,130,'#041226d9','#041829b0','#05172900');
    shade(618,162,'#02162b00','#06142877','#021326bc');
    for(const l of round.lanes)road(l.path);
  });
}
const launcher=layer(144,105,()=>{
  c.translate(72,45);
  wings(0,0,.68);
  plated(0,0,35,gradient(-30,62,'#38caae','#086786','#092f42'));
  circle(0,0,27,ink,'#d5933f',2);
  for(let k=0;k<18;k++){
    diamond(0,-29,1.8,gold);c.rotate(Math.PI/9);
  }
  plated(0,40,16,ink);
});
function scarab(x,y){
  blit(launcher,x-72,y-45,144,105);
}
function icon(type,x,y,color=gold,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
  const line=(p,w=2.6)=>poly(p,null,color,w);
  switch(type){
    case 'gear':
      for(let i=0;i<8;i++){
        box(-2.2,-12,4.4,6,1,color);c.rotate(Math.PI/4);
      }
      circle(0,0,7,null,color,4.5);
      break;
    case 'pause':
      for(let x of [-7,2])box(x,-9,5,18,1.5,color);
      break;
    case 'ice':
      for(let i=0;i<6;i++){
        line([0,0,0,-13],2);line([-4,-10,0,-6,4,-10],2);
        c.rotate(Math.PI/3);
      }
      break;
    case 'back':case 'next':
      if(type==='back')c.scale(-1,1);
      line([-4,-9,5,0,-4,9],3.5);
      break;
    case 'map':
      line([-13,-8,-5,-11,4,-7,13,-10,13,8,5,11,-4,7,-13,10,-13,-8],2.2);
      line([-5,-10,-5,7],2);line([4,-7,4,10],2);
      break;
    case 'trophy':
      poly([-8,-10,8,-10,7,0,3,5,-3,5,-7,0],color);
      for(let s of [-1,1])line([s*7,-7,s*12,-7,s*11,-2,s*6,1],2);
      line([0,4,0,9],3);line([-6,10,6,10],3);
      break;
    case 'list':
      for(let k of [-7,0,7]){circle(-10,k,2,color);line([-4,k,10,k],2.8)}
      break;
    case 'home':
      line([-12,0,0,-11,12,0]);line([-8,-3,-8,10,-2,10,-2,4,2,4,2,10,8,10,8,-3],2.4);
      break;
    case 'check':line([-8,0,-2,6,9,-6],4);break;
    case 'play':poly([-6,-11,11,0,-6,11],color,color,2);break;
    case 'help':label('?',0,1,26,color);break;
    case 'bomb':ball(0,0,5,16);break;
    case 'rewind':
      c.beginPath();c.arc(0,0,10,-2.75,2.3);paint(null,color,3);
      poly([-14,-12,-11,0,-2,-7],color);break;
    case 'sound':
      poly([-11,-4,-6,-4,1,-10,1,10,-6,4,-11,4],color);
      for(let r of [6,11]){c.beginPath();c.arc(0,0,r,-.74,.74);paint(null,color,2.4)}
      break;
    case 'vibration':
      box(-6,-10,12,20,2,null,color,2);
      for(let s of [-1,1])line([10*s,-6,12*s,-2,10*s,2,12*s,6],2);
      break;
    case 'fps':
      line([-11,8,-11,-8,11,-8,11,8,-11,8],2);
      line([-7,3,-2,-2,1,1,7,-5],2);break;
    case 'crown':
      poly([-13,-8,-6,-2,0,-12,6,-2,13,-8,10,5,-10,5],color);
      line([-9,9,9,9],3);break;
  }
  c.restore();
}
