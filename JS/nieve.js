/* InmoGL: nieve interactiva aprobada (DEMO 5). Solo portada/escritorio. */
(()=>{
  'use strict';
  const canvas=document.getElementById('nieve-canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  const frame=document.getElementById('index-frame');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const ease=t=>1-Math.pow(1-clamp(t,0,1),3);
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  let W=0,H=0,dpr=1,left=0,right=0,flakes=[],powder=[],erosion=new Float32Array(0);
  const step=7; const MAX_PARTICLES=850;
  let fill=.24,hold=false,last=0,raf=0,now=0,lastBankTouch=0;
  let mouse={x:-100,y:-100,t:0};
  let man={x:0,foot:0,scale:1,collapse:-1};
  const active=()=>innerWidth>990;

  function layout(){
    const r=frame.getBoundingClientRect();
    left=Math.max(0,r.left); right=Math.min(W,r.right);
    const strip=Math.max(1,W-right);
    man.scale=clamp(strip/375,.76,1.08);
    man.x=right+strip*.56;
    man.foot=H-bankAt(man.x)+6*man.scale;
  }
  function bankAt(x){
    const low=9+(Math.min(70,H*.079))*fill;
    // Superficie deliberadamente lisa, con mínima irregularidad.
    const gentle=(2.8*Math.sin(x*.0065+.7)+1.4*Math.sin(x*.014-1.1))*fill;
    const ix=clamp(x/step,0,erosion.length-1.001),a=Math.floor(ix);
    const er=(erosion[a]||0)*(1-(ix-a))+(erosion[a+1]||0)*(ix-a);
    return Math.max(3,low+gentle-er);
  }
  function newFlake(startAbove=false){
    const depth=rnd(.5,1.15);
    return {x:rnd(0,W),y:startAbove?rnd(-H*.65,-8):rnd(0,H),r:rnd(2.2,4.7)*depth,
      vx:rnd(-.3,.25),vy:rnd(.44,1.12)*depth,phase:rnd(0,6.283),a:rnd(.73,.97),symbol:Math.random()<.20};
  }
  function resize(){
    W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    canvas.style.width=W+'px';canvas.style.height=H+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    erosion=new Float32Array(Math.ceil(W/step)+3);
    layout();
    flakes=Array.from({length:Math.min(195,Math.max(95,Math.floor(W*H/8650)))},()=>newFlake());
  }
  function dust(x,y,n,pushx=0,pushy=0,bloom=false){
    for(let i=0;i<n;i++){
      const a=rnd(-Math.PI*1.04,-.04),p=rnd(bloom?1.2:.55,bloom?4.5:2.9);
      powder.push({x:x+rnd(-14,14),y:y+rnd(-4,6),vx:Math.cos(a)*p+pushx*.075+rnd(-.9,.9),
        vy:Math.sin(a)*p+pushy*.045-rnd(.1,1.4),r:rnd(.65,bloom?3.5:2.55),
        age:0,life:rnd(bloom?80:60,bloom?135:115),alpha:rnd(.54,.91)});
    }
    if(powder.length>MAX_PARTICLES)powder.splice(0,powder.length-MAX_PARTICLES);
  }
  function disturb(x,y,dx=0,dy=0){
    if(!active() || x>left && x<right)return;
    const surface=H-bankAt(x);
    if(y<surface-39||y>H-1)return;
    const speed=Math.hypot(dx,dy),radius=clamp(47+speed*.2,47,83);
    const strength=clamp(12+speed*.26,12,24);
    for(let i=Math.max(0,Math.floor((x-radius*2)/step));i<=Math.min(erosion.length-1,Math.ceil((x+radius*2)/step));i++){
      const norm=(i*step-x)/radius;
      erosion[i]=Math.min(37,erosion[i]+strength*Math.exp(-2.6*norm*norm)*.49);
    }
    dust(x,Math.min(surface+5,y),Math.round(clamp(22+speed*.32,22,47)),dx,dy);
    lastBankTouch=now;
  }
  function triggerSnowman(t){
    if(!active() || (man.collapse>=0 && t-man.collapse<3400))return;
    man.collapse=t;
    const r=41*man.scale;
    for(let i=0;i<5;i++)dust(man.x+rnd(-r,r),man.foot-rnd(20,128)*man.scale,28,rnd(-9,9),-8,true);
  }
  function drawFlake(f){
    ctx.globalAlpha=f.a;
    ctx.shadowColor='rgba(25,63,93,.36)';ctx.shadowBlur=2.3;
    ctx.fillStyle='#fff';
    if(f.symbol){
      ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.phase);
      ctx.strokeStyle='#fff';ctx.lineWidth=.85;
      for(let j=0;j<3;j++){
        const a=j*Math.PI/3;
        ctx.beginPath();ctx.moveTo(-Math.cos(a)*f.r*1.15,-Math.sin(a)*f.r*1.15);
        ctx.lineTo(Math.cos(a)*f.r*1.15,Math.sin(a)*f.r*1.15);ctx.stroke();
      }
      ctx.restore();
    }else{
      ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function drawBank(){
    ctx.save();
    const grad=ctx.createLinearGradient(0,H-80,0,H+3);
    grad.addColorStop(0,'#fff');grad.addColorStop(.52,'#fcfdff');grad.addColorStop(1,'#eaf1f8');
    ctx.beginPath();ctx.moveTo(0,H+3);
    ctx.lineTo(0,H-bankAt(0));
    for(let x=0;x<=W+step;x+=step) ctx.lineTo(Math.min(W,x),H-bankAt(Math.min(W,x)));
    ctx.lineTo(W,H+3);ctx.closePath();
    ctx.shadowColor='rgba(23,58,87,.18)';ctx.shadowBlur=12;ctx.shadowOffsetY=3;
    ctx.fillStyle=grad;ctx.fill();
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.beginPath();
    for(let x=0;x<=W+step;x+=step){const xx=Math.min(W,x),y=H-bankAt(xx);if(!x)ctx.moveTo(xx,y);else ctx.lineTo(xx,y);}
    ctx.strokeStyle='rgba(255,255,255,.98)';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
  }
  function ball(x,y,r){
    const g=ctx.createRadialGradient(x-r*.35,y-r*.46,r*.10,x+r*.13,y+r*.19,r*1.19);
    g.addColorStop(0,'#fff');g.addColorStop(.54,'#fcfdff');g.addColorStop(.89,'#dfe9f3');g.addColorStop(1,'#b5cadb');
    ctx.save();ctx.shadowColor='rgba(33,63,91,.25)';ctx.shadowBlur=8;ctx.shadowOffsetY=4;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    ctx.restore();
    ctx.beginPath();ctx.arc(x-r*.29,y-r*.35,r*.47,3.45,5.7);
    ctx.strokeStyle='rgba(255,255,255,.58)';ctx.lineWidth=2;ctx.stroke();
  }
  function stick(x1,y1,x2,y2,branch){
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#5e4936';ctx.lineWidth=3.1;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.lineWidth=1.65;ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2+branch,y2-12);ctx.moveTo(x2,y2);ctx.lineTo(x2-branch*.5,y2-14);ctx.stroke();
  }
  function drawMan(ts){
    man.foot=H-bankAt(man.x)+6*man.scale;
    const s=man.scale;
    const since=man.collapse<0?-1:ts-man.collapse;
    if(since>=3500){man.collapse=-1;}
    let spread=0;
    if(since>=0){
      if(since<850)spread=ease(since/850);
      else if(since<1640)spread=1;
      else spread=1-smooth((since-1640)/1600);
    }
    const x=man.x,foot=man.foot;
    ctx.save();ctx.translate(x,foot);ctx.scale(s,s);
    ctx.save();ctx.translate(-9*spread,19*spread);ctx.rotate(-.16*spread);
    ball(0,-39,40);ctx.restore();
    ctx.save();ctx.translate(42*spread,50*spread);ctx.rotate(.37*spread);
    stick(-25,-89,-57,-111,-17);stick(26,-90,57,-119,14);
    ball(0,-89,31);
    for(const a of [-91,-79,-66]){ctx.fillStyle='#344151';ctx.beginPath();ctx.arc(4,a,2.7,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle='#ce3047';ctx.lineWidth=6.5;ctx.beginPath();ctx.arc(0,-109,24,.25,Math.PI-.3);ctx.stroke();
    ctx.fillStyle='#b6223d';ctx.beginPath();ctx.moveTo(17,-108);ctx.lineTo(23,-86);ctx.lineTo(31,-91);ctx.lineTo(26,-113);ctx.closePath();ctx.fill();
    ctx.restore();
    ctx.save();ctx.translate(-37*spread,95*spread);ctx.rotate(-.8*spread);
    ball(0,-136,24);
    ctx.fillStyle='#263747';
    ctx.beginPath();ctx.arc(-8,-141,2.65,0,Math.PI*2);ctx.arc(8,-141,2.65,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e9842f';ctx.beginPath();ctx.moveTo(-1,-137);ctx.lineTo(27,-133);ctx.lineTo(-1,-131);ctx.closePath();ctx.fill();
    for(const [a,b] of [[-8,-125],[-3,-123],[3,-123],[9,-126]]){ctx.fillStyle='#4b5662';ctx.beginPath();ctx.arc(a,b,1.4,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#23374b';ctx.beginPath();ctx.roundRect(-20,-167,40,25,4);ctx.fill();
    ctx.fillStyle='#c83045';ctx.fillRect(-20,-150,40,6);
    ctx.fillStyle='#23374b';ctx.beginPath();ctx.ellipse(0,-143,28,5,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.restore();
    // El propio manto tapa el pie del muñeco: no hay pegotes añadidos.
    if(since>=0&&since<710&&Math.random()<.5)dust(x+rnd(-30,30)*s,foot-rnd(40,150)*s,3,rnd(-4,4),-3,true);
  }
  function render(ts){
    if(!active()){ctx.clearRect(0,0,W,H);raf=requestAnimationFrame(render);return;}
    now=ts;const dt=reduced.matches?0:(last?Math.min((ts-last)/16.67,2.5):1);last=ts;
    layout();
    if(!hold && dt)fill=Math.min(1,fill+dt/(60*18));
    ctx.clearRect(0,0,W,H);
    ctx.save();
    // Recorte preciso a las dos franjas de panorámica, nunca sobre el panel.
    ctx.beginPath();ctx.rect(0,0,Math.max(0,left),H);ctx.rect(Math.min(W,right),0,Math.max(0,W-right),H);ctx.clip();
    for(const f of flakes){
      f.y+=f.vy*dt;f.x+=(f.vx+Math.sin(ts*.0007+f.phase)*.18)*dt;
      if(f.y>H-bankAt(clamp(f.x,0,W))){f.y=rnd(-45,-8);f.x=rnd(0,W);}
      if(f.x>W+9)f.x=-9;if(f.x< -9)f.x=W+9;
      drawFlake(f);
    }
    ctx.shadowBlur=0;
    for(let i=0;i<erosion.length;i++){erosion[i]*=Math.pow(.983,dt);if(erosion[i]<.04)erosion[i]=0;}
    drawMan(ts);
    drawBank();
    for(let i=powder.length-1;i>=0;i--){
      const p=powder[i];p.age+=dt;
      if(p.age>p.life){powder.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.983,dt);p.vy+=.018*dt;
      const alpha=p.alpha*Math.pow(1-p.age/p.life,1.8);
      ctx.globalAlpha=alpha;ctx.fillStyle='#fff';ctx.shadowColor='rgba(80,112,142,.31)';ctx.shadowBlur=4;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,2*Math.PI);ctx.fill();
      ctx.globalAlpha=1;
    }
    ctx.shadowBlur=0;
    ctx.restore();
    raf=requestAnimationFrame(render);
  }
  function processPointer(e,force=false){
    if(!active())return;
    const t=performance.now(),dx=e.clientX-mouse.x,dy=e.clientY-mouse.y;
    mouse={x:e.clientX,y:e.clientY,t};
    const targetX=man.x,targetY=man.foot-87*man.scale;
    if(Math.pow((e.clientX-targetX)/(66*man.scale),2)+Math.pow((e.clientY-targetY)/(108*man.scale),2)<=1){
      triggerSnowman(t);
      return;
    }
    if(force || t-lastBankTouch>20){disturb(e.clientX,e.clientY,Math.min(45,dx),Math.min(45,dy));}
  }
  addEventListener('pointermove',processPointer,{passive:true});
  addEventListener('pointerdown',e=>processPointer(e,true),{passive:true});
  addEventListener('resize',resize,{passive:true});
  resize();
  raf=requestAnimationFrame(render);
})();
