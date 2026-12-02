// 水果疊疊合：從木箱上方丟水果，兩顆一樣的碰在一起就合成更大的一顆（櫻桃→草莓→葡萄→金桔→柳丁→蘋果→水梨→桃子→鳳梨→哈密瓜→西瓜）。
// 水果堆過紅線太久就輸；10 個水果攤各 20 關共 200 關，目標有「分數」「合出某種水果」，後面的關卡木箱變窄、還會放石頭（在石頭旁合成可以敲碎）。
(function(){
'use strict';
const W=800,H=480,TC='"Noto Sans TC","Microsoft JhengHei",sans-serif',TAU=Math.PI*2,LV=200,FLOOR=446,LINE=138,DROPY=92,G=1500;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,u)=>a+(b-a)*u;
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function mul(seed){ let a=seed>>>0||1; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const LS=(k,v)=>{ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } };
const mkCv=(w,h)=>{ if(typeof document==='undefined') return null; const e=document.createElement('canvas'); e.width=w; e.height=h; return e; };

/* ---------- 水果 ---------- */
const FR=[
  {n:'櫻桃',r:13,c:['#ff8a8a','#d8142c','#5a0010'],juice:'#ff3a4a'},
  {n:'草莓',r:17,c:['#ff9a8a','#e8283a','#7a0a18'],juice:'#ff4a5a'},
  {n:'葡萄',r:22,c:['#c8a0f0','#6a2aa0','#2a0a48'],juice:'#9a5ad8'},
  {n:'金桔',r:27,c:['#ffe08a','#ffa21a','#a85800'],juice:'#ffb02a'},
  {n:'柳丁',r:33,c:['#ffc870','#ff8a0a','#9a4400'],juice:'#ff9a1a'},
  {n:'蘋果',r:40,c:['#ff9a8a','#e0202a','#6a0812'],juice:'#fff0c0'},
  {n:'水梨',r:47,c:['#fff4c0','#e8c25a','#8a6418'],juice:'#fff6d0'},
  {n:'桃子',r:55,c:['#fff0e4','#ffa8a0','#d8405a'],juice:'#ffc8b8'},
  {n:'鳳梨',r:63,c:['#ffe88a','#eaa422','#7a4a00'],juice:'#ffe04a'},
  {n:'哈密瓜',r:73,c:['#f4fbd0','#b8d474','#5a7a24'],juice:'#ffb46a'},
  {n:'西瓜',r:85,c:['#8ad05a','#2e8a2a','#0a3e10'],juice:'#ff4a5a'}];
const PTS=FR.map((f,i)=>(i+1)*(i+2)/2);
function ball(c,r,col,ox,oy){ const g=c.createRadialGradient(-r*.35+(ox||0),-r*.4+(oy||0),r*.08,0,0,r*1.02); g.addColorStop(0,col[0]); g.addColorStop(.55,col[1]); g.addColorStop(1,col[2]); return g; }
function leaf(c,x,y,a,L,col){ c.save(); c.translate(x,y); c.rotate(a); const g=c.createLinearGradient(0,-L*.3,0,L*.3); g.addColorStop(0,col||'#7ad04a'); g.addColorStop(1,'#2a7a1a'); c.fillStyle=g; c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(L*.5,-L*.42,L,0); c.quadraticCurveTo(L*.5,L*.42,0,0); c.fill(); c.strokeStyle='rgba(20,70,10,.7)'; c.lineWidth=Math.max(.8,L*.05); c.beginPath(); c.moveTo(0,0); c.lineTo(L*.9,0); c.stroke(); c.restore(); }
function stem(c,x0,y0,x1,y1,w){ c.strokeStyle='#5a3a1a'; c.lineWidth=w; c.lineCap='round'; c.beginPath(); c.moveTo(x0,y0); c.quadraticCurveTo((x0+x1)/2+w,(y0+y1)/2-w,x1,y1); c.stroke(); c.strokeStyle='rgba(255,220,160,.35)'; c.lineWidth=w*.35; c.stroke(); }
function shine(c,r,a){ const g=c.createRadialGradient(-r*.38,-r*.45,0,-r*.38,-r*.45,r*.55); g.addColorStop(0,'rgba(255,255,255,'+(a||.75)+')'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,0,r,0,TAU); c.fill(); c.fillStyle='rgba(255,255,255,'+(a||.75)*.8+')'; c.beginPath(); c.ellipse(-r*.4,-r*.48,r*.16,r*.09,-.6,0,TAU); c.fill(); }
function shadeIn(c,r){ const g=c.createRadialGradient(-r*.3,-r*.35,r*.5,0,0,r); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.28)'); c.fillStyle=g; c.beginPath(); c.arc(0,0,r,0,TAU); c.fill(); }
function dots(c,r,n,col,sz,seed,inR){ const R=mul(seed); c.fillStyle=col; for(let i=0;i<n;i++){ const a=R()*TAU,d=Math.sqrt(R())*r*(inR||.92); c.beginPath(); c.arc(Math.cos(a)*d,Math.sin(a)*d,sz*(.6+R()*.6),0,TAU); c.fill(); } }
// 畫一顆水果（中心在 0,0）
function paintFruit(c,k,r){ const F=FR[k],col=F.c; c.save();
  if(k===0){ c.fillStyle=ball(c,r,col); c.beginPath(); c.arc(0,r*.08,r,0,TAU); c.fill(); c.strokeStyle='rgba(90,0,10,.45)'; c.lineWidth=r*.08; c.beginPath(); c.arc(0,-r*.7,r*.25,.3,Math.PI-.3); c.stroke(); shadeIn(c,r); shine(c,r,.85); stem(c,0,-r*.75,r*.55,-r*1.55,r*.14); leaf(c,r*.5,-r*1.5,-.3,r*.9); }
  else if(k===1){ const sh=()=>{ c.beginPath(); c.moveTo(0,r*1.02); c.bezierCurveTo(-r*.6,r*.8,-r*1.05,r*.05,-r*.92,-r*.45); c.bezierCurveTo(-r*.75,-r*.95,r*.75,-r*.95,r*.92,-r*.45); c.bezierCurveTo(r*1.05,r*.05,r*.6,r*.8,0,r*1.02); c.closePath(); };
    sh(); c.fillStyle=ball(c,r,col); c.fill(); c.save(); sh(); c.clip(); for(let yy=-r*.55,row=0;yy<r*.95;yy+=r*.26,row++) for(let xx=-r+(row%2)*r*.14;xx<r;xx+=r*.28){ c.fillStyle='rgba(120,0,10,.35)'; c.beginPath(); c.ellipse(xx,yy+1,r*.06,r*.09,0,0,TAU); c.fill(); c.fillStyle='#ffe27a'; c.beginPath(); c.ellipse(xx,yy,r*.04,r*.07,0,0,TAU); c.fill(); }
    const g=c.createRadialGradient(-r*.3,-r*.3,r*.4,0,0,r*1.1); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(60,0,0,.35)'); c.fillStyle=g; c.fillRect(-r*1.2,-r*1.2,r*2.4,r*2.4); c.restore(); shine(c,r*.9,.6);
    for(let i=0;i<6;i++){ const a=-Math.PI/2+(i-2.5)*.42; leaf(c,0,-r*.72,a+Math.PI*0,r*.62,'#5ac83a'); } c.save(); c.scale(1,.6); for(let i=0;i<5;i++) leaf(c,0,-r*1.2,Math.PI+.4+i*.55,r*.55,'#4ab02a'); c.restore(); stem(c,0,-r*.8,r*.1,-r*1.2,r*.16); }
  else if(k===2){ const P=[[0,-.5],[-.48,-.18],[.48,-.18],[0,.12],[-.46,.42],[.46,.42],[0,.6]]; for(const [px,py] of P){ c.save(); c.translate(px*r,py*r); const q=r*.44; c.fillStyle=ball(c,q,col); c.beginPath(); c.arc(0,0,q,0,TAU); c.fill(); c.fillStyle='rgba(220,200,255,.22)'; c.beginPath(); c.arc(0,0,q,0,TAU); c.fill(); c.strokeStyle='rgba(30,0,50,.4)'; c.lineWidth=1; c.stroke(); c.fillStyle='rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-q*.35,-q*.4,q*.18,q*.11,-.6,0,TAU); c.fill(); c.restore(); }
    stem(c,0,-r*.85,r*.15,-r*1.3,r*.13); leaf(c,r*.1,-r*1.15,-.5,r*.8,'#8ad05a'); }
  else if(k===3||k===4||k===6||k===9||k===10||k===7){ const sy=k===3?.9:1; c.save(); c.scale(1,sy); c.fillStyle=ball(c,r,col); c.beginPath(); c.arc(0,0,r,0,TAU); c.fill(); c.save(); c.beginPath(); c.arc(0,0,r,0,TAU); c.clip();
    if(k===3||k===4){ dots(c,r,k===3?50:90,'rgba(150,60,0,.22)',r*.035,k*7+1); dots(c,r,40,'rgba(255,240,200,.25)',r*.03,k*7+2); if(k===4){ c.strokeStyle='rgba(120,60,0,.45)'; c.lineWidth=r*.04; for(let i=0;i<6;i++){ const a=i*TAU/6; c.beginPath(); c.moveTo(0,-r*.05); c.lineTo(Math.cos(a)*r*.12,-r*.05+Math.sin(a)*r*.12); c.stroke(); } } }
    else if(k===6){ dots(c,r,120,'rgba(140,90,20,.4)',r*.022,61); dots(c,r,40,'rgba(255,255,230,.35)',r*.02,62); }
    else if(k===7){ const g=c.createRadialGradient(r*.5,r*.2,0,r*.4,r*.2,r*1.1); g.addColorStop(0,'rgba(230,40,70,.55)'); g.addColorStop(1,'rgba(230,40,70,0)'); c.fillStyle=g; c.fillRect(-r,-r,2*r,2*r); c.strokeStyle='rgba(170,40,60,.45)'; c.lineWidth=r*.06; c.beginPath(); c.moveTo(r*.05,-r*.95); c.bezierCurveTo(-r*.35,-r*.4,-r*.35,r*.4,r*.02,r*.98); c.stroke(); dots(c,r,160,'rgba(255,255,255,.12)',r*.012,77); }
    else if(k===9){ const R=mul(99); c.strokeStyle='rgba(250,250,225,.75)'; c.lineWidth=r*.022; for(let i=0;i<140;i++){ const a=R()*TAU,d=Math.sqrt(R())*r,x=Math.cos(a)*d,y=Math.sin(a)*d,b=R()*TAU,L=r*(.1+R()*.14); c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+Math.cos(b+.8)*L*.5,y+Math.sin(b+.8)*L*.5,x+Math.cos(b)*L,y+Math.sin(b)*L); c.stroke(); } c.strokeStyle='rgba(110,140,50,.5)'; c.lineWidth=r*.03; for(let i=-2;i<=2;i++){ c.beginPath(); c.ellipse(0,0,Math.abs(i)*r*.38+.1,r,0,0,TAU); c.stroke(); } }
    else if(k===10){ c.fillStyle='#0e4a14'; for(let i=-4;i<=4;i++){ const x0=i*r*.27; c.beginPath(); for(let s=0;s<=24;s++){ const u=s/24,y=-r+u*2*r,sq=Math.sqrt(Math.max(0,1-(y/r)*(y/r))),x=x0*sq+Math.sin(u*28+i)*r*.045; s?c.lineTo(x-r*.06*sq,y):c.moveTo(x-r*.06*sq,y); } for(let s=24;s>=0;s--){ const u=s/24,y=-r+u*2*r,sq=Math.sqrt(Math.max(0,1-(y/r)*(y/r))),x=x0*sq+Math.sin(u*28+i+1)*r*.045; c.lineTo(x+r*.07*sq,y); } c.fill(); } dots(c,r,60,'rgba(180,230,140,.15)',r*.03,1010); }
    c.restore(); c.restore();
    if(k===7){ leaf(c,r*.05,-r*.9,-.7,r*.55); leaf(c,r*.05,-r*.9,-2.3,r*.45); }
    if(k===3){ leaf(c,0,-r*.86,-.4,r*.7); }
    if(k===6){ stem(c,0,-r*.82,r*.18,-r*1.25,r*.09); }
    if(k===9){ c.fillStyle='#8a7a3a'; c.fillRect(-r*.04,-r*1.08,r*.08,r*.14); c.fillRect(-r*.12,-r*1.1,r*.24,r*.06); }
    if(k===10){ c.strokeStyle='#5a6a2a'; c.lineWidth=r*.04; c.beginPath(); c.moveTo(0,-r*.95); c.quadraticCurveTo(r*.1,-r*1.12,r*.2,-r*1.08); c.stroke(); } }
  else if(k===5){ const sh=()=>{ c.beginPath(); c.moveTo(0,-r*.72); c.bezierCurveTo(r*.45,-r*1.05,r*1.08,-r*.8,r*.98,-r*.05); c.bezierCurveTo(r*.92,r*.62,r*.45,r*1.02,0,r*.9); c.bezierCurveTo(-r*.45,r*1.02,-r*.92,r*.62,-r*.98,-r*.05); c.bezierCurveTo(-r*1.08,-r*.8,-r*.45,-r*1.05,0,-r*.72); c.closePath(); };
    sh(); c.fillStyle=ball(c,r,col); c.fill(); c.save(); sh(); c.clip(); const R=mul(55); for(let i=0;i<14;i++){ const x=(R()-.5)*1.9*r; c.strokeStyle=R()<.5?'rgba(255,220,90,.1)':'rgba(120,0,10,.1)'; c.lineWidth=r*(.03+R()*.04); c.beginPath(); c.moveTo(x,-r); c.quadraticCurveTo(x*1.15,0,x*.9,r); c.stroke(); } dots(c,r,40,'rgba(255,240,180,.45)',r*.018,56); c.restore();
    c.save(); sh(); c.clip(); shadeIn(c,r); c.restore(); shine(c,r,.7); c.fillStyle='rgba(80,10,10,.5)'; c.beginPath(); c.ellipse(0,-r*.72,r*.16,r*.06,0,0,TAU); c.fill(); stem(c,0,-r*.72,r*.12,-r*1.15,r*.08); leaf(c,r*.1,-r*1.0,-.35,r*.55); }
  else if(k===8){ c.save(); c.scale(.88,1); c.fillStyle=ball(c,r,col); c.beginPath(); c.arc(0,r*.08,r*.92,0,TAU); c.fill(); c.save(); c.beginPath(); c.arc(0,r*.08,r*.92,0,TAU); c.clip(); const s=r*.3; for(let yy=-r*1.2;yy<r*1.2;yy+=s*.5) for(let xx=-r*1.2+((Math.round(yy/(s*.5))%2+2)%2)*s*.5;xx<r*1.2;xx+=s){ c.fillStyle='rgba(120,70,0,.35)'; c.beginPath(); c.moveTo(xx,yy-s*.32); c.lineTo(xx+s*.42,yy); c.lineTo(xx,yy+s*.32); c.lineTo(xx-s*.42,yy); c.closePath(); c.fill(); c.fillStyle='rgba(255,236,140,.55)'; c.beginPath(); c.moveTo(xx,yy-s*.22); c.lineTo(xx+s*.3,yy); c.lineTo(xx,yy+s*.1); c.lineTo(xx-s*.3,yy); c.closePath(); c.fill(); c.fillStyle='#6a3a00'; c.beginPath(); c.arc(xx,yy+s*.02,s*.05,0,TAU); c.fill(); } shadeIn(c,r*.95); c.restore(); c.restore(); shine(c,r*.85,.45);
    for(let i=0;i<9;i++){ const a=-Math.PI/2+(i-4)*.2,L=r*(.75-Math.abs(i-4)*.08); c.save(); c.translate(0,-r*.72); c.rotate(a+Math.PI/2); const g=c.createLinearGradient(0,0,0,-L); g.addColorStop(0,'#3a7a2a'); g.addColorStop(1,'#8ad06a'); c.fillStyle=g; c.beginPath(); c.moveTo(-r*.08,0); c.quadraticCurveTo(-r*.05,-L*.6,0,-L); c.quadraticCurveTo(r*.05,-L*.6,r*.08,0); c.fill(); c.restore(); } }
  if(k===0||k===2) {} c.restore(); }
// 預先畫好的貼圖（旋轉時直接貼）＋不旋轉的光影
const SPR={},GLO={};
function spr(k,r){ const key=k+':'+Math.round(r); if(SPR[key]) return SPR[key]; const S=2,D=Math.ceil(r*3.4),e=mkCv(D*S,D*S); if(!e) return null; const c=e.getContext('2d'); c.scale(S,S); c.translate(D/2,D/2); paintFruit(c,k,r); return SPR[key]={e,D}; }
function glo(r){ const key=Math.round(r); if(GLO[key]) return GLO[key]; const S=2,D=Math.ceil(r*2.2),e=mkCv(D*S,D*S); if(!e) return null; const c=e.getContext('2d'); c.scale(S,S); c.translate(D/2,D/2); shadeIn(c,r*.98); shine(c,r*.98,.55); return GLO[key]={e,D}; }
const ROUND=[0,3,4,6,7,9,10];
function drawFruit(c,k,x,y,r,a,sc){ const s=spr(k,r); sc=sc||1; if(s){ c.save(); c.translate(x,y); c.scale(sc,sc); c.rotate(a||0); c.drawImage(s.e,-s.D/2,-s.D/2,s.D,s.D); c.restore(); if(ROUND.includes(k)&&k!==0){ const g=glo(r); c.save(); c.translate(x,y); c.scale(sc,sc); c.drawImage(g.e,-g.D/2,-g.D/2,g.D,g.D); c.restore(); } } }
function drawStone(c,x,y,r,a,crack){ c.save(); c.translate(x,y); c.rotate(a); const g=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r); g.addColorStop(0,'#c8c4bc'); g.addColorStop(.6,'#8a857c'); g.addColorStop(1,'#4a463e'); c.fillStyle=g; c.beginPath(); for(let i=0;i<10;i++){ const an=i/10*TAU,d=r*(.9+.1*Math.sin(i*2.7)); i?c.lineTo(Math.cos(an)*d,Math.sin(an)*d):c.moveTo(Math.cos(an)*d,Math.sin(an)*d); } c.closePath(); c.fill(); c.strokeStyle='rgba(40,36,30,.6)'; c.lineWidth=1.5; c.stroke(); dots(c,r*.8,14,'rgba(60,55,48,.35)',r*.05,7); c.fillStyle='rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-r*.35,-r*.4,r*.25,r*.12,-.5,0,TAU); c.fill(); if(crack){ c.strokeStyle='rgba(30,25,20,.8)'; c.lineWidth=1.6; c.beginPath(); c.moveTo(-r*.5,-r*.2); c.lineTo(-r*.05,r*.05); c.lineTo(r*.2,-r*.35); c.moveTo(-r*.05,r*.05); c.lineTo(r*.1,r*.55); c.stroke(); } c.restore(); }

/* ---------- 關卡 ---------- */
const PLACES=[
  {n:'果園小攤',tm:'day',sky:['#8ed2ff','#e8f8ff'],far:'hill',awn:['#e83a3a','#fff4e8']},
  {n:'清晨市場',tm:'morning',sky:['#ffd8a8','#fff4e0'],far:'town',awn:['#2a8ad8','#f4f8ff']},
  {n:'巷口水果行',tm:'day',sky:['#a8dcff','#f0faff'],far:'town',awn:['#2aa860','#fffbe8']},
  {n:'黃昏市場',tm:'sunset',sky:['#ff9a6a','#ffd8a0'],far:'town',awn:['#e8862a','#fff0d8']},
  {n:'山間果園',tm:'morning',sky:['#c8e8f0','#f4fff8'],far:'mount',awn:['#8a4ac8','#f8f0ff']},
  {n:'海邊攤車',tm:'day',sky:['#6ac0ff','#d8f4ff'],far:'sea',awn:['#1a9ab8','#ffffff']},
  {n:'鄉間產地直送',tm:'day',sky:['#9ad8ff','#effaff'],far:'field',awn:['#d8a020','#fff8e0']},
  {n:'觀光果園',tm:'sunset',sky:['#ff8a8a','#ffe0b0'],far:'hill',awn:['#e84a8a','#fff0f6']},
  {n:'夜市水果攤',tm:'night',sky:['#0e1238','#3a2a5a'],far:'city',awn:['#e83a3a','#ffe8a8']},
  {n:'年貨大街',tm:'night',sky:['#2a0a18','#6a1a2a'],far:'lantern',awn:['#d81a2a','#ffd23f']}];
function levelOf(i){ const p=Math.floor(i/20),j=i%20,k=i/(LV-1),R=mul(i*733+17);
  const bw=Math.round(lerp(380,316,Math.pow(k,.8))-(j%5===4?10:0)),type=i<2?'score':(i%3===2||i===LV-1?'make':'score');
  const stones=i<30?0:Math.min(4,Math.floor((i-30)/45)+(j%4===3?1:0));
  let goal; if(type==='make'){ const T=i===LV-1?10:Math.min(9,5+Math.floor(k*4.4+(j%3)*.3)); goal={type,t:T}; }
  else goal={type,s:Math.round((120+k*1250+j*8)/10)*10};
  let bw2=bw,st2=stones; if(type==='make'&&goal.t>=9){ bw2=goal.t===10?400:Math.min(380,bw+40); st2=0; }
  const par=type==='make'?Math.round(Math.pow(2,goal.t-1.4)*.9+4):Math.round(goal.s/9+6);
  const maxT=i<15?3:4; return {i,p,k,bw:bw2,goal,stones:st2,par,maxT,place:PLACES[p],name:PLACES[p].n+' '+(j+1),stars:Math.min(5,1+Math.floor(i/40)),seed:i*911+3}; }
function goalText(L){ return L.goal.type==='make'?'合出一顆「'+FR[L.goal.t].n+'」':'拿到 '+L.goal.s+' 分'; }
const recKey=i=>'arcade.fruit.s.'+i,getRec=i=>{ const v=LS(recKey(i)); return v==null?null:+v; };

/* ---------- 物理世界（電腦測試也用這段） ---------- */
function World(L,R){ const bx0=W/2-L.bw/2,bx1=W/2+L.bw/2,B=[],ev=[]; let id=0,score=0,made=0,broke=0;
  const add=(t,x,y,vx,vy)=>{ const r=t<0?(16+R()*8):FR[t].r,b={id:id++,t,x,y,vx:vx||0,vy:vy||0,r,a:R()*TAU,av:0,age:0,m:r*r*(t<0?2.2:1),pop:t<0?0:.0}; B.push(b); return b; };
  for(let s=0;s<L.stones;s++) add(-1,lerp(bx0+30,bx1-30,(s+.5)/L.stones)+(R()-.5)*20,FLOOR-20-R()*40);
  function step(dt){ const n=4,h=dt/n; const merges=[];
    for(let it=0;it<n;it++){
      for(const b of B){ b.vy+=G*h; b.x+=b.vx*h; b.y+=b.vy*h; b.age+=h; if(b.pop>0) b.pop=Math.max(0,b.pop-h*4); }
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<B.length;i++){ const a=B[i]; for(let j=i+1;j<B.length;j++){ const b=B[j],dx=b.x-a.x,dy=b.y-a.y,rs=a.r+b.r,d2=dx*dx+dy*dy; if(d2>=rs*rs||d2===0) continue;
          const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,ov=rs-d;
          if(a.t>=0&&a.t===b.t&&!a.dead&&!b.dead){ a.dead=b.dead=true; merges.push([a,b]); continue; }
          const im=a.m+b.m,wa=b.m/im,wb=a.m/im; a.x-=nx*ov*wa; a.y-=ny*ov*wa; b.x+=nx*ov*wb; b.y+=ny*ov*wb;
          const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny; if(rv<0){ const j2=-(1.08)*rv; a.vx-=nx*j2*wa; a.vy-=ny*j2*wa; b.vx+=nx*j2*wb; b.vy+=ny*j2*wb;
            const tx=-ny,ty=nx,tv=(b.vx-a.vx)*tx+(b.vy-a.vy)*ty,f=tv*.06; a.vx+=tx*f*wa; a.vy+=ty*f*wa; b.vx-=tx*f*wb; b.vy-=ty*f*wb; } } }
        for(const b of B){ if(b.x<bx0+b.r){ b.x=bx0+b.r; if(b.vx<0) b.vx*=-.2; } if(b.x>bx1-b.r){ b.x=bx1-b.r; if(b.vx>0) b.vx*=-.2; } if(b.y>FLOOR-b.r){ b.y=FLOOR-b.r; if(b.vy>0) b.vy*=-.15; b.vx*=.985; } }
      }
      for(const b of B){ b.vx*=.9985; b.vy*=.9995; const want=b.vx/b.r; b.av+=(want-b.av)*.12; b.a+=b.av*h; }
      if(merges.length) break; }
    for(const [a,b] of merges){ const t=a.t,mx=(a.x*a.m+b.x*b.m)/(a.m+b.m),my=(a.y*a.m+b.y*b.m)/(a.m+b.m); B.splice(B.indexOf(a),1); B.splice(B.indexOf(b),1);
      score+=PTS[t+1<FR.length?t+1:t]*(t===10?4:1);
      if(t<10){ const nb=add(t+1,mx,my,(a.vx+b.vx)/2,Math.min(0,(a.vy+b.vy)/2)-80); nb.pop=1; nb.age=1; made=Math.max(made,t+1);
        for(const s of B.filter(q=>q.t<0)){ if(Math.hypot(s.x-mx,s.y-my)<nb.r+s.r+10){ if(s.crack){ B.splice(B.indexOf(s),1); broke++; score+=20; ev.push({k:'stone',x:s.x,y:s.y,r:s.r}); } else { s.crack=true; ev.push({k:'crack',x:s.x,y:s.y}); } } }
        ev.push({k:'merge',t:t+1,x:mx,y:my}); }
      else ev.push({k:'melon',x:mx,y:my}); }
    for(const b of B) b.dead=false; }
  // 有沒有水果超過紅線
  const over=()=>B.some(b=>b.age>1.3&&b.y-b.r<LINE&&Math.abs(b.vy)<120);
  return {B,ev,bx0,bx1,add,step,over,get score(){ return score; },get made(){ return made; },get broke(){ return broke; }}; }

/* ---------- 背景 ---------- */
const BGC={};
function sceneBg(p){ if(BGC[p]) return BGC[p]; const P=PLACES[p],e=mkCv(W*2,H*2); if(!e) return null; const c=e.getContext('2d'); c.scale(2,2); const R=mul(p*97+5),night=P.tm==='night';
  let g=c.createLinearGradient(0,0,0,300); g.addColorStop(0,P.sky[0]); g.addColorStop(1,P.sky[1]); c.fillStyle=g; c.fillRect(0,0,W,H);
  if(P.tm==='sunset'){ const s=c.createRadialGradient(560,250,10,560,250,260); s.addColorStop(0,'rgba(255,240,180,.95)'); s.addColorStop(.15,'rgba(255,200,120,.6)'); s.addColorStop(1,'rgba(255,160,100,0)'); c.fillStyle=s; c.fillRect(0,0,W,H); }
  if(P.tm==='day'||P.tm==='morning'){ c.fillStyle='rgba(255,255,255,.85)'; for(let i=0;i<5;i++){ const x=R()*W,y=40+R()*90,s=20+R()*24; for(let q=0;q<5;q++){ c.beginPath(); c.arc(x+q*s*.7,y+Math.sin(q*1.7)*s*.25,s*(.55+.3*Math.sin(q*2.3+1)),0,TAU); c.fill(); } } }
  if(night){ for(let i=0;i<90;i++){ c.fillStyle='rgba(255,255,240,'+(.3+R()*.7)+')'; c.fillRect(R()*W,R()*200,1.4,1.4); } c.fillStyle='#fff8d8'; c.beginPath(); c.arc(660,70,22,0,TAU); c.fill(); c.fillStyle=P.sky[0]; c.beginPath(); c.arc(670,64,20,0,TAU); c.fill(); }
  // 遠景
  const fy=290; if(P.far==='hill'||P.far==='mount'||P.far==='field'){ for(let l=0;l<3;l++){ c.fillStyle=night?'#1a2a3a':['#9ac8a0','#6aa870','#4a8a4a'][l]; if(P.tm==='sunset') c.fillStyle=['#c88a8a','#a8706a','#7a5050'][l]; c.beginPath(); c.moveTo(0,H); for(let x=0;x<=W;x+=10) c.lineTo(x,fy-60+l*30-(P.far==='mount'?90-l*20:30)*Math.abs(Math.sin(x*.006+l*1.3+p))-Math.sin(x*.03+l)*6); c.lineTo(W,H); c.fill(); }
      if(P.far!=='mount') for(let i=0;i<40;i++){ const x=R()*W,y=fy+R()*40; c.fillStyle=P.tm==='sunset'?'#6a4a3a':'#3a7a3a'; c.beginPath(); c.arc(x,y,6+R()*6,0,TAU); c.fill(); c.fillStyle=['#ff6a4a','#ffb02a','#ff4a6a'][i%3]; c.beginPath(); c.arc(x+2,y+2,1.6,0,TAU); c.fill(); } }
  else if(P.far==='sea'){ g=c.createLinearGradient(0,240,0,330); g.addColorStop(0,'#2a8ad0'); g.addColorStop(1,'#7ad0f0'); c.fillStyle=g; c.fillRect(0,240,W,120); c.strokeStyle='rgba(255,255,255,.6)'; c.lineWidth=1.5; for(let i=0;i<30;i++){ const x=R()*W,y=250+R()*80; c.beginPath(); c.moveTo(x,y); c.lineTo(x+10+R()*14,y); c.stroke(); } c.fillStyle='#f4e0b0'; c.fillRect(0,320,W,60); }
  else { for(let i=0;i<26;i++){ const x=i*32+R()*10,bh=60+R()*120,bw=26+R()*18; c.fillStyle=night?(P.far==='lantern'?'#3a1018':'#1a1a38'):P.tm==='sunset'?'#8a5a5a':'#a8b8c8'; c.fillRect(x,fy-bh+40,bw,bh+80); for(let wy=fy-bh+50;wy<fy+30;wy+=14) for(let wx=x+4;wx<x+bw-6;wx+=9){ c.fillStyle=night?(R()<.55?'rgba(255,210,120,.85)':'rgba(40,40,70,.8)'):'rgba(255,255,255,.35)'; c.fillRect(wx,wy,5,7); } } }
  if(P.far==='lantern'||P.far==='city'){ for(let i=0;i<16;i++){ const x=10+i*52,y=180+Math.sin(i)*8; c.strokeStyle='rgba(0,0,0,.4)'; c.lineWidth=1; c.beginPath(); c.moveTo(x-26,170); c.quadraticCurveTo(x,190,x+26,170); c.stroke(); const lg=c.createRadialGradient(x,y,0,x,y,24); lg.addColorStop(0,'rgba(255,120,60,.6)'); lg.addColorStop(1,'rgba(255,80,40,0)'); c.fillStyle=lg; c.fillRect(x-24,y-24,48,48); c.fillStyle=P.far==='lantern'?'#e8202a':['#ff5a5a','#ffd23f','#5ad0ff'][i%3]; c.beginPath(); c.ellipse(x,y,7,9,0,0,TAU); c.fill(); c.fillStyle='#ffd23f'; c.fillRect(x-3,y-11,6,3); } }
  // 攤子：柱子、後方層架、遮陽棚
  const wood=(x,y,w,h,base)=>{ const gg=c.createLinearGradient(x,y,x+w,y); gg.addColorStop(0,base[0]); gg.addColorStop(.5,base[1]); gg.addColorStop(1,base[0]); c.fillStyle=gg; c.fillRect(x,y,w,h); c.strokeStyle='rgba(60,30,10,.25)'; c.lineWidth=1; for(let q=0;q<6;q++){ c.beginPath(); c.moveTo(x+w*(.15+q*.14),y); c.lineTo(x+w*(.15+q*.14)+Math.sin(q)*2,y+h); c.stroke(); } };
  const WD=night?['#4a2e1a','#6a4628']:['#8a5a30','#b07a44'];
  wood(4,40,22,H,WD); wood(W-26,40,22,H,WD);
  // 兩旁的層架和水果籃
  for(const side of [0,1]){ const x0=side?606:26,x1=side?W-26:194; for(let s=0;s<3;s++){ const y=200+s*88; c.fillStyle=night?'#3a2414':'#6a4220'; c.fillRect(x0,y,x1-x0,8); c.fillStyle='rgba(0,0,0,.25)'; c.fillRect(x0,y+8,x1-x0,6);
      for(let q=0;q<3;q++){ const cx=x0+28+q*((x1-x0-56)/2),ft=(p*3+s*2+q+side*5)%10; const bg=c.createLinearGradient(0,y-26,0,y); bg.addColorStop(0,'#d8a860'); bg.addColorStop(1,'#8a5a28'); c.fillStyle=bg; c.beginPath(); c.moveTo(cx-26,y-22); c.lineTo(cx+26,y-22); c.lineTo(cx+20,y); c.lineTo(cx-20,y); c.closePath(); c.fill(); c.strokeStyle='rgba(90,50,20,.6)'; c.lineWidth=1; for(let ww=-20;ww<=20;ww+=6){ c.beginPath(); c.moveTo(cx+ww,y-22); c.lineTo(cx+ww*.8,y); c.stroke(); }
        const fr=Math.min(13,FR[ft].r*.45); for(let m=0;m<5;m++){ const px=cx-16+m*8+(m%2)*2,py=y-24-(m%2?fr*.9:0); c.save(); c.translate(px,py); const sc=fr/FR[ft].r; c.scale(sc,sc); paintFruit(c,ft,FR[ft].r); c.restore(); }
        c.fillStyle='#fffbe8'; c.save(); c.translate(cx+16,y-30); c.rotate(.12); c.fillRect(-11,-7,22,13); c.fillStyle='#d81a2a'; c.font='800 8px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText('$'+(20+((ft*37+s*11)%9)*10),0,0); c.restore(); } } }
  // 遮陽棚
  const aw=P.awn; for(let i=0;i<20;i++){ c.fillStyle=aw[i%2]; c.beginPath(); c.moveTo(i*40,0); c.lineTo(i*40+40,0); c.lineTo(i*40+40,46); c.arc(i*40+20,46,20,0,Math.PI); c.closePath(); c.fill(); }
  g=c.createLinearGradient(0,0,0,66); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.22)'); c.fillStyle=g; c.fillRect(0,0,W,66); c.fillStyle='rgba(255,255,255,.18)'; c.fillRect(0,4,W,5);
  // 掛燈
  for(const lx of [130,W-130]){ c.strokeStyle='#2a1a10'; c.lineWidth=1.5; c.beginPath(); c.moveTo(lx,56); c.lineTo(lx,96); c.stroke(); const lg=c.createRadialGradient(lx,104,0,lx,104,night?190:110); lg.addColorStop(0,night?'rgba(255,220,140,.55)':'rgba(255,240,200,.3)'); lg.addColorStop(1,'rgba(255,200,120,0)'); c.fillStyle=lg; c.fillRect(lx-200,0,400,320); c.fillStyle='#3a3a3a'; c.beginPath(); c.moveTo(lx-14,104); c.lineTo(lx+14,104); c.lineTo(lx+6,94); c.lineTo(lx-6,94); c.closePath(); c.fill(); c.fillStyle='#fff6c8'; c.beginPath(); c.arc(lx,108,6,0,TAU); c.fill(); }
  // 櫃台
  g=c.createLinearGradient(0,452,0,H); g.addColorStop(0,WD[1]); g.addColorStop(1,WD[0]); c.fillStyle=g; c.fillRect(0,452,W,H-452); c.fillStyle='rgba(255,255,255,.18)'; c.fillRect(0,452,W,2);
  if(night){ c.fillStyle='rgba(10,8,30,.28)'; c.fillRect(0,0,W,H); }
  const vg=c.createRadialGradient(W/2,H/2,200,W/2,H/2,520); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.35)'); c.fillStyle=vg; c.fillRect(0,0,W,H);
  return BGC[p]=e; }
// 木箱（後板在水果後面，前框在水果前面）
function crateBack(c,bx0,bx1,night){ const g=c.createLinearGradient(bx0,0,bx1,0); g.addColorStop(0,night?'#3a2616':'#6a4424'); g.addColorStop(.5,night?'#4e3220':'#8a5c34'); g.addColorStop(1,night?'#3a2616':'#6a4424'); c.fillStyle=g; c.fillRect(bx0,LINE-28,bx1-bx0,FLOOR-LINE+28);
  c.strokeStyle='rgba(30,15,5,.45)'; c.lineWidth=2; for(let y=LINE-28+46;y<FLOOR;y+=46){ c.beginPath(); c.moveTo(bx0,y); c.lineTo(bx1,y); c.stroke(); } c.strokeStyle='rgba(255,220,160,.08)'; c.lineWidth=1; for(let y=LINE-26;y<FLOOR;y+=7){ c.beginPath(); c.moveTo(bx0,y); c.bezierCurveTo(bx0+80,y+2,bx1-80,y-2,bx1,y+1); c.stroke(); }
  const ig=c.createLinearGradient(0,LINE-28,0,FLOOR); ig.addColorStop(0,'rgba(0,0,0,.35)'); ig.addColorStop(.3,'rgba(0,0,0,0)'); ig.addColorStop(1,'rgba(0,0,0,.25)'); c.fillStyle=ig; c.fillRect(bx0,LINE-28,bx1-bx0,FLOOR-LINE+28); }
function crateFront(c,bx0,bx1,night){ const wd=night?['#5a3a20','#8a5c34']:['#9a6a38','#d8a060'];
  for(const [x,w] of [[bx0-16,16],[bx1,16]]){ const g=c.createLinearGradient(x,0,x+w,0); g.addColorStop(0,wd[0]); g.addColorStop(.5,wd[1]); g.addColorStop(1,wd[0]); c.fillStyle=g; c.fillRect(x,LINE-34,w,FLOOR-LINE+50); c.fillStyle='rgba(0,0,0,.2)'; c.fillRect(x,LINE-34,w,3); for(const y of [LINE-20,(LINE+FLOOR)/2,FLOOR-6]){ c.fillStyle='#4a4a4a'; c.beginPath(); c.arc(x+w/2,y,2.4,0,TAU); c.fill(); c.fillStyle='rgba(255,255,255,.5)'; c.beginPath(); c.arc(x+w/2-.7,y-.7,.9,0,TAU); c.fill(); } }
  const g=c.createLinearGradient(0,FLOOR,0,FLOOR+16); g.addColorStop(0,wd[1]); g.addColorStop(1,wd[0]); c.fillStyle=g; c.fillRect(bx0-16,FLOOR,bx1-bx0+32,16);
  c.fillStyle='rgba(255,240,200,.85)'; c.save(); c.translate((bx0+bx1)/2,FLOOR+8); c.font='900 11px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='rgba(60,30,10,.7)'; c.fillText('鮮 果 直 送',0,1); c.restore(); }

/* ---------- 遊戲 ---------- */
function create(env,opts){
  const si=clamp(opts.stage|0,0,LV-1),L=levelOf(si),{ctx:c,canvas}=env.canvas2d(W,H),R=mul(si*977+(Date.now()%100000)),night=L.place.tm==='night';
  const Wd=World(L,mul(L.seed)); let t=0,ended=false,introT=2.2,cool=0,dropX=W/2,cur=0,nxt=0,drops=0,overT=0,winT=-1,shake=0,fx=[],newT=null,seen=new Set([0]);
  const roll=()=>Math.floor(Math.pow(R(),1.25)*(L.maxT+1)); cur=roll(); nxt=roll();
  const toG=e=>{ const b=canvas.getBoundingClientRect(); return [(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]; };
  let ptr=false; const pd=e=>{ ptr=true; dropX=toG(e)[0]; }, pm=e=>{ if(e.pointerType==='mouse'||ptr) dropX=toG(e)[0]; }, pu=e=>{ if(!ptr) return; ptr=false; dropX=toG(e)[0]; drop(); };
  canvas.addEventListener('pointerdown',pd); canvas.addEventListener('pointermove',pm); window.addEventListener('pointerup',pu); canvas.style.touchAction='none';
  const lim=()=>{ const r=FR[cur].r; return [Wd.bx0+r,Wd.bx1-r]; };
  function drop(){ if(ended||introT>0||cool>0||winT>=0) return; const [a,b]=lim(); const b2=Wd.add(cur,clamp(dropX,a,b),DROPY+FR[cur].r*.2,0,60); b2.a=0; drops++; cur=nxt; nxt=roll(); cool=.55; env.sfx('click'); }
  function progress(){ return L.goal.type==='make'?[Wd.made,L.goal.t]:[Wd.score,L.goal.s]; }
  const done=()=>{ const [a,b]=progress(); return a>=b; };
  function finish(ok){ if(ended) return; ended=true; const stars=!ok?0:drops<=L.par?3:drops<=Math.round(L.par*1.4)?2:1; if(ok){ const o=getRec(si); if(o==null||stars>o) LS(recKey(si),stars); } env.sfx(ok?'win':'lose');
    env.end({title:ok?'過關！':'箱子滿出來了…',big:ok?'★'.repeat(stars)+'☆'.repeat(3-stars):Wd.score+' 分',text:L.name+'：'+goalText(L)+'。丟了 '+drops+' 顆水果，得到 '+Wd.score+' 分'+(Wd.made>=5?'，最大合出「'+FR[Wd.made].n+'」':'')+(Wd.broke?'，敲碎 '+Wd.broke+' 顆石頭':'')+'。',score:ok?si+1:null,next:ok&&si<LV-1}); }
  function update(dt){ dt=Math.min(dt,1/30); t+=dt; if(introT>0) introT-=dt; if(cool>0) cool-=dt; if(shake>0) shake-=dt;
    const k=env.keys; dropX=clamp(dropX+((k.ArrowRight||k.KeyD?1:0)-(k.ArrowLeft||k.KeyA?1:0))*380*dt,Wd.bx0,Wd.bx1);
    if(env.hit('Space')||env.hit('Enter')||env.hit('ArrowDown')||env.hit('KeyS')) drop();
    Wd.step(dt);
    for(const e of Wd.ev){ if(e.k==='merge'){ const F=FR[e.t]; env.sfx(e.t>=7?'item':'pop'); if(e.t>=8) shake=.25; for(let i=0;i<10+e.t*2;i++){ const a=R()*TAU,s=80+R()*220; fx.push({k:'drop',x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,col:i%3?F.juice:'#fff',sz:2+R()*3,t:0}); } fx.push({k:'ring',x:e.x,y:e.y,r:F.r,col:F.juice,t:0}); fx.push({k:'txt',x:e.x,y:e.y-F.r-6,txt:'+'+PTS[e.t],col:'#fff',t:0});
        if(!seen.has(e.t)){ seen.add(e.t); if(e.t>=4) newT={t:e.t,time:0}; } }
      else if(e.k==='melon'){ env.sfx('win'); shake=.4; for(let i=0;i<60;i++){ const a=R()*TAU,s=100+R()*320; fx.push({k:'drop',x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-160,col:['#ff4a5a','#2e8a2a','#ffd23f','#fff'][i%4],sz:3+R()*3,t:0}); } fx.push({k:'txt',x:e.x,y:e.y-40,txt:'西瓜大豐收 +'+PTS[10]*4,col:'#ffd23f',t:0}); }
      else if(e.k==='stone'){ env.sfx('boom'); for(let i=0;i<14;i++){ const a=R()*TAU,s=60+R()*200; fx.push({k:'chip',x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-150,sz:3+R()*4,t:0,a:R()*TAU}); } fx.push({k:'txt',x:e.x,y:e.y-20,txt:'石頭碎了！+20',col:'#ffe08a',t:0}); }
      else if(e.k==='crack'){ env.sfx('bump'); } }
    Wd.ev.length=0;
    for(const f of fx){ f.t+=dt; if(f.vx!=null){ f.vy+=900*dt; f.x+=f.vx*dt; f.y+=f.vy*dt; } } for(let i=fx.length-1;i>=0;i--) if(fx[i].t>1.2) fx.splice(i,1);
    if(newT){ newT.time+=dt; if(newT.time>2) newT=null; }
    if(!ended&&winT<0&&done()){ winT=0; env.sfx('lap'); }
    if(winT>=0){ winT+=dt; if(winT>1.6) finish(true); return; }
    if(!ended&&introT<=0){ if(Wd.over()) overT+=dt; else overT=Math.max(0,overT-dt*2); if(overT>2.6) finish(false); } }
  function draw(){ const bg=sceneBg(L.p); c.save(); if(shake>0) c.translate((Math.random()-.5)*shake*16,(Math.random()-.5)*shake*16); c.drawImage(bg,0,0,W,H);
    crateBack(c,Wd.bx0,Wd.bx1,night);
    // 紅線
    const warn=overT>0; c.strokeStyle=warn?'rgba(255,60,60,'+(.6+.4*Math.sin(t*16))+')':'rgba(255,90,90,.55)'; c.lineWidth=warn?3:2; c.setLineDash([10,8]); c.beginPath(); c.moveTo(Wd.bx0,LINE); c.lineTo(Wd.bx1,LINE); c.stroke(); c.setLineDash([]);
    // 瞄準線＋手上的水果
    if(!ended&&winT<0){ const [a,b]=lim(),x=clamp(dropX,a,b),r=FR[cur].r; c.strokeStyle='rgba(255,255,255,.35)'; c.lineWidth=2; c.setLineDash([4,6]); c.beginPath(); c.moveTo(x,DROPY+r); c.lineTo(x,FLOOR); c.stroke(); c.setLineDash([]);
      c.fillStyle='rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x,DROPY-r-12,22,5,0,0,TAU); c.fill(); drawHand(c,x,DROPY-r-10,t); if(cool<=.3) drawFruit(c,cur,x,DROPY,r,Math.sin(t*2)*.08,1); }
    // 水果和影子
    for(const b of Wd.B){ c.fillStyle='rgba(20,8,0,.25)'; c.beginPath(); c.arc(b.x+3,b.y+4,b.r*.98,0,TAU); c.fill(); }
    for(const b of Wd.B){ if(b.t<0) drawStone(c,b.x,b.y,b.r,b.a,b.crack); else drawFruit(c,b.t,b.x,b.y,b.r,b.a,1+b.pop*.18*Math.sin(b.pop*9)); }
    crateFront(c,Wd.bx0,Wd.bx1,night);
    for(const f of fx){ const a=clamp(1-f.t/1.2,0,1); if(f.k==='drop'){ c.globalAlpha=a; c.fillStyle=f.col; c.beginPath(); c.arc(f.x,f.y,f.sz,0,TAU); c.fill(); c.globalAlpha=1; }
      else if(f.k==='chip'){ c.globalAlpha=a; c.fillStyle='#7a756c'; c.save(); c.translate(f.x,f.y); c.rotate(f.a+f.t*8); c.fillRect(-f.sz/2,-f.sz/2,f.sz,f.sz*.7); c.restore(); c.globalAlpha=1; }
      else if(f.k==='ring'){ c.strokeStyle=f.col; c.globalAlpha=a*.8; c.lineWidth=4*a; c.beginPath(); c.arc(f.x,f.y,f.r*(1+f.t*1.4),0,TAU); c.stroke(); c.globalAlpha=1; }
      else if(f.k==='txt'){ c.globalAlpha=a; c.font='900 18px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=4; c.strokeStyle='#3a1a0a'; c.strokeText(f.txt,f.x,f.y-f.t*40); c.fillStyle=f.col; c.fillText(f.txt,f.x,f.y-f.t*40); c.globalAlpha=1; } }
    c.restore();
    // 左：水果進化表
    panel(c,30,118,150,322); c.fillStyle='#ffd23f'; c.font='900 14px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText('合成順序',105,136); window.ARCADE_UI.divider(c,46,164,150,'wood');
    FR.forEach((F,i)=>{ const col=i%2,row=Math.floor(i/2),x=72+col*66,y=170+row*47,s=Math.min(1,15/F.r); c.save(); c.globalAlpha=seen.has(i)||i<=L.maxT?1:.35; drawFruit(c,i,x,y+(i===8?4:0),F.r,0,s); c.restore(); c.fillStyle=seen.has(i)?'#fff':'#a8a0b8'; c.font='700 10px '+TC; c.fillText(F.n,x,y+23); });
    // 右：目標、分數、下一顆
    panel(c,620,74,152,216); c.textAlign='center'; c.fillStyle='#ffd23f'; c.font='900 14px '+TC; c.fillText(L.name,696,93,130); c.fillStyle='#fff'; c.font='700 12px '+TC; c.fillText(goalText(L),696,112,140);
    const [pa,pb]=progress(); if(L.goal.type==='score'){ window.ARCADE_UI.bar(c,636,123,120,12,pa/pb,'#7ad04a'); c.fillStyle='#cfd2e8'; c.font='700 11px '+TC; c.fillText(pa+' / '+pb,696,144); }
    else { const s=Math.min(1,20/FR[pb].r); drawFruit(c,pb,696,140,FR[pb].r,0,s); c.fillStyle=pa>=pb?'#86dc4f':'#cfd2e8'; c.font='700 11px '+TC; c.fillText(pa>=pb?'完成！':'目前最大：'+FR[pa].n,696,166); }
    window.ARCADE_UI.divider(c,636,756,172,'wood'); c.fillStyle='#fff'; c.font='900 24px '+TC; c.fillText(Wd.score,696,192); c.fillStyle='#cfd2e8'; c.font='700 11px '+TC; c.fillText('分數・已丟 '+drops+' 顆',696,210);
    c.fillStyle='rgba(0,0,0,.28)'; c.beginPath(); c.arc(696,262,20,0,TAU); c.fill(); c.strokeStyle='rgba(255,220,160,.3)'; c.lineWidth=1; c.stroke(); c.fillStyle='#ffd23f'; c.font='900 12px '+TC; c.fillText('下一顆',696,228); drawFruit(c,nxt,696,262,FR[nxt].r,0,Math.min(1,16/FR[nxt].r));
    if(overT>0&&!ended){ window.ARCADE_UI.chip(c,W/2-122,LINE-65,244,32,'red'); c.fillStyle='#fff'; c.font='900 15px '+TC; c.fillText('快滿出來了！ '+Math.max(0,2.6-overT).toFixed(1),W/2,LINE-49); }
    if(newT){ const a=Math.min(1,newT.time*4,(2-newT.time)*3); c.globalAlpha=a; window.ARCADE_UI.ribbon(c,W/2,188,240,56,'wood'); drawFruit(c,newT.t,W/2-84,216,FR[newT.t].r,0,Math.min(1,16/FR[newT.t].r)); c.globalAlpha=a; c.fillStyle='#ffd23f'; c.font='900 20px '+TC; c.fillText('合出「'+FR[newT.t].n+'」！',W/2+14,216); c.globalAlpha=1; }
    if(winT>=0){ window.ARCADE_UI.ribbon(c,W/2,198,300,68,'wood'); window.ARCADE_UI.text(c,'目標達成！',W/2,232,'900 30px '+TC,'#9ae86a'); }
    if(introT>0){ window.ARCADE_UI.ribbon(c,W/2,176,460,104,'wood'); window.ARCADE_UI.text(c,'第 '+(si+1)+' 關　'+L.name,W/2,210,'900 26px '+TC,'#ffd23f'); window.ARCADE_UI.divider(c,W/2-150,W/2+150,230,'wood'); c.fillStyle='#fff'; c.font='700 16px '+TC; c.fillText('目標：'+goalText(L)+(L.stones?'（石頭旁合成可以敲碎石頭）':''),W/2,252,420); }
    else if(drops===0&&!ended){ const tch=document.body.classList.contains('touch'); window.ARCADE_UI.chip(c,W/2-172,H-36,344,28,'wood'); c.fillStyle='#fff'; c.font='700 13px '+TC; c.fillText(tch?'手指左右拖，放開就丟下水果':'← → 移動，空白鍵丟下（也可以用滑鼠點）',W/2,H-21); } }
  return {update,draw,destroy(){ canvas.removeEventListener('pointerdown',pd); canvas.removeEventListener('pointermove',pm); window.removeEventListener('pointerup',pu); },_dbg:{L,Wd,drop,setX:x=>dropX=x,get cur(){ return cur; },get drops(){ return drops; },get ended(){ return ended; },get overT(){ return overT; }}};
}
function panel(c,x,y,w,h){ window.ARCADE_UI.panel(c,x,y,w,h,'wood'); }
function drawHand(c,x,y,t){ // 戴手套的手抓著水果
  c.save(); c.translate(x,y+Math.sin(t*3)*1.5); const g=c.createLinearGradient(-14,-30,14,0); g.addColorStop(0,'#fff4e4'); g.addColorStop(1,'#e8c8a8'); c.fillStyle=g; c.strokeStyle='#8a6448'; c.lineWidth=1.4; rr(c,-9,-40,18,26,6); c.fill(); c.stroke(); c.fillStyle='#2a8ad8'; rr(c,-11,-46,22,10,4); c.fill(); for(let i=-1;i<=1;i++){ c.fillStyle='#f4dcc0'; rr(c,i*7-3,-16,6,12,3); c.fill(); c.stroke(); } c.restore(); }

function stageShow(c,w,h,si,t){ const L=levelOf(si),R=mul(L.seed+1),Wd=World(L,mul(L.seed)); c.save(); c.scale(w/W,h/H); c.drawImage(sceneBg(L.p),0,0,W,H); crateBack(c,Wd.bx0,Wd.bx1,L.place.tm==='night');
  const fill=[]; let y=FLOOR; for(let row=0;row<4;row++){ let x=Wd.bx0+6; while(x<Wd.bx1-20){ const k=Math.floor(R()*Math.min(9,4+row*1.5+L.k*3)); const r=FR[k].r; if(x+2*r>Wd.bx1) break; fill.push([k,x+r,y-r-Math.abs(Math.sin(x))*4,r]); x+=2*r-2; } y-=60; if(y<LINE+80) break; }
  for(const b of Wd.B) drawStone(c,b.x,b.y,b.r,b.a,false); for(const [k,x,yy,r] of fill) drawFruit(c,k,x,yy+Math.sin(t*2+x)*.6,r,Math.sin(x)*.4,1);
  const fk=Math.floor(t*.7)%5,fy=DROPY+((t*160)%260); drawFruit(c,fk,W/2+Math.sin(t)*60,Math.min(fy,LINE+20),FR[fk].r,t,1); crateFront(c,Wd.bx0,Wd.bx1,L.place.tm==='night');
  window.ARCADE_UI.ribbon(c,W/2,60,470,44,'wood'); c.fillStyle='#ffd23f'; c.font='900 19px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(L.name+'：'+goalText(L),W/2,82,430); c.restore(); }
function thumb(c,w,h,t){ stageShow(c,w,h,6,t); c.save(); c.scale(w/W,h/H); c.font='900 60px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=12; c.strokeStyle='#6a1a0a'; c.strokeText('水果疊疊合',W/2,210); c.fillStyle='#fff4d8'; c.fillText('水果疊疊合',W/2,210); c.restore(); }

(window.ARCADE_GAMES=window.ARCADE_GAMES||{}).fruit={
  name:'水果疊疊合',tag:'FRUIT STACK MERGE',color:'#ff7a4a',
  desc:'在水果攤的木箱裡丟水果，兩顆一樣的碰在一起就會合成更大的一顆，從櫻桃一路合到大西瓜！10 個水果攤共 200 關，後面箱子變窄，還有石頭擋路。',
  goal:'在水果堆過紅線前達成目標（拿到分數或合出指定的水果）就過關，丟越少顆星星越多。',
  stages:Array.from({length:LV},(_,i)=>levelOf(i).name),stars:Array.from({length:LV},(_,i)=>levelOf(i).stars),
  stageGoal:i=>{ const L=levelOf(i); return L.name+'：'+goalText(L)+'。'+(L.stones?'箱子裡有 '+L.stones+' 顆石頭，在旁邊合成兩次就能敲碎。':'')+(L.par?'丟 '+L.par+' 顆以內過關拿三星。':''); },
  stageLocked:i=>i>0&&getRec(i-1)==null,stageBest:i=>{ const v=getRec(i); return v?'★'.repeat(v)+'☆'.repeat(3-v):''; },
  hubBest:()=>{ let n=0; for(let i=0;i<LV;i++) if(getRec(i)!=null) n++; return n?'過關 <b>'+n+' / '+LV+'</b>':'尚無紀錄'; },
  help:[['← →','移動手上的水果（也可以用滑鼠）'],['空白鍵','丟下去（滑鼠點一下也可以）'],['小提醒','一樣的水果碰在一起就會合成，別讓水果超過紅線']],
  touchHelp:[['手指左右拖','移動手上的水果'],['放開','丟下去；一樣的水果碰在一起就會合成']],
  touch:{left:[{l:'◀',c:'ArrowLeft'},{l:'▶',c:'ArrowRight'}],right:[{l:'丟下',c:'Space',act:true}]},
  best:{label:'過關',fmt:v=>v+' 關',lower:false},
  stageShow,thumb,create,_sim:{levelOf,World,FR,mul}};
})();
