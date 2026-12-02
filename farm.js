// 微風農場日記：點田地播種、澆水、收成，收成的東西放進出貨箱，晚上睡覺時自動賣掉。後面的關卡會有雞和牛，每天餵一次就會生蛋、產牛奶。
// 沒澆水（下雨天會自動澆）作物那天就不會長大。10 座農場各 20 關共 200 關，每關在限定天數內達成目標（賺錢、收成指定作物、收集蛋或牛奶）。
(function(){
'use strict';
const W=800,H=480,TC='"Noto Sans TC","Microsoft JhengHei",sans-serif',TAU=Math.PI*2,LV=200,PW=56,PH=46,GX=40,GY=118;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,u)=>a+(b-a)*u;
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function mul(seed){ let a=seed>>>0||1; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const LS=(k,v)=>{ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } };
const mkCv=(w,h)=>{ if(typeof document==='undefined') return null; const e=document.createElement('canvas'); e.width=w; e.height=h; return e; };
function shade(hex,a){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; const f=v=>Math.round(a<0?v*(1+a):v+(255-v)*a); return 'rgb('+f(r)+','+f(g)+','+f(b)+')'; }

/* ---------- 作物、農場 ---------- */
// 名字、要長幾天、種子價、賣價、果實顏色、從第幾關開始有
const CROPS=[['白蘿蔔',2,8,20,'#f4f4f0',0],['番茄',3,14,40,'#e8382a',4],['玉米',4,20,64,'#ffd23f',14],['草莓',3,24,62,'#ff3a5a',30],['南瓜',5,30,110,'#ff8a1a',55],['西瓜',6,40,160,'#2e8a2a',90]].map((a,id)=>({id,n:a[0],d:a[1],cost:a[2],sell:a[3],col:a[4],from:a[5]}));
const EGG=25,MILK=55,FEEDC=4,FEEDW=10;
const AREAS=[
  {n:'小溪農場',g:['#8ad060','#76bc4e'],tree:'#4a9a3a',bloom:null,water:'creek'},
  {n:'山坡農場',g:['#9ad468','#84c050'],tree:'#3a8a3a',bloom:null,water:'none',hill:1},
  {n:'櫻花農場',g:['#96d070','#80bc58'],tree:'#ffb0c8',bloom:'#ffd0e0',water:'pond'},
  {n:'向日葵農場',g:['#a8d860','#92c448'],tree:'#4a9a3a',bloom:'#ffd23f',water:'none',sun:1},
  {n:'湖畔農場',g:['#8acc68','#74b852'],tree:'#3a8a4a',bloom:null,water:'lake'},
  {n:'楓葉農場',g:['#b8c868','#a4b450'],tree:'#e8682a',bloom:'#ffb04a',water:'creek'},
  {n:'海風農場',g:['#a0d070','#8abc5a'],tree:'#3aa04a',bloom:null,water:'sea'},
  {n:'風車農場',g:['#9cd468','#86c052'],tree:'#4a9a3a',bloom:'#b88aff',water:'pond',mill:1},
  {n:'雪景溫室',g:['#e8f2f8','#d4e4ee'],tree:'#5a8a6a',bloom:null,water:'none',snow:1},
  {n:'彩虹大牧場',g:['#92d468','#7cc052'],tree:'#3a9a4a',bloom:'#ff8ac8',water:'lake',mill:1}];
function levelOf(i){ const a=Math.floor(i/20),j=i%20,k=i/(LV-1),R=mul(i*313+7),EZ=Math.max(0,1-i/30);
  const cols=clamp(4+Math.floor(k*4.6),4,8),rows=i<10?3:4,crops=CROPS.filter(c=>c.from<=i),chick=i>=20?Math.min(6,2+Math.floor((i-20)/30)):0,cow=i>=60?Math.min(3,1+Math.floor((i-60)/50)):0;
  const types=['money','crop']; if(chick) types.push('egg'); if(cow) types.push('milk'); const type=i<2?'crop':types[(i+j)%types.length];
  const days=type==='egg'||type==='milk'?6+(j%3):5+Math.round(k*4)+(j%3);
  // 用簡單估算決定目標：一塊田一天大約能賺多少
  const best=crops.reduce((b,c)=>(c.sell-c.cost)/c.d>(b.sell-b.cost)/b.d?c:b,crops[0]),plots=cols*rows,eff=lerp(.42,.78,Math.pow(k,.7))*(1-EZ*.2);
  let goal; if(type==='money'){ const est=plots*(best.sell-best.cost)/best.d*Math.max(0,days-best.d+1)*.9+chick*EGG*(days-1)+cow*MILK*(days-1); goal={type,v:Math.max(60,Math.round(est*eff/10)*10)}; }
  else if(type==='crop'){ const c=crops[Math.floor(R()*crops.length)],cycles=Math.max(1,Math.floor((days)/c.d)); goal={type,c:c.id,v:Math.max(3,Math.round(plots*cycles*eff*.8))}; }
  else if(type==='egg') goal={type,v:Math.max(3,Math.round(chick*(days-1)*lerp(.6,.95,k)))};
  else goal={type,v:Math.max(2,Math.round(cow*(days-1)*lerp(.6,.95,k)))};
  return {i,a,j,k,A:AREAS[a],cols,rows,crops,chick,cow,days,goal,money:Math.round(60+plots*best.cost*.6),rain:AREAS[a].snow?0:.22,seed:i*977+5,name:AREAS[a].n+' '+(j+1),stars:Math.min(5,1+Math.floor(i/40))}; }
function goalText(L){ const g=L.goal; return g.type==='money'?L.days+' 天內賣到 '+g.v+' 元':g.type==='crop'?L.days+' 天內收成 '+g.v+' 個'+CROPS[g.c].n:g.type==='egg'?L.days+' 天內收集 '+g.v+' 顆蛋':L.days+' 天內收集 '+g.v+' 瓶牛奶'; }
const recKey=i=>'arcade.farm.s.'+i,getRec=i=>{ const v=LS(recKey(i)); return v==null?null:+v; };

/* ---------- 規則（電腦測試也用這段） ---------- */
function Farm(L,R){ const F={day:1,money:L.money,sold:0,bin:[],plots:[],cnt:{egg:0,milk:0},crop:{},fed:false,eggs:0,milks:0,rain:false,log:[]};
  for(let r=0;r<L.rows;r++) for(let q=0;q<L.cols;q++) F.plots.push({r,q,c:-1,g:0,w:false});
  F.plant=(p,ci)=>{ const C=CROPS[ci]; if(p.c>=0||F.money<C.cost) return false; F.money-=C.cost; p.c=ci; p.g=0; p.w=F.rain; return true; };
  F.water=p=>{ if(p.c<0||p.w||p.g>=CROPS[p.c].d) return false; p.w=true; return true; };
  F.harvest=p=>{ if(p.c<0||p.g<CROPS[p.c].d) return false; const C=CROPS[p.c]; F.bin.push(C.sell); F.crop[p.c]=(F.crop[p.c]||0)+1; p.c=-1; p.g=0; p.w=false; return C; };
  F.kind=p=>p.c<0?'plant':p.g>=CROPS[p.c].d?'harvest':!p.w?'water':null;
  F.pen=()=>{ let got=0; if(F.eggs||F.milks){ F.cnt.egg+=F.eggs; F.cnt.milk+=F.milks; for(let i=0;i<F.eggs;i++) F.bin.push(EGG); for(let i=0;i<F.milks;i++) F.bin.push(MILK); got=F.eggs+F.milks; F.eggs=F.milks=0; } let fed=false; const cost=L.chick*FEEDC+L.cow*FEEDW; if(!F.fed&&(L.chick||L.cow)&&F.money>=cost){ F.money-=cost; F.fed=true; fed=true; } return {got,fed}; };
  F.sleep=()=>{ const sale=F.bin.reduce((a,b)=>a+b,0); F.money+=sale; F.sold+=sale; F.bin=[]; for(const p of F.plots){ if(p.c>=0&&p.w&&p.g<CROPS[p.c].d) p.g++; p.w=false; } if(F.fed){ F.eggs+=L.chick; F.milks+=L.cow; } F.fed=false; F.day++; F.rain=R()<L.rain; if(F.rain) for(const p of F.plots) if(p.c>=0&&p.g<CROPS[p.c].d) p.w=true; return sale; };
  F.prog=()=>{ const g=L.goal; return g.type==='money'?[F.sold+F.bin.reduce((a,b)=>a+b,0),g.v]:g.type==='crop'?[F.crop[g.c]||0,g.v]:g.type==='egg'?[F.cnt.egg,g.v]:[F.cnt.milk,g.v]; };
  F.done=()=>{ const [a,b]=F.prog(); return a>=b; };
  return F; }

/* ---------- 畫圖 ---------- */
const BG={};
function farmBg(a,L){ const key=a+':'+L.cols+':'+L.rows+':'+(L.chick?1:0)+(L.cow?1:0); if(BG[key]) return BG[key]; const A=AREAS[a],e=mkCv(W*2,H*2); if(!e) return null; const c=e.getContext('2d'); c.scale(2,2); const R=mul(a*59+11);
  c.fillStyle=A.g[0]; c.fillRect(0,0,W,H);
  for(let i=0;i<40;i++){ const x=R()*W,y=R()*H,r=30+R()*60,g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,A.g[1]); g.addColorStop(1,A.g[1]+'00'); c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); }
  c.strokeStyle=A.snow?'rgba(170,200,220,.5)':shade(A.g[1],-.25); c.lineWidth=1.2; for(let i=0;i<700;i++){ const x=R()*W,y=R()*H; c.beginPath(); c.moveTo(x,y); c.lineTo(x-1+R()*2,y-3-R()*3); c.stroke(); }
  if(A.bloom) for(let i=0;i<60;i++){ const x=R()*W,y=R()*H; c.fillStyle=A.bloom; c.beginPath(); c.arc(x,y,2,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(x,y,.8,0,TAU); c.fill(); }
  // 水
  if(A.water==='creek'){ c.strokeStyle='#5ab8e8'; c.lineWidth=26; c.lineCap='round'; c.beginPath(); c.moveTo(-20,H-30); c.bezierCurveTo(200,H-70,320,H+10,560,H-20); c.stroke(); c.strokeStyle='rgba(255,255,255,.4)'; c.lineWidth=2; c.stroke(); }
  if(A.water==='pond'||A.water==='lake'){ const px=A.water==='lake'?120:90,py=H-50,rw=A.water==='lake'?150:80; const g=c.createRadialGradient(px,py,4,px,py,rw); g.addColorStop(0,'#7ad0ff'); g.addColorStop(1,'#3a8ac8'); c.fillStyle='#a8865a'; c.beginPath(); c.ellipse(px,py,rw+6,34+6,0,0,TAU); c.fill(); c.fillStyle=g; c.beginPath(); c.ellipse(px,py,rw,34,0,0,TAU); c.fill(); c.fillStyle='#4aa04a'; for(let i=0;i<3;i++){ c.beginPath(); c.ellipse(px-rw*.5+i*rw*.4,py-6+i*5,9,5,0,0,TAU); c.fill(); } }
  if(A.water==='sea'){ const g=c.createLinearGradient(0,H-50,0,H); g.addColorStop(0,'#f2e0b0'); g.addColorStop(.3,'#5ac0e8'); g.addColorStop(1,'#2a7ac0'); c.fillStyle=g; c.fillRect(0,H-50,W,50); }
  // 圍籬
  const fx0=GX-14,fy0=GY-14,fw=L.cols*PW+28,fh=L.rows*PH+28; c.fillStyle='rgba(0,0,0,.12)'; rr(c,fx0+4,fy0+6,fw,fh,8); c.fill();
  const g2=c.createLinearGradient(0,fy0,0,fy0+fh); g2.addColorStop(0,'#8a6440'); g2.addColorStop(1,'#6a4a2c'); c.fillStyle=g2; rr(c,fx0,fy0,fw,fh,8); c.fill();
  c.strokeStyle='#e8d8b8'; c.lineWidth=3; for(const [x0,y0,x1,y1] of [[fx0,fy0-6,fx0+fw,fy0-6],[fx0,fy0+fh+6,fx0+fw,fy0+fh+6]]){ c.beginPath(); c.moveTo(x0,y0); c.lineTo(x1,y1); c.stroke(); for(let x=x0;x<=x1;x+=24){ c.fillStyle='#f4ead4'; c.fillRect(x-2,y0-8,5,14); } }
  // 石板小路、水井、稻草人
  { const R2=mul(a*3+1); for(let i=0;i<18;i++){ const u=i/17,x=lerp(690,GX+L.cols*PW+24,u)+Math.sin(u*5)*18,y=lerp(196,GY+L.rows*PH/2+10,u)+Math.sin(u*3)*30; c.fillStyle='rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(x+1,y+2,11,6,0,0,TAU); c.fill(); c.fillStyle=A.snow?'#c8ccd4':'#d8ccb4'; c.beginPath(); c.ellipse(x,y,10+R2()*3,6,R2()*.5,0,TAU); c.fill(); c.strokeStyle='rgba(120,100,70,.4)'; c.lineWidth=1; c.stroke(); } }
  { const wx=GX+L.cols*PW+70,wy=GY+L.rows*PH+48; if(wx<520){ c.fillStyle='rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(wx+3,wy+4,24,7,0,0,TAU); c.fill(); const g3=c.createLinearGradient(wx-20,0,wx+20,0); g3.addColorStop(0,'#9a9a9a'); g3.addColorStop(.5,'#d8d8d0'); g3.addColorStop(1,'#8a8a8a'); c.fillStyle=g3; c.fillRect(wx-20,wy-22,40,24); c.strokeStyle='#5a5a5a'; c.lineWidth=1; for(let q=0;q<3;q++){ c.beginPath(); c.moveTo(wx-20,wy-22+q*8); c.lineTo(wx+20,wy-22+q*8); c.stroke(); } c.fillStyle='#2a4a6a'; c.beginPath(); c.ellipse(wx,wy-22,18,5,0,0,TAU); c.fill(); c.fillStyle='#6a4a2a'; c.fillRect(wx-22,wy-58,4,38); c.fillRect(wx+18,wy-58,4,38); c.fillStyle='#b84a3a'; c.beginPath(); c.moveTo(wx-28,wy-54); c.lineTo(wx,wy-72); c.lineTo(wx+28,wy-54); c.closePath(); c.fill(); c.fillStyle='#8a6a4a'; c.fillRect(wx-4,wy-40,8,10); } }
  { const sx=GX+L.cols*PW+40,sy=GY-6; if(sx<520){ c.strokeStyle='#7a5a30'; c.lineWidth=4; c.beginPath(); c.moveTo(sx,sy+40); c.lineTo(sx,sy-10); c.moveTo(sx-20,sy+6); c.lineTo(sx+20,sy+6); c.stroke(); c.fillStyle='#4a7ad8'; rr(c,sx-10,sy,20,22,4); c.fill(); c.fillStyle='#f4dcb0'; c.beginPath(); c.arc(sx,sy-8,9,0,TAU); c.fill(); c.fillStyle='#e8c060'; c.beginPath(); c.ellipse(sx,sy-14,15,4,0,0,TAU); c.fill(); c.beginPath(); c.ellipse(sx,sy-17,8,6,0,Math.PI,0); c.fill(); c.fillStyle='#2a1a1a'; c.fillRect(sx-4,sy-9,2,2); c.fillRect(sx+2,sy-9,2,2); c.fillStyle='#e8c060'; for(const s2 of [-1,1]){ c.beginPath(); c.moveTo(sx+s2*20,sy+6); c.lineTo(sx+s2*26,sy+2); c.lineTo(sx+s2*26,sy+10); c.fill(); } } }
  // 房子
  const hx=600,hy=40; c.fillStyle='rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(hx+90,hy+150,110,16,0,0,TAU); c.fill(); let g=c.createLinearGradient(hx,0,hx+180,0); g.addColorStop(0,'#fff4e0'); g.addColorStop(1,'#e8d4b0'); c.fillStyle=g; c.fillRect(hx+14,hy+60,152,88); c.strokeStyle='#8a6a4a'; c.lineWidth=2; c.strokeRect(hx+14,hy+60,152,88);
  c.fillStyle='#c84a3a'; c.beginPath(); c.moveTo(hx,hy+66); c.lineTo(hx+90,hy+6); c.lineTo(hx+180,hy+66); c.closePath(); c.fill(); c.strokeStyle='#7a2a20'; c.stroke(); c.strokeStyle='rgba(0,0,0,.18)'; c.lineWidth=1.5; for(let q=1;q<6;q++){ c.beginPath(); c.moveTo(hx+q*15,hy+66-q*10+4); c.lineTo(hx+180-q*15,hy+66-q*10+4); c.stroke(); }
  if(A.snow){ c.fillStyle='#fff'; c.beginPath(); c.moveTo(hx+4,hy+62); c.lineTo(hx+90,hy+4); c.lineTo(hx+176,hy+62); c.lineTo(hx+150,hy+48); c.lineTo(hx+90,hy+16); c.lineTo(hx+30,hy+48); c.closePath(); c.fill(); }
  c.fillStyle='#8a5a3a'; c.fillRect(hx+130,hy+8,16,34); c.fillStyle='#6a3a20'; rr(c,hx+76,hy+100,30,48,4); c.fill(); c.fillStyle='#ffd23f'; c.beginPath(); c.arc(hx+100,hy+126,2.4,0,TAU); c.fill();
  for(const wx of [hx+30,hx+124]){ c.fillStyle='#ffeaa0'; c.fillRect(wx,hy+86,30,26); c.strokeStyle='#5a3a20'; c.lineWidth=2.5; c.strokeRect(wx,hy+86,30,26); c.beginPath(); c.moveTo(wx+15,hy+86); c.lineTo(wx+15,hy+112); c.moveTo(wx,hy+99); c.lineTo(wx+30,hy+99); c.stroke(); c.fillStyle='#e84a6a'; for(let q=0;q<4;q++){ c.beginPath(); c.arc(wx+4+q*7,hy+114,3,0,TAU); c.fill(); } c.fillStyle='#4a8a3a'; c.fillRect(wx-2,hy+114,34,5); }
  // 出貨箱
  c.fillStyle='rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(570,212,26,6,0,0,TAU); c.fill(); g=c.createLinearGradient(0,180,0,212); g.addColorStop(0,'#c8904a'); g.addColorStop(1,'#8a5a2a'); c.fillStyle=g; rr(c,546,180,48,32,4); c.fill(); c.strokeStyle='#5a3a1a'; c.lineWidth=2; c.stroke(); c.beginPath(); c.moveTo(546,192); c.lineTo(594,192); c.stroke(); c.fillStyle='#fff'; c.font='800 9px '+TC; c.textAlign='center'; c.fillText('出貨箱',570,205);
  // 動物圍欄
  if(L.chick||L.cow){ const px=540,py=262,pw=240,ph=150; g=c.createLinearGradient(0,py,0,py+ph); g.addColorStop(0,A.snow?'#e4d8c8':'#c8b078'); g.addColorStop(1,A.snow?'#d0c4b0':'#b09860'); c.fillStyle=g; rr(c,px,py,pw,ph,10); c.fill(); for(let i=0;i<60;i++){ c.strokeStyle='rgba(230,200,100,.6)'; c.lineWidth=1; const x=px+R()*pw,y=py+R()*ph; c.beginPath(); c.moveTo(x,y); c.lineTo(x+4,y-2); c.stroke(); }
    c.strokeStyle='#f4ead4'; c.lineWidth=3; c.strokeRect(px,py,pw,ph); for(let x=px;x<=px+pw;x+=24){ c.fillStyle='#fff8e8'; c.fillRect(x-2,py-6,5,12); c.fillRect(x-2,py+ph-6,5,12); }
    // 小雞舍
    c.fillStyle='#d8584a'; c.beginPath(); c.moveTo(px+pw-70,py+40); c.lineTo(px+pw-40,py+12); c.lineTo(px+pw-10,py+40); c.fill(); c.fillStyle='#f4e0c0'; c.fillRect(px+pw-64,py+40,48,36); c.fillStyle='#4a2a1a'; c.beginPath(); c.arc(px+pw-40,py+66,10,Math.PI,0); c.fillRect(px+pw-50,py+66,20,10); c.fill();
    // 飼料槽
    c.fillStyle='#8a5a2a'; rr(c,px+14,py+ph-34,70,20,5); c.fill(); c.fillStyle='#e8c060'; rr(c,px+18,py+ph-32,62,8,3); c.fill(); }
  // 樹
  const trees=[[780,250],[30,60],[540,450],[780,450],[20,440],[500,30],[760,20]]; for(const [x,y] of trees){ if(L.chick&&x>530&&y>240&&y<430) continue; c.fillStyle='rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x+6,y+4,26,8,0,0,TAU); c.fill(); c.fillStyle='#7a4a24'; c.fillRect(x-5,y-22,10,26); const tg=c.createRadialGradient(x-8,y-48,4,x,y-40,32); tg.addColorStop(0,shade(A.tree,.35)); tg.addColorStop(1,shade(A.tree,-.25)); c.fillStyle=tg; for(const [ox,oy,r] of [[-14,-34,17],[14,-36,17],[0,-52,20],[0,-28,16]]){ c.beginPath(); c.arc(x+ox,y+oy,r,0,TAU); c.fill(); } if(A.snow){ c.fillStyle='#fff'; c.beginPath(); c.arc(x,y-64,12,Math.PI,0); c.fill(); c.beginPath(); c.arc(x-16,y-46,8,Math.PI,0); c.fill(); } }
  if(A.sun) for(let i=0;i<7;i++){ const x=20+i*16,y=H-20; c.strokeStyle='#3a8a2a'; c.lineWidth=3; c.beginPath(); c.moveTo(x,y); c.lineTo(x,y-36); c.stroke(); c.fillStyle='#ffd23f'; for(let q=0;q<10;q++){ c.beginPath(); c.ellipse(x+Math.cos(q*.63)*7,y-40+Math.sin(q*.63)*7,4,2,q*.63,0,TAU); c.fill(); } c.fillStyle='#6a3a1a'; c.beginPath(); c.arc(x,y-40,4.5,0,TAU); c.fill(); }
  const vg=c.createRadialGradient(W/2,H/2,260,W/2,H/2,560); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.22)'); c.fillStyle=vg; c.fillRect(0,0,W,H);
  return BG[key]=e; }
function drawPlot(c,x,y,p,t,hl,snow){ const wet=p.w; const g=c.createLinearGradient(0,y,0,y+PH); g.addColorStop(0,wet?'#5a3a22':'#9a6a40'); g.addColorStop(1,wet?'#3e2816':'#7a5030'); c.fillStyle=g; rr(c,x+2,y+2,PW-4,PH-4,6); c.fill(); c.strokeStyle=wet?'rgba(20,10,0,.4)':'rgba(60,30,10,.35)'; c.lineWidth=1.5; for(let q=1;q<4;q++){ c.beginPath(); c.moveTo(x+6,y+q*PH/4); c.quadraticCurveTo(x+PW/2,y+q*PH/4+2,x+PW-6,y+q*PH/4); c.stroke(); } if(wet){ c.fillStyle='rgba(120,180,255,.18)'; rr(c,x+2,y+2,PW-4,PH-4,6); c.fill(); }
  if(hl){ c.strokeStyle='rgba(255,255,255,'+(.6+.3*Math.sin(t*6))+')'; c.lineWidth=2.5; rr(c,x+2,y+2,PW-4,PH-4,6); c.stroke(); }
  if(p.c>=0) drawCrop(c,x+PW/2,y+PH-8,p.c,p.g/CROPS[p.c].d,t); }
function drawCrop(c,x,y,ci,u,t){ const C=CROPS[ci],sw=Math.sin(t*2+x*.1)*1.5; c.save(); c.translate(x,y); const leaf=(lx,ly,a,L2,col)=>{ c.save(); c.translate(lx,ly); c.rotate(a); c.fillStyle=col||'#4ab03a'; c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(L2*.5,-L2*.4,L2,0); c.quadraticCurveTo(L2*.5,L2*.4,0,0); c.fill(); c.restore(); };
  if(u<.34){ c.strokeStyle='#5ab03a'; c.lineWidth=2; c.beginPath(); c.moveTo(0,0); c.lineTo(sw*.3,-6); c.stroke(); leaf(sw*.3,-6,-2.4,7); leaf(sw*.3,-6,-.7,7); c.restore(); return; }
  const ripe=u>=1,big=u<.67?.6:1;
  if(ci===0){ if(ripe){ c.fillStyle='#fff'; c.beginPath(); c.ellipse(0,-4,7,9,0,0,TAU); c.fill(); c.strokeStyle='#c8c8c0'; c.lineWidth=1; c.stroke(); } for(let q=-2;q<=2;q++) leaf(0,-10*big,-Math.PI/2+q*.35+sw*.03,14*big,'#4ab03a'); }
  else if(ci===1||ci===3){ c.strokeStyle='#3a8a2a'; c.lineWidth=2; c.beginPath(); c.moveTo(0,0); c.lineTo(sw*.5,-22*big); c.stroke(); for(let q=0;q<4;q++) leaf(sw*.4,-6-q*5*big,q%2?-.5:-2.6,10*big,'#4aa83a'); if(ripe||u>.67) for(const [fx,fy] of [[-7,-10],[6,-16],[-4,-22]]){ c.fillStyle=ripe?C.col:'#8ad05a'; c.beginPath(); if(ci===3){ c.moveTo(fx,fy+5); c.quadraticCurveTo(fx-5,fy,fx,fy-4); c.quadraticCurveTo(fx+5,fy,fx,fy+5); } else c.arc(fx,fy,4.5,0,TAU); c.fill(); c.fillStyle='rgba(255,255,255,.5)'; c.beginPath(); c.arc(fx-1.4,fy-1.6,1.3,0,TAU); c.fill(); } }
  else if(ci===2){ c.strokeStyle='#4a9a2a'; c.lineWidth=3; c.beginPath(); c.moveTo(0,0); c.lineTo(sw*.6,-34*big); c.stroke(); for(let q=0;q<4;q++) leaf(sw*.4,-8-q*7*big,q%2?-.4:-2.7,14*big,'#5ab03a'); if(u>.67){ c.fillStyle=ripe?'#ffd23f':'#c8e08a'; c.beginPath(); c.ellipse(6,-20,4,9,.3,0,TAU); c.fill(); c.fillStyle='#8ac04a'; c.beginPath(); c.moveTo(3,-12); c.quadraticCurveTo(10,-20,8,-30); c.quadraticCurveTo(4,-22,3,-12); c.fill(); if(ripe){ c.strokeStyle='#c8a050'; c.lineWidth=1; c.beginPath(); c.moveTo(8,-29); c.lineTo(11,-34); c.stroke(); } } }
  else { const r=ci===4?(ripe?12:8*big):(ripe?13:8*big); c.strokeStyle='#3a8a2a'; c.lineWidth=2; c.beginPath(); c.moveTo(-18,-2); c.quadraticCurveTo(-4,-8,14,-2); c.stroke(); leaf(-14,-3,-2,10,'#4aa83a'); leaf(10,-3,-.9,10,'#4aa83a'); leaf(-2,-6,-1.6,12,'#5ab03a'); if(u>.67){ const g=c.createRadialGradient(-r*.3,-r-3,1,0,-r+2,r); if(ci===4){ g.addColorStop(0,ripe?'#ffc070':'#c8e08a'); g.addColorStop(1,ripe?'#e8701a':'#7ab04a'); } else { g.addColorStop(0,'#8ad05a'); g.addColorStop(1,'#1e6a1e'); } c.fillStyle=g; c.beginPath(); c.ellipse(0,-r+2,r*1.15,r,0,0,TAU); c.fill(); c.strokeStyle=ci===4?'rgba(150,60,0,.4)':'#0e4a12'; c.lineWidth=ci===4?1.2:2; for(let q=-1;q<=1;q++){ c.beginPath(); c.ellipse(q*r*.5,-r+2,r*.25,r*.95,0,0,TAU); c.stroke(); } if(ci===4){ c.fillStyle='#5a3a1a'; c.fillRect(-1.5,-r*2,3,5); } } }
  if(ripe){ c.fillStyle='rgba(255,255,200,'+(.5+.5*Math.sin(t*5+x))+')'; c.beginPath(); c.arc(14,-28,2,0,TAU); c.fill(); c.beginPath(); c.arc(-12,-24,1.4,0,TAU); c.fill(); }
  c.restore(); }
function drawFarmer(c,x,y,t,mv,face,act,look){ look=look||{}; const shirt=look.shirt||'#e8584a',bob=mv?Math.abs(Math.sin(t*10))*2.5:Math.sin(t*2.5)*.8,st=mv?Math.sin(t*10):0; c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0,2,13,4,0,0,TAU); c.fill(); c.translate(0,-bob); c.scale(face,1);
  for(const s of [-1,1]){ c.fillStyle='#6a4a2a'; c.beginPath(); c.ellipse(s*4+st*s*2.5,-2,4.5,3,0,0,TAU); c.fill(); }
  c.fillStyle='#3a6ab8'; rr(c,-8,-20,16,16,5); c.fill(); c.fillStyle=shirt; rr(c,-8,-24,16,10,4); c.fill(); c.strokeStyle='#2a2040'; c.lineWidth=1.2; rr(c,-8,-24,16,20,5); c.stroke(); c.fillStyle='#ffd23f'; c.fillRect(-6,-16,2.5,2.5); c.fillRect(3.5,-16,2.5,2.5);
  // 手上工具
  c.save(); c.translate(9,-15); c.rotate(act==='water'?.9+Math.sin(t*8)*.1:act==='harvest'?-.4:-.2); if(act==='water'){ c.fillStyle='#5ab0e8'; rr(c,-2,-6,14,10,3); c.fill(); c.strokeStyle='#2a6aa8'; c.stroke(); c.fillRect(10,-4,6,2); c.fillStyle='rgba(120,200,255,.8)'; for(let q=0;q<3;q++){ c.beginPath(); c.arc(18+q*2,2+((t*60+q*5)%12),1.4,0,TAU); c.fill(); } } else if(act==='plant'){ c.fillStyle='#d8b070'; rr(c,-2,-6,10,12,2); c.fill(); c.fillStyle='#4aa83a'; c.fillRect(0,-3,6,3); } c.restore();
  c.fillStyle='#ffd8b8'; c.beginPath(); c.arc(9,-14,3,0,TAU); c.fill();
  const hy=-34; c.fillStyle='#ffe0c8'; c.beginPath(); c.arc(0,hy,13,0,TAU); c.fill(); c.strokeStyle='#3a2420'; c.lineWidth=1.4; c.stroke(); c.fillStyle=look.hair||'#5a3a1a'; c.beginPath(); c.arc(0,hy-2,13,Math.PI*1.05,Math.PI*1.95); c.fill();
  // 草帽
  c.fillStyle='#f0d080'; c.beginPath(); c.ellipse(0,hy-9,20,6,0,0,TAU); c.fill(); c.strokeStyle='#a88a40'; c.lineWidth=1.2; c.stroke(); c.beginPath(); c.ellipse(0,hy-13,11,8,0,Math.PI,0); c.fill(); c.stroke(); c.fillStyle='#e84a4a'; c.fillRect(-11,hy-13,22,3);
  const blink=(t%3.6)>3.45; for(const s of [-1,1]){ const ex=s*4.8+2,ey=hy+1; if(blink){ c.strokeStyle='#2a1a1a'; c.lineWidth=1.6; c.beginPath(); c.moveTo(ex-2.5,ey); c.lineTo(ex+2.5,ey); c.stroke(); } else { c.fillStyle='#2a1a1a'; c.beginPath(); c.ellipse(ex,ey,2.4,3.1,0,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(ex+.8,ey-1.2,1,0,TAU); c.fill(); } }
  c.fillStyle='rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(-5,hy+6,2.8,1.7,0,0,TAU); c.ellipse(9.5,hy+6,2.8,1.7,0,0,TAU); c.fill(); c.strokeStyle='#5a2a2a'; c.lineWidth=1.1; c.beginPath(); c.arc(.8,hy+6.5,1.4,.2,Math.PI-.2); c.arc(3.6,hy+6.5,1.4,.2,Math.PI-.2); c.stroke(); c.restore(); }
function drawChick(c,x,y,t,i,fed){ const hop=Math.abs(Math.sin(t*4+i))*(fed?1:3),face=Math.sin(t*.5+i*2)>0?1:-1; c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0,2,9,3,0,0,TAU); c.fill(); c.translate(0,-hop); c.scale(face,1); const g=c.createRadialGradient(-3,-10,1,0,-7,11); g.addColorStop(0,'#fff'); g.addColorStop(1,'#e8e0d0'); c.fillStyle=g; c.beginPath(); c.ellipse(0,-7,10,8,0,0,TAU); c.fill(); c.strokeStyle='#8a7a6a'; c.lineWidth=1; c.stroke(); c.beginPath(); c.arc(6,-14,5.5,0,TAU); c.fill(); c.stroke(); c.fillStyle='#e83a3a'; c.beginPath(); c.arc(6,-20,2.4,0,TAU); c.arc(8.5,-19,2,0,TAU); c.fill(); c.fillStyle='#ffb02a'; c.beginPath(); c.moveTo(11,-14); c.lineTo(15,-13); c.lineTo(11,-12); c.fill(); c.fillStyle='#1a1a1a'; c.beginPath(); c.arc(8,-15,1.2,0,TAU); c.fill(); c.fillStyle='#d8d0c0'; c.beginPath(); c.ellipse(-3,-7,5,3.5,-.3,0,TAU); c.fill(); c.strokeStyle='#ffb02a'; c.lineWidth=1.4; c.beginPath(); c.moveTo(-2,0); c.lineTo(-2,2); c.moveTo(2,0); c.lineTo(2,2); c.stroke(); c.restore(); }
function drawCow(c,x,y,t,i){ const face=Math.sin(t*.3+i*3)>0?1:-1,ch=Math.sin(t*3+i)*1; c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0,2,26,6,0,0,TAU); c.fill(); c.scale(face,1); c.fillStyle='#f4f0ea'; for(const lx of [-16,-8,8,16]){ c.fillRect(lx-2.5,-12,5,13); } c.fillStyle='#3a3030'; for(const lx of [-16,-8,8,16]) c.fillRect(lx-2.5,-1,5,3); const g=c.createRadialGradient(-6,-24,2,0,-18,26); g.addColorStop(0,'#ffffff'); g.addColorStop(1,'#e0dcd4'); c.fillStyle=g; c.beginPath(); c.ellipse(0,-19,22,12,0,0,TAU); c.fill(); c.strokeStyle='#6a6060'; c.lineWidth=1.2; c.stroke(); c.fillStyle='#2a2424'; c.beginPath(); c.ellipse(-8,-22,6,5,.3,0,TAU); c.ellipse(9,-16,5,4,0,0,TAU); c.fill(); c.fillStyle='#ffb0c0'; c.beginPath(); c.ellipse(-2,-9,5,3,0,0,TAU); c.fill();
  c.save(); c.translate(22,-24+ch); c.fillStyle='#f4f0ea'; c.beginPath(); c.ellipse(0,0,10,9,0,0,TAU); c.fill(); c.strokeStyle='#6a6060'; c.stroke(); c.fillStyle='#ffc8c8'; c.beginPath(); c.ellipse(5,4,6,4.5,0,0,TAU); c.fill(); c.fillStyle='#8a5a5a'; c.beginPath(); c.arc(3.5,4,1,0,TAU); c.arc(7,4,1,0,TAU); c.fill(); c.fillStyle='#1a1a1a'; c.beginPath(); c.arc(1,-3,1.6,0,TAU); c.fill(); c.fillStyle='#e8d8b0'; c.beginPath(); c.moveTo(-4,-8); c.lineTo(-6,-14); c.lineTo(-1,-9); c.fill(); c.fillStyle='#d8c8c0'; c.beginPath(); c.ellipse(-8,-4,5,2.5,-.5,0,TAU); c.fill(); c.restore(); c.strokeStyle='#6a6060'; c.lineWidth=2; c.beginPath(); c.moveTo(-22,-20); c.quadraticCurveTo(-28,-12+ch,-26,-4); c.stroke(); c.restore(); }
function drawItem(c,kind,x,y,s){ c.save(); c.translate(x,y); c.scale(s||1,s||1); if(kind==='egg'){ const g=c.createRadialGradient(-2,-3,1,0,0,8); g.addColorStop(0,'#fff'); g.addColorStop(1,'#f0dcc0'); c.fillStyle=g; c.beginPath(); c.ellipse(0,0,5.5,7,0,0,TAU); c.fill(); c.strokeStyle='#b8a080'; c.lineWidth=.8; c.stroke(); } else if(kind==='milk'){ c.fillStyle='#fff'; rr(c,-5,-8,10,16,3); c.fill(); c.strokeStyle='#8aa8c8'; c.lineWidth=1; c.stroke(); c.fillStyle='#5ab0e8'; c.fillRect(-5,-2,10,4); c.fillStyle='#e8e8e8'; c.fillRect(-3,-11,6,3); } else if(kind==='coin'){ const g=c.createRadialGradient(-2,-2,1,0,0,8); g.addColorStop(0,'#fff6b0'); g.addColorStop(1,'#e8a01a'); c.fillStyle=g; c.beginPath(); c.arc(0,0,7,0,TAU); c.fill(); c.strokeStyle='#8a5a00'; c.lineWidth=1.2; c.stroke(); c.fillStyle='#8a5a00'; c.font='900 8px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText('$',0,.5); } c.restore(); }

/* ---------- 遊戲 ---------- */
function create(env,opts){
  const si=clamp(opts.stage|0,0,LV-1),L=levelOf(si),SIM=!!opts.sim,cv=env.canvas2d(W,H),c=cv.ctx,canvas=cv.canvas,F=Farm(L,mul(L.seed)),look=Object.assign({shirt:'#e8584a',hair:'#5a3a1a'},opts.look||{});
  let t=0,ended=false,introT=SIM?0:2.4,seed=L.crops.length-1,cur=0,fx=[],man={x:520,y:250,tx:520,ty:250,act:'',actT:0,face:1},night=0,nightMsg='',drag=null,winT=-1,msg='',msgT=0;
  const plotXY=p=>[GX+p.q*PW,GY+p.r*PH];
  const pop=(txt,x,y,col)=>fx.push({k:'txt',txt,x,y,col,t:0});
  function doPlot(p,kind){ if(ended||night>0||winT>=0) return false; const [x,y]=plotXY(p); const k=kind||F.kind(p); if(!k) return false; let ok=false;
    if(k==='plant'&&p.c<0){ ok=F.plant(p,seed); if(ok){ pop('-'+CROPS[seed].cost,x+PW/2,y,'#ffd23f'); env.sfx('place'); } else if(F.money<CROPS[seed].cost){ msg='錢不夠買種子'; msgT=1.4; env.sfx('bump'); } }
    else if(k==='water'){ ok=F.water(p); if(ok){ env.sfx('click'); for(let q=0;q<6;q++) fx.push({k:'drop',x:x+PW/2+(Math.random()-.5)*30,y:y+10,vy:60+Math.random()*60,t:0}); } }
    else if(k==='harvest'){ const C=F.harvest(p); ok=!!C; if(ok){ pop('+'+C.n,x+PW/2,y,'#fff'); env.sfx('pop'); fx.push({k:'fly',x:x+PW/2,y:y+PH/2,tx:570,ty:190,col:C.col,t:0}); } }
    if(ok){ man.tx=x+PW/2; man.ty=y+PH+4; man.act=k; man.actT=.6; } return ok; }
  function doPen(){ if(ended||night>0||(!L.chick&&!L.cow)) return; const r=F.pen(); if(r.got){ pop('收集了 '+r.got+' 樣',660,300,'#fff'); env.sfx('item'); } if(r.fed){ pop('餵好了 -'+(L.chick*FEEDC+L.cow*FEEDW),620,400,'#ffd23f'); env.sfx('place'); } else if(!r.got&&!F.fed){ msg='錢不夠買飼料'; msgT=1.4; } else if(!r.got){ msg='今天已經餵過了'; msgT=1.2; } man.tx=600; man.ty=420; man.act=''; }
  function sleep(){ if(ended||night>0||winT>=0) return; night=SIM?.01:2.2; env.sfx('click'); }
  function wake(){ const sale=F.sleep(); nightMsg=''; if(sale) pop('昨天賣了 '+sale+' 元',W/2,96,'#ffd23f'); if(F.rain) pop('下雨了，田地都澆好水',W/2,120,'#9ad0ff'); if(F.day>L.days&&!F.done()) finish(false); }
  function finish(ok){ if(ended) return; ended=true; const left=L.days-F.day+1,stars=!ok?0:left>=2?3:left>=1?2:1; if(ok){ const o=getRec(si); if(o==null||stars>o) LS(recKey(si),stars); } env.sfx(ok?'win':'lose');
    const [a,b]=F.prog(); env.end({title:ok?'目標達成！':'時間到了…',big:ok?'★'.repeat(stars)+'☆'.repeat(3-stars):a+' / '+b,text:L.name+'：'+goalText(L)+'。第 '+Math.min(F.day,L.days)+' 天，總共賣了 '+(F.sold+F.bin.reduce((x,y)=>x+y,0))+' 元。',score:ok?si+1:null,next:ok&&si<LV-1}); }
  // 滑鼠
  const toG=e=>{ const b=canvas.getBoundingClientRect(); return [(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]; };
  const plotAt=(x,y)=>{ const q=Math.floor((x-GX)/PW),r=Math.floor((y-GY)/PH); return q>=0&&q<L.cols&&r>=0&&r<L.rows?F.plots[r*L.cols+q]:null; };
  function seedRect(i){ const n=L.crops.length; return [W/2-n*42+i*84-110,H-52,80,44]; }
  const pd=e=>{ const [x,y]=toG(e); if(introT>0) return; for(let i=0;i<L.crops.length;i++){ const [sx,sy,sw,sh]=seedRect(i); if(x>sx&&x<sx+sw&&y>sy&&y<sy+sh){ seed=i; env.sfx('click'); return; } }
    if(x>W-128&&y>H-56) { sleep(); return; } if((L.chick||L.cow)&&x>540&&x<780&&y>262&&y<412){ doPen(); return; } const p=plotAt(x,y); if(p){ const k=F.kind(p); if(k){ drag={k}; doPlot(p,k); cur=F.plots.indexOf(p); } } };
  const pm=e=>{ if(!drag) return; const [x,y]=toG(e),p=plotAt(x,y); if(p&&F.kind(p)===drag.k) doPlot(p,drag.k); }, pu=()=>{ drag=null; };
  if(!SIM){ canvas.addEventListener('pointerdown',pd); canvas.addEventListener('pointermove',pm); window.addEventListener('pointerup',pu); canvas.style.touchAction='none'; }
  function update(dt){ t+=dt; if(introT>0){ introT-=dt; return; } if(msgT>0) msgT-=dt;
    for(const f of fx){ f.t+=dt; if(f.k==='drop'){ f.y+=f.vy*dt; } } fx=fx.filter(f=>f.t<(f.k==='txt'?1.6:.7));
    if(night>0){ const was=night; night-=dt; if(was>1.1&&night<=1.1) wake(); if(night<0) night=0; return; }
    if(winT>=0){ winT+=dt; if(winT>1.6) finish(true); return; }
    // 走路
    const dx=man.tx-man.x,dy=man.ty-man.y,d=Math.hypot(dx,dy); man.mv=d>3; if(d>3){ const sp=Math.min(d,260*dt); man.x+=dx/d*sp; man.y+=dy/d*sp; if(Math.abs(dx)>2) man.face=dx>0?1:-1; } if(man.actT>0) man.actT-=dt;
    // 鍵盤
    const P=F.plots,cl=L.cols; if(env.hit('ArrowLeft')||env.hit('KeyA')) cur=cur%cl?cur-1:cur; if(env.hit('ArrowRight')||env.hit('KeyD')) cur=cur%cl<cl-1?cur+1:cur; if(env.hit('ArrowUp')||env.hit('KeyW')) cur=cur>=cl?cur-cl:cur; if(env.hit('ArrowDown')||env.hit('KeyS')) cur=cur+cl<P.length?cur+cl:cur;
    for(let i=0;i<L.crops.length;i++) if(env.hit('Digit'+(i+1))) seed=i; if(env.hit('KeyQ')) seed=(seed+L.crops.length-1)%L.crops.length; if(env.hit('KeyE')) seed=(seed+1)%L.crops.length;
    if(env.hit('Space')) doPlot(P[cur]); if(env.hit('KeyF')) doPen(); if(env.hit('Enter')||env.hit('KeyZ')) sleep();
    if(!ended&&F.done()&&winT<0){ winT=0; env.sfx('lap'); } }
  function draw(){ c.drawImage(farmBg(L.a,L),0,0,W,H); const A=L.A;
    // 雲影
    for(let i=0;i<3;i++){ const x=((t*12+i*320)%(W+300))-150,y=80+i*130; c.fillStyle='rgba(0,0,0,.06)'; c.beginPath(); c.ellipse(x,y,90,34,0,0,TAU); c.fill(); }
    F.plots.forEach((p,i)=>{ const [x,y]=plotXY(p); drawPlot(c,x,y,p,t,i===cur&&!document.body.classList.contains('touch'),A.snow); });
    // 動物
    if(L.chick||L.cow){ for(let i=0;i<L.cow;i++) drawCow(c,600+i*60+Math.sin(t*.2+i)*8,330+i*22,t,i); for(let i=0;i<L.chick;i++) drawChick(c,560+(i%3)*24+Math.sin(t*.7+i*2)*10,380+Math.floor(i/3)*18,t,i,F.fed);
      for(let i=0;i<F.eggs;i++) drawItem(c,'egg',700+(i%4)*12,388+Math.floor(i/4)*10,1); for(let i=0;i<F.milks;i++) drawItem(c,'milk',748,360+i*18,1);
      if(F.fed){ c.fillStyle='#e8c060'; for(let q=0;q<10;q++){ c.beginPath(); c.arc(562+q*6,382+Math.sin(q)*2,2,0,TAU); c.fill(); } }
      window.ARCADE_UI.chip(c,558,264,204,26,'farm'); c.fillStyle='#fff'; c.font='800 12px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(F.eggs||F.milks?'點這裡收集'+(F.fed?'':'＋餵食'):F.fed?'今天餵過了':'點這裡餵食（'+(L.chick*FEEDC+L.cow*FEEDW)+' 元）',660,277); }
    // 出貨箱內容
    if(F.bin.length){ window.ARCADE_UI.chip(c,534,150,72,26,'farm'); c.fillStyle='#ffd23f'; c.font='800 12px '+TC; c.textAlign='center'; c.fillText(F.bin.reduce((a,b)=>a+b,0)+' 元',570,163); }
    drawFarmer(c,man.x,man.y,t,man.mv,man.face,man.actT>0?man.act:'',look);
    // 天氣
    if(F.rain){ c.strokeStyle='rgba(180,210,255,.55)'; c.lineWidth=1.3; for(let i=0;i<80;i++){ const x=(i*53+t*80)%W,y=(i*97+t*520)%H; c.beginPath(); c.moveTo(x,y); c.lineTo(x-4,y+12); c.stroke(); } c.fillStyle='rgba(40,60,90,.12)'; c.fillRect(0,0,W,H); }
    if(A.snow){ c.fillStyle='rgba(255,255,255,.85)'; for(let i=0;i<50;i++){ const x=(i*61+Math.sin(t+i)*20+t*10)%W,y=(i*83+t*40)%H; c.beginPath(); c.arc(x,y,1.8,0,TAU); c.fill(); } }
    if(A.mill){ const mx=500,my=70; c.fillStyle='#e8dcc8'; c.beginPath(); c.moveTo(mx-14,my+60); c.lineTo(mx-9,my); c.lineTo(mx+9,my); c.lineTo(mx+14,my+60); c.fill(); c.strokeStyle='#8a6a4a'; c.lineWidth=1.5; c.stroke(); c.save(); c.translate(mx,my+4); c.rotate(t*.8); for(let q=0;q<4;q++){ c.rotate(Math.PI/2); c.fillStyle='#fff8ec'; c.fillRect(2,-5,34,10); c.strokeStyle='#8a6a4a'; c.strokeRect(2,-5,34,10); } c.restore(); c.fillStyle='#6a4a2a'; c.beginPath(); c.arc(mx,my+4,4,0,TAU); c.fill(); }
    // 蝴蝶
    for(let i=0;i<3;i++){ const bx=(200+i*180+Math.sin(t*.6+i)*120)%W,by=70+Math.sin(t*1.1+i*2)*30+i*130,fl=Math.abs(Math.sin(t*14+i)); c.fillStyle=['#ff8ac8','#ffd23f','#8ad0ff'][i]; c.beginPath(); c.ellipse(bx-3,by,4*fl+1,3,0,0,TAU); c.ellipse(bx+3,by,4*fl+1,3,0,0,TAU); c.fill(); }
    for(const f of fx){ const a=clamp(1-f.t/(f.k==='txt'?1.6:.7),0,1); if(f.k==='txt'){ c.globalAlpha=Math.min(1,a*2); c.font='900 15px '+TC; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='#1a2a10'; c.strokeText(f.txt,f.x,f.y-f.t*24); c.fillStyle=f.col; c.fillText(f.txt,f.x,f.y-f.t*24); c.globalAlpha=1; } else if(f.k==='drop'){ c.fillStyle='rgba(120,190,255,'+a+')'; c.beginPath(); c.arc(f.x,f.y,2,0,TAU); c.fill(); } else if(f.k==='fly'){ const u=Math.min(1,f.t/.7),x=lerp(f.x,f.tx,u),y=lerp(f.y,f.ty,u)-Math.sin(u*Math.PI)*60; c.fillStyle=f.col; c.beginPath(); c.arc(x,y,6,0,TAU); c.fill(); c.strokeStyle='rgba(0,0,0,.3)'; c.stroke(); } }
    // 上方
    window.ARCADE_UI.panel(c,10,6,W-20,44,'farm',{r:14,studs:false}); { const sep=x=>{ const g=c.createLinearGradient(0,14,0,42); g.addColorStop(0,'rgba(255,230,180,0)'); g.addColorStop(.5,'rgba(255,230,180,.55)'); g.addColorStop(1,'rgba(255,230,180,0)'); c.fillStyle=g; c.fillRect(x,14,1.2,28); }; sep(166); sep(278); sep(614); } c.textAlign='left'; c.textBaseline='middle'; c.fillStyle='#ffd23f'; c.font='900 16px '+TC; c.fillText('第 '+Math.min(F.day,L.days)+' / '+L.days+' 天 '+(F.rain?'🌧️':'☀️'),24,28); drawItem(c,'coin',180,28,1.2); c.fillStyle='#fff'; c.font='900 16px '+TC; c.fillText(F.money+' 元',194,28);
    const [pa,pb]=F.prog(); c.fillStyle='#fff'; c.font='800 14px '+TC; c.fillText('目標：'+goalText(L).replace(/^\d+ 天內/,''),290,28,330); window.ARCADE_UI.bar(c,626,20,150,16,pa/pb,'#6ccc40'); window.ARCADE_UI.text(c,pa+' / '+pb,701,28.5,'800 11px '+TC,'#fff',{lw:3,stroke:'rgba(30,20,0,.7)'}); c.textAlign='center'; c.textBaseline='middle';
    // 種子袋
    const n=L.crops.length,[x0]=seedRect(0); window.ARCADE_UI.panel(c,x0-12,H-64,n*84+18,60,'farm',{r:14,studs:false});
    L.crops.forEach((C,i)=>{ const [sx,sy,sw,sh]=seedRect(i),on=i===seed; const g=c.createLinearGradient(0,sy,0,sy+sh); g.addColorStop(0,on?'#fff4d0':'#e8d8b0'); g.addColorStop(1,on?'#e8c878':'#c8b088'); c.fillStyle=g; rr(c,sx,sy,sw,sh,8); c.fill(); c.strokeStyle=on?'#ffd23f':'rgba(80,50,20,.6)'; c.lineWidth=on?3:1.5; c.stroke(); drawCrop(c,sx+20,sy+38,C.id,1,t); c.fillStyle='#3a2410'; c.font='900 12px '+TC; c.textAlign='left'; c.fillText(C.n,sx+38,sy+13,sw-42); c.font='700 10px '+TC; c.fillStyle='#6a4420'; c.fillText(C.cost+'→'+C.sell,sx+38,sy+27,sw-42); c.fillText(C.d+' 天',sx+38,sy+39,sw-42); if(!SIM&&!document.body.classList.contains('touch')){ c.fillStyle='rgba(0,0,0,.45)'; c.font='800 9px '+TC; c.fillText(i+1,sx+4,sy+9); } });
    { const cy=window.ARCADE_UI.btn(c,W-124,H-56,112,50,'#4a5ab0',{edge:'#f0cf8a'}); c.fillStyle='#fff'; c.font='900 16px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText('🌙 睡覺',W-68,cy); }
    if(msgT>0){ window.ARCADE_UI.chip(c,W/2-102,H-101,204,32,'red'); c.fillStyle='#fff'; c.font='900 14px '+TC; c.fillText(msg,W/2,H-85); }
    if(night>0){ const u=night>1.1?(2.2-night)/1.1:night/1.1; c.fillStyle='rgba(10,14,40,'+clamp(u,0,1)*.92+')'; c.fillRect(0,0,W,H); c.globalAlpha=clamp(u,0,1); c.fillStyle='#fff8d8'; c.beginPath(); c.arc(W/2,170,26,0,TAU); c.fill(); c.fillStyle='rgba(10,14,40,1)'; c.beginPath(); c.arc(W/2+12,162,24,0,TAU); c.fill(); for(let i=0;i<30;i++){ c.fillStyle='#fff'; c.fillRect((i*137)%W,(i*71)%220,1.5,1.5); } c.fillStyle='#ffd23f'; c.font='900 26px '+TC; c.fillText(night>1.1?'晚安…':'第 '+F.day+' 天早上',W/2,240); if(night>1.1&&F.bin.length){ c.fillStyle='#fff'; c.font='800 16px '+TC; c.fillText('出貨箱會賣掉 '+F.bin.reduce((a,b)=>a+b,0)+' 元',W/2,274); } c.globalAlpha=1; }
    if(winT>=0){ window.ARCADE_UI.ribbon(c,W/2,186,300,70,'farm'); window.ARCADE_UI.text(c,'目標達成！',W/2,221,'900 28px '+TC,'#9ae86a'); c.textAlign='center'; c.textBaseline='middle'; }
    if(introT>0){ window.ARCADE_UI.ribbon(c,W/2,154,520,122,'farm'); window.ARCADE_UI.text(c,'第 '+(si+1)+' 關　'+L.name,W/2,190,'900 26px '+TC,'#ffd23f'); window.ARCADE_UI.divider(c,W/2-170,W/2+170,211,'farm'); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#fff'; c.font='700 16px '+TC; c.fillText('目標：'+goalText(L),W/2,231); c.fillStyle='#cfd2e8'; c.font='700 13px '+TC; c.fillText('點空地播種 → 每天澆水 → 長好就收成，晚上睡覺時會賣掉',W/2,256); } }
  return {update,draw,destroy(){ canvas.removeEventListener('pointerdown',pd); canvas.removeEventListener('pointermove',pm); window.removeEventListener('pointerup',pu); },_dbg:{L,F,doPlot,doPen,sleep,setSeed:i=>seed=i,get ended(){ return ended; },get night(){ return night; }}};
}

function stageShow(c,w,h,si,t){ const L=levelOf(si),F=Farm(L,mul(1)); c.save(); c.scale(w/W,h/H); c.drawImage(farmBg(L.a,L),0,0,W,H); const R=mul(si+9); F.plots.forEach((p,i)=>{ const v=R(); if(v<.85){ p.c=L.crops[Math.floor(R()*L.crops.length)].id; p.g=Math.floor(R()*(CROPS[p.c].d+1)); p.w=R()<.5; } const [x,y]=[GX+p.q*PW,GY+p.r*PH]; drawPlot(c,x,y,p,t,false); });
  for(let i=0;i<L.cow;i++) drawCow(c,600+i*60,330+i*22,t,i); for(let i=0;i<L.chick;i++) drawChick(c,560+(i%3)*24+Math.sin(t*.7+i*2)*10,380+Math.floor(i/3)*18,t,i,false);
  drawFarmer(c,GX+L.cols*PW+40+Math.sin(t*.8)*20,GY+L.rows*PH-10,t,true,Math.cos(t*.8)>0?1:-1,'water',{});
  window.ARCADE_UI.ribbon(c,W/2,8,470,44,'farm'); c.fillStyle='#ffd23f'; c.font='900 18px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(L.name+'：'+goalText(L),W/2,30,440); c.restore(); }
function preview(c,w,h,Lk,t){ c.save(); c.scale(w/W,h/H); c.drawImage(farmBg(0,levelOf(0)),0,0,W,H); c.translate(W/2,H/2+90); c.scale(2.6,2.6); drawFarmer(c,0,0,t,false,1,'',Lk); c.restore(); }
function thumb(c,w,h,t){ stageShow(c,w,h,75,t); c.save(); c.scale(w/W,h/H); c.font='900 58px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=12; c.strokeStyle='#2a4a1a'; c.strokeText('微風農場日記',W/2,250); c.fillStyle='#fffbe0'; c.fillText('微風農場日記',W/2,250); c.restore(); }

(window.ARCADE_GAMES=window.ARCADE_GAMES||{}).farm={
  name:'微風農場日記',tag:'BREEZY FARM DIARY',color:'#86dc4f',
  desc:'在小小的農場種菜：買種子播種、每天澆水，長好就收成放進出貨箱，晚上睡覺時自動賣掉。後面還能養雞、養牛。10 座農場共 200 關，慢慢來、不限時間。',
  goal:'在限定天數內達成目標（賣到多少錢、收成指定作物、收集蛋或牛奶）就過關，剩越多天星星越多。',
  stages:Array.from({length:LV},(_,i)=>levelOf(i).name),stars:Array.from({length:LV},(_,i)=>levelOf(i).stars),
  stageGoal:i=>{ const L=levelOf(i); return L.name+'：'+goalText(L)+'。田地 '+L.cols*L.rows+' 塊，起始 '+L.money+' 元。可以種：'+L.crops.map(c=>c.n).join('、')+(L.chick?'。有 '+L.chick+' 隻雞':'')+(L.cow?'、'+L.cow+' 頭牛':'')+'。'; },
  stageLocked:i=>i>0&&getRec(i-1)==null,stageBest:i=>{ const v=getRec(i); return v?'★'.repeat(v)+'☆'.repeat(3-v):''; },
  hubBest:()=>{ let n=0; for(let i=0;i<LV;i++) if(getRec(i)!=null) n++; return n?'過關 <b>'+n+' / '+LV+'</b>':'尚無紀錄'; },
  help:[['滑鼠點田地','空地播種、沒澆水就澆水、長好就收成（按住拖過去可以一次做很多塊）'],['下方種子袋','選要種什麼；雞牛的圍欄點一下就餵食／收集'],['睡覺','結束今天，出貨箱的東西會賣掉']],
  touchHelp:[['點田地','播種／澆水／收成（手指拖過去一次做很多塊）'],['睡覺','右下角，結束今天並賣掉出貨箱']],
  looks:[{key:'shirt',label:'衣服',type:'color',opts:['#e8584a','#4f9dff','#5fd068','#ffd23f','#b98cff','#ff9d3d']},{key:'hair',label:'頭髮',type:'color',opts:['#5a3a1a','#2a1a14','#e8b84a','#c84a2a','#8a8aa8']}],
  best:{label:'過關',fmt:v=>v+' 關',lower:false},
  stageShow,preview,thumb,create,_sim:{levelOf,Farm,CROPS,mul}};
})();
