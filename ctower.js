// 百層牌塔：用卡牌和塔裡的怪物戰鬥。每回合 3 點能量、抽 5 張牌，攻擊牌打怪、防禦牌擋傷害，怪物頭上會顯示下一步要做什麼。
// 每打贏一層可以從 3 張新牌挑 1 張放進牌組（牌組會一直保留），也可以移除基本牌或跳過。10 個區域各 20 層共 200 層，第 10 層菁英、第 20 層魔王。
(function(){
'use strict';
const W=800,H=480,TC='"Noto Sans TC","Microsoft JhengHei",sans-serif',TAU=Math.PI*2,LV=200,HX=170,HY=300,CW=104,CH=144;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,u)=>a+(b-a)*u;
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function mul(seed){ let a=seed>>>0||1; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const LS=(k,v)=>{ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } };
const mkCv=(w,h)=>{ if(typeof document==='undefined') return null; const e=document.createElement('canvas'); e.width=w; e.height=h; return e; };
function shade(hex,a){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; const f=v=>Math.round(a<0?v*(1+a):v+(255-v)*a); return 'rgb('+f(r)+','+f(g)+','+f(b)+')'; }

/* ---------- 卡牌 ---------- */
// id: [名稱, 費用, 種類 atk/skl/pow, 稀有度 0 基本 1 普通 2 稀有 3 傳說, 圖示, 說明, 效果]
// 效果：d 傷害、n 次數、all 全體、b 護甲、dr 抽牌、vu 破綻、wk 虛弱、st 力量、hl 回血、en 下回合能量、ex 用完就移除、pb 每回合護甲、ps 每回合力量、bd 傷害=護甲、ki 低血加倍、ls 吸血、self 自傷
const CARDS={
  strike:['斬擊',1,'atk',0,'⚔️','造成 6 傷害',{d:6}],
  guard:['防禦',1,'skl',0,'🛡️','獲得 5 護甲',{b:5}],
  bash:['重擊',2,'atk',0,'🔨','造成 8 傷害，給 2 層破綻',{d:8,vu:2}],
  twin:['連斬',1,'atk',1,'🗡️','造成 3 傷害兩次',{d:3,n:2}],
  sweep:['旋風斬',1,'atk',1,'🌀','對所有敵人造成 5 傷害',{d:5,all:1}],
  pierce:['破甲刺',1,'atk',1,'🎯','造成 5 傷害，給 1 層破綻',{d:5,vu:1}],
  shbash:['盾擊',1,'atk',1,'🛡️','造成等於護甲的傷害',{bd:1}],
  wall:['鐵壁',2,'skl',1,'🧱','獲得 13 護甲',{b:13}],
  dodge:['閃身',0,'skl',1,'💨','獲得 3 護甲，抽 1 張',{b:3,dr:1}],
  roar:['怒吼',1,'skl',1,'😤','力量 +2',{st:2}],
  herb:['藥草',1,'skl',1,'🌿','回復 5 血（用完移除）',{hl:5,ex:1}],
  thunder:['雷霆一擊',2,'atk',1,'⚡','造成 14 傷害',{d:14}],
  venom:['毒刃',1,'atk',1,'🐍','造成 4 傷害，給 1 層虛弱',{d:4,wk:1}],
  scare:['威嚇',0,'skl',1,'👁️','所有敵人 1 層虛弱',{wk:1,all:1}],
  study:['研讀',1,'skl',1,'📖','抽 3 張',{dr:3}],
  shield2:['盾牆',1,'skl',1,'🔰','獲得 8 護甲',{b:8}],
  double:['二連擊',2,'atk',2,'⚔️','造成 8 傷害兩次',{d:8,n:2}],
  fire:['火焰風暴',2,'atk',2,'🔥','對所有敵人造成 10 傷害',{d:10,all:1}],
  drain:['吸血斬',2,'atk',2,'🩸','造成 10 傷害，回復一半',{d:10,ls:1}],
  rage:['狂暴',1,'pow',2,'💢','力量 +3，失去 3 血',{st:3,self:3}],
  iron:['鋼鐵意志',1,'pow',2,'⛓️','每回合開始獲得 4 護甲',{pb:4}],
  focus:['冥想',1,'skl',2,'🧘','下回合能量 +2',{en:2}],
  execute:['處決',1,'atk',2,'💀','造成 9 傷害，敵人血少於三成時加倍',{d:9,ki:1}],
  holy:['聖光盾',2,'skl',2,'✨','獲得 12 護甲，力量 +1',{b:12,st:1}],
  quick:['迅捷',0,'skl',2,'🪶','抽 2 張',{dr:2}],
  smash:['全力一擊',3,'atk',3,'💥','造成 30 傷害',{d:30}],
  god:['戰神降臨',3,'pow',3,'👑','每回合開始力量 +2',{ps:2}],
  storm:['千刃風暴',2,'atk',3,'🌪️','對所有敵人造成 6 傷害三次',{d:6,n:3,all:1}],
  fort:['不動城塞',2,'skl',3,'🏰','獲得 24 護甲',{b:24}],
  heal2:['生命泉',1,'skl',3,'💧','回復 15 血（用完移除）',{hl:15,ex:1}]};
const POOL=Object.keys(CARDS).filter(k=>CARDS[k][3]>0),START=['strike','strike','strike','strike','strike','guard','guard','guard','guard','bash'];
const TYPC={atk:['#e8584a','#8a1a1a'],skl:['#4a9ae8','#14408a'],pow:['#b06ae8','#4a1a8a']},RARC=['#9a9aa8','#c8c8d8','#5ad0ff','#ffd23f'];
/* ---------- 區域、怪物 ---------- */
const ZONES=[
  {n:'史萊姆洞窟',wall:['#3a4a3a','#24302a'],acc:'#6ae07a',en:['slime','bat'],boss:'slime',bn:'史萊姆王'},
  {n:'哥布林營地',wall:['#4a3a2a','#2e241a'],acc:'#ffb04a',en:['goblin','bat','slime'],boss:'goblin',bn:'哥布林酋長'},
  {n:'古老墓穴',wall:['#3a3a48','#22222e'],acc:'#9ab0ff',en:['skel','wisp'],boss:'skel',bn:'骷髏王'},
  {n:'毒蛛巢穴',wall:['#3a2a40','#221828'],acc:'#c86aff',en:['spider','bat','slime'],boss:'spider',bn:'蜘蛛女王'},
  {n:'水晶礦坑',wall:['#2a3a4e','#18222e'],acc:'#5ae0ff',en:['golem','goblin','bat'],boss:'golem',bn:'水晶巨像'},
  {n:'冰霜洞窟',wall:['#4a6278','#2a3a4a'],acc:'#bfeaff',en:['wisp','golem','slime'],boss:'golem',bn:'冰霜巨像'},
  {n:'熔岩地心',wall:['#4a2a22','#2a1612'],acc:'#ff7a3a',en:['wisp','golem','bat'],boss:'golem',bn:'熔岩巨人'},
  {n:'天空迴廊',wall:['#6a7aa8','#3a4a78'],acc:'#ffe08a',en:['knight','wisp','bat'],boss:'knight',bn:'天空騎士長'},
  {n:'惡魔大廳',wall:['#4a1a2a','#2a0e18'],acc:'#ff4a6a',en:['demon','skel','wisp'],boss:'demon',bn:'惡魔領主'},
  {n:'塔頂王座',wall:['#2a2238','#140e20'],acc:'#ffd23f',en:['knight','demon','golem'],boss:'dragon',bn:'黑龍'}];
// 名字、血量、行動模式（a 攻擊、m 多段、b 護甲、s 力量、w 給你虛弱、v 給你破綻）
const EN={slime:['史萊姆',18,[['a',6],['a',4,'w',1],['b',5]]],bat:['蝙蝠',12,[['m',2,3],['a',5]]],goblin:['哥布林',24,[['a',8],['s',2],['a',6]]],skel:['骷髏兵',26,[['a',7],['b',6],['a',10]]],
  wisp:['鬼火',20,[['a',4,'v',1],['a',8]]],spider:['毒蜘蛛',22,[['a',5,'w',1],['m',3,2],['b',5]]],golem:['石像',44,[['b',10],['a',13],['a',9]]],knight:['騎士',38,[['a',10],['b',10],['m',6,2]]],
  demon:['小惡魔',34,[['s',2],['a',11],['m',4,3]]],dragon:['黑龍',52,[['a',13],['m',4,4],['s',2,'b',15],['a',18]]]};
const ENCOL={slime:['#6ae07a','#a86ae8','#5ad0ff','#ff8a6a'],golem:['#a8a8a0','#5ae0ff','#bfeaff','#ff6a3a']};
function levelOf(i){ const z=Math.floor(i/20),j=i%20,k=i/(LV-1),Z=ZONES[z],R=mul(i*571+13),boss=j===19,elite=j===9,EZ=Math.max(0,1-i/30);
  const hpM=(1+k*2.3)*(1-EZ*.3),atM=(1+k*1.05)*(1-EZ*.25),foes=[];
  if(boss) foes.push({t:Z.boss,n:Z.bn,hp:Math.round(EN[Z.boss][1]*hpM*3.2),at:atM*1.25,big:1.6,boss:1});
  else if(elite){ const t=Z.en[Math.floor(R()*Z.en.length)]; foes.push({t,n:'菁英'+EN[t][0],hp:Math.round(EN[t][1]*hpM*2.4),at:atM*1.2,big:1.3,elite:1}); if(i>100) foes.push({t:Z.en[0],n:EN[Z.en[0]][0],hp:Math.round(EN[Z.en[0]][1]*hpM*.8),at:atM,big:1}); }
  else { const cnt=i<4?1:i<25?1+(j%3===2?1:0):1+(R()<.5+k*.3?1:0)+(k>.5&&j%4===3?1:0); for(let q=0;q<cnt;q++){ const t=Z.en[Math.floor(R()*Z.en.length)]; foes.push({t,n:EN[t][0],hp:Math.round(EN[t][1]*hpM*(cnt>2?.62:cnt>1?.75:1)*(.9+R()*.2)),at:atM*(cnt>2?.72:cnt>1?.85:1),big:1}); } }
  foes.forEach(f=>f.col=(ENCOL[f.t]||[])[z%4]);
  return {i,z,j,k,Z,boss,elite,foes,hp:70+Math.min(60,Math.floor(i/10)*4),name:Z.n+' 第 '+(j+1)+' 層'+(boss?'（魔王）':elite?'（菁英）':''),stars:Math.min(5,1+Math.floor(i/40))}; }
const recKey=i=>'arcade.ctower.s.'+i,getRec=i=>{ const v=LS(recKey(i)); return v==null?null:+v; };
const getDeck=()=>{ try{ const d=JSON.parse(LS('arcade.ctower.deck')||'null'); if(Array.isArray(d)&&d.length&&d.every(k=>CARDS[k])) return d; }catch(e){} return START.slice(); };
const setDeck=d=>LS('arcade.ctower.deck',JSON.stringify(d));

/* ---------- 畫圖 ---------- */
const BG={};
function zoneBg(z){ if(BG[z]) return BG[z]; const Z=ZONES[z],e=mkCv(W*2,H*2); if(!e) return null; const c=e.getContext('2d'); c.scale(2,2); const R=mul(z*71+3);
  let g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,Z.wall[1]); g.addColorStop(.6,Z.wall[0]); g.addColorStop(1,Z.wall[1]); c.fillStyle=g; c.fillRect(0,0,W,H);
  // 石磚牆
  for(let y=0;y<330;y+=34) for(let x=-(y/34%2)*40;x<W;x+=80){ const v=R()*.12; c.fillStyle='rgba(255,255,255,'+v*.5+')'; c.fillRect(x+2,y+2,76,30); c.strokeStyle='rgba(0,0,0,.35)'; c.lineWidth=2; c.strokeRect(x+1,y+1,78,32); c.fillStyle='rgba(0,0,0,.12)'; c.fillRect(x+2,y+26,76,6); }
  // 拱門與窗
  c.fillStyle='rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(330,330); c.lineTo(330,150); c.arc(400,150,70,Math.PI,0); c.lineTo(470,330); c.fill();
  const wg=c.createRadialGradient(400,170,10,400,170,120); wg.addColorStop(0,Z.acc+'55'); wg.addColorStop(1,Z.acc+'00'); c.fillStyle=wg; c.fillRect(280,40,240,260);
  c.strokeStyle='rgba(200,190,170,.3)'; c.lineWidth=8; c.beginPath(); c.moveTo(330,330); c.lineTo(330,150); c.arc(400,150,70,Math.PI,0); c.lineTo(470,330); c.stroke();
  // 區域裝飾
  if(z===4||z===5){ for(let i=0;i<14;i++){ const x=R()*W,y=R()*280,s=8+R()*22; c.save(); c.translate(x,y); c.rotate((R()-.5)*.8); const cg=c.createLinearGradient(-s,0,s,0); cg.addColorStop(0,Z.acc); cg.addColorStop(1,shade(Z.acc,-.5)); c.fillStyle=cg; c.globalAlpha=.7; c.beginPath(); c.moveTo(0,-s*1.6); c.lineTo(s*.5,0); c.lineTo(0,s*.5); c.lineTo(-s*.5,0); c.closePath(); c.fill(); c.restore(); } c.globalAlpha=1; }
  if(z===3){ c.strokeStyle='rgba(230,230,255,.25)'; c.lineWidth=1; for(const [cx,cy] of [[60,40],[740,60]]){ for(let r=10;r<90;r+=16){ c.beginPath(); for(let a=0;a<=8;a++){ const an=a/8*TAU; a?c.lineTo(cx+Math.cos(an)*r,cy+Math.sin(an)*r):c.moveTo(cx+Math.cos(an)*r,cy+Math.sin(an)*r); } c.stroke(); } for(let a=0;a<8;a++){ c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+Math.cos(a/8*TAU)*90,cy+Math.sin(a/8*TAU)*90); c.stroke(); } } }
  if(z===6){ for(let i=0;i<8;i++){ c.strokeStyle='rgba(255,110,40,.55)'; c.lineWidth=2+R()*2; let x=R()*W,y=0; c.beginPath(); c.moveTo(x,y); while(y<320){ x+=(R()-.5)*30; y+=20+R()*20; c.lineTo(x,y); } c.stroke(); } }
  if(z===7){ c.fillStyle='rgba(255,255,255,.35)'; for(let i=0;i<6;i++){ const x=R()*W,y=R()*140; for(let q=0;q<5;q++){ c.beginPath(); c.arc(x+q*14,y+Math.sin(q*2)*5,12,0,TAU); c.fill(); } } }
  if(z===8||z===9){ for(const x of [90,710]){ c.fillStyle=z===9?'#6a1a8a':'#8a1a2a'; c.fillRect(x-28,20,56,230); c.fillStyle=Z.acc; c.fillRect(x-28,20,56,6); c.beginPath(); c.moveTo(x-28,250); c.lineTo(x,272); c.lineTo(x+28,250); c.fill(); c.font='900 30px '+TC; c.textAlign='center'; c.fillStyle=Z.acc; c.fillText(z===9?'♛':'✦',x,140); } }
  if(z<=2){ c.strokeStyle='rgba(40,60,30,.55)'; c.lineWidth=3; for(let i=0;i<6;i++){ let x=R()*W; c.beginPath(); c.moveTo(x,0); for(let y=0;y<120+R()*120;y+=10) c.lineTo(x+Math.sin(y*.08+i)*6,y); c.stroke(); } }
  // 地板
  g=c.createLinearGradient(0,330,0,H); g.addColorStop(0,shade(Z.wall[0],.15)); g.addColorStop(1,Z.wall[1]); c.fillStyle=g; c.fillRect(0,330,W,H-330);
  c.strokeStyle='rgba(0,0,0,.3)'; c.lineWidth=1.5; for(let i=-10;i<=10;i++){ c.beginPath(); c.moveTo(400+i*40,330); c.lineTo(400+i*110,H); c.stroke(); } for(let y=340;y<H;y+=y*.12-20){ c.beginPath(); c.moveTo(0,y); c.lineTo(W,y); c.stroke(); }
  c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(0,326,W,6);
  // 火把
  for(const x of [200,600]){ c.fillStyle='#3a2a1a'; c.fillRect(x-4,150,8,34); c.fillStyle='#6a6a6a'; c.fillRect(x-9,146,18,6); }
  const vg=c.createRadialGradient(W/2,H*.55,180,W/2,H*.55,560); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.6)'); c.fillStyle=vg; c.fillRect(0,0,W,H);
  return BG[z]=e; }
function torches(c,t,z){ for(const x of [200,600]){ const f=Math.sin(t*11+x)*2,g=c.createRadialGradient(x,138,0,x,138,130); g.addColorStop(0,'rgba(255,190,100,.32)'); g.addColorStop(1,'rgba(255,140,60,0)'); c.fillStyle=g; c.fillRect(x-130,8,260,260); c.fillStyle='#ff7a2a'; c.beginPath(); c.moveTo(x-8,148); c.quadraticCurveTo(x-9,132,x+f,120); c.quadraticCurveTo(x+9,132,x+8,148); c.fill(); c.fillStyle='#ffe08a'; c.beginPath(); c.moveTo(x-4,148); c.quadraticCurveTo(x-4,138,x+f*.5,131); c.quadraticCurveTo(x+4,138,x+4,148); c.fill(); }
  // 飄浮粒子
  for(let i=0;i<18;i++){ const x=(i*97+t*14*(i%3+1))%W,y=330-((t*20*(1+i%4)+i*53)%300); c.fillStyle=ZONES[z].acc+'88'; c.beginPath(); c.arc(x,y,1.5+(i%3)*.6,0,TAU); c.fill(); } }
function drawKnight(c,x,y,t,pose,look){ look=look||{}; const cape=look.cape||'#3a7ae8',hair=look.hair||'#6a3a1a',br=Math.sin(t*2.4)*1.5,lu=pose==='atk'?14:pose==='def'?-4:0; c.save(); c.translate(x+lu,y); c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0,2,34,9,0,0,TAU); c.fill(); c.scale(1.9,1.9); c.translate(0,-br*.3);
  const cg=c.createLinearGradient(0,-30,0,0); cg.addColorStop(0,cape); cg.addColorStop(1,shade(cape,-.4)); c.fillStyle=cg; c.beginPath(); c.moveTo(-8,-26); c.quadraticCurveTo(-20,-12,-18+Math.sin(t*3)*2,-1); c.lineTo(4,-4); c.lineTo(6,-24); c.closePath(); c.fill(); c.strokeStyle='#1a1428'; c.lineWidth=1.2; c.stroke();
  for(const s of [-1,1]){ c.fillStyle='#4a4a5a'; c.beginPath(); c.ellipse(s*5,-2,5.5,3.6,0,0,TAU); c.fill(); c.stroke(); }
  const bg=c.createLinearGradient(-9,-26,9,-4); bg.addColorStop(0,'#f0f4fc'); bg.addColorStop(1,'#7a8aa8'); c.fillStyle=bg; rr(c,-9,-27,18,23,7); c.fill(); c.stroke(); c.fillStyle='#ffd23f'; c.fillRect(-9,-12,18,3);
  // 盾
  c.save(); c.translate(-8,-15); if(pose==='def') c.translate(10,-2); const sg=c.createLinearGradient(-8,-10,8,10); sg.addColorStop(0,shade(cape,.3)); sg.addColorStop(1,shade(cape,-.3)); c.fillStyle=sg; c.beginPath(); c.moveTo(-7,-10); c.lineTo(7,-10); c.lineTo(7,2); c.quadraticCurveTo(0,12,-7,2); c.closePath(); c.fill(); c.strokeStyle='#ffd23f'; c.lineWidth=1.6; c.stroke(); c.fillStyle='#ffd23f'; c.beginPath(); c.moveTo(0,-6); c.lineTo(3,-1); c.lineTo(0,5); c.lineTo(-3,-1); c.closePath(); c.fill(); c.restore();
  // 劍
  c.save(); c.translate(10,-16); c.rotate(pose==='atk'?.9:-.5); const sw=c.createLinearGradient(0,-26,4,-26); sw.addColorStop(0,'#fff'); sw.addColorStop(1,'#a8b8d0'); c.fillStyle=sw; c.beginPath(); c.moveTo(-2,-2); c.lineTo(-2,-26); c.lineTo(0,-30); c.lineTo(2,-26); c.lineTo(2,-2); c.fill(); c.strokeStyle='#4a5068'; c.lineWidth=.8; c.stroke(); c.fillStyle='#ffd23f'; c.fillRect(-6,-3,12,3); c.fillStyle='#6a3a1a'; c.fillRect(-1.5,0,3,6); c.restore(); c.fillStyle='#ffd8b8'; c.beginPath(); c.arc(10,-15,3.3,0,TAU); c.fill();
  const hy=-40; c.fillStyle='#ffe0c8'; c.beginPath(); c.arc(0,hy,15,0,TAU); c.fill(); c.strokeStyle='#3a2420'; c.lineWidth=1.4; c.stroke();
  c.fillStyle=hair; c.beginPath(); c.moveTo(-16,hy+2); c.quadraticCurveTo(-18,hy-18,0,hy-17); c.quadraticCurveTo(18,hy-18,16,hy+1); c.quadraticCurveTo(10,hy-8,4,hy-6); c.lineTo(2,hy-11); c.lineTo(-3,hy-6); c.quadraticCurveTo(-10,hy-9,-16,hy+2); c.fill(); c.stroke();
  c.fillStyle='#c8d0e0'; c.beginPath(); c.arc(0,hy-6,16,Math.PI*1.05,Math.PI*1.95); c.lineTo(14,hy-8); c.lineTo(-14,hy-8); c.closePath(); c.fill(); c.stroke(); c.fillStyle=cape; c.beginPath(); c.moveTo(-2,hy-21); c.quadraticCurveTo(4,hy-32,12,hy-30); c.quadraticCurveTo(6,hy-26,2,hy-21); c.fill();
  const hurt=pose==='hurt',blink=(t%3.4)>3.25; for(const s of [-1,1]){ const ex=s*5.5+2,ey=hy+2; if(hurt||blink){ c.strokeStyle='#2a1a1a'; c.lineWidth=1.8; c.beginPath(); c.moveTo(ex-3,ey); c.lineTo(ex+3,ey); c.stroke(); } else { c.fillStyle='#2a1a1a'; c.beginPath(); c.ellipse(ex,ey,2.8,3.6,0,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(ex+.9,ey-1.4,1.2,0,TAU); c.fill(); } }
  c.fillStyle='rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(-6,hy+7,3,1.8,0,0,TAU); c.ellipse(11,hy+7,3,1.8,0,0,TAU); c.fill(); c.strokeStyle='#5a2a2a'; c.lineWidth=1.2; c.beginPath(); c.arc(1,hy+8,1.6,.2,Math.PI-.2); c.arc(4.2,hy+8,1.6,.2,Math.PI-.2); c.stroke(); c.restore(); }
function eyes(c,y,sp,sz,col,angry){ for(const s of [-1,1]){ c.fillStyle='#fff'; c.beginPath(); c.ellipse(s*sp,y,sz,sz*1.15,0,0,TAU); c.fill(); c.fillStyle=col||'#1a1020'; c.beginPath(); c.arc(s*sp-.6,y+.5,sz*.6,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(s*sp,y-.8,sz*.22,0,TAU); c.fill(); if(angry){ c.strokeStyle='#1a1020'; c.lineWidth=sz*.35; c.beginPath(); c.moveTo(s*sp+sz*1.1*s,y-sz*1.6); c.lineTo(s*sp-sz*.8*s,y-sz*.9); c.stroke(); } } }
// 怪物（面向左）
function drawFoe(c,f,x,y,t,fl){ const k=f.t,S=f.big||1,ph=t*3+(f.ph||0); c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0,2,30*S,8*S,0,0,TAU); c.fill(); c.scale(S*1.5,S*1.5);
  if(f.boss||f.elite){ const g=c.createRadialGradient(0,-26,4,0,-26,48); g.addColorStop(0,f.boss?'rgba(255,60,90,.35)':'rgba(255,210,80,.35)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,-26,48,0,TAU); c.fill(); }
  const F=fl?'#fff':null;
  if(k==='slime'){ const col=f.col||'#6ae07a',sq=Math.sin(ph*1.3)*.08; c.scale(1+sq,1-sq); const g=c.createRadialGradient(-6,-26,2,0,-14,30); g.addColorStop(0,'#fff'); g.addColorStop(.2,shade(col,.3)); g.addColorStop(1,shade(col,-.35)); c.fillStyle=F||g; c.beginPath(); c.moveTo(-22,0); c.quadraticCurveTo(-25,-34,0,-36); c.quadraticCurveTo(25,-34,22,0); c.closePath(); c.fill(); c.strokeStyle=shade(col,-.6); c.lineWidth=1.6; c.stroke(); eyes(c,-17,7,4); c.strokeStyle='#1a1020'; c.lineWidth=1.4; c.beginPath(); c.arc(0,-9,3,.3,Math.PI-.3); c.stroke(); if(f.boss){ c.fillStyle='#ffd23f'; c.beginPath(); c.moveTo(-12,-34); c.lineTo(-12,-46); c.lineTo(-6,-40); c.lineTo(0,-48); c.lineTo(6,-40); c.lineTo(12,-46); c.lineTo(12,-34); c.closePath(); c.fill(); c.strokeStyle='#8a6a10'; c.stroke(); } }
  else if(k==='bat'){ c.translate(0,-30+Math.sin(ph*2)*4); const wf=Math.sin(ph*5),col='#4a3a6a'; c.fillStyle=F||col; for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*6,0); c.quadraticCurveTo(s*20,-14-wf*10,s*30,-2*wf); c.quadraticCurveTo(s*22,2,s*18,6); c.quadraticCurveTo(s*13,2,s*6,6); c.fill(); } const g=c.createRadialGradient(-4,-4,1,0,0,14); g.addColorStop(0,'#8a7ab0'); g.addColorStop(1,col); c.fillStyle=F||g; c.beginPath(); c.arc(0,0,12,0,TAU); c.fill(); c.beginPath(); c.moveTo(-9,-7); c.lineTo(-7,-17); c.lineTo(-3,-10); c.moveTo(9,-7); c.lineTo(7,-17); c.lineTo(3,-10); c.fill(); eyes(c,-2,5,3,'#ff3a3a',true); }
  else if(k==='goblin'){ const st=Math.sin(ph); c.fillStyle=F||'#5a3a2a'; c.fillRect(-9,-14,7,14); c.fillRect(2,-14,7,14); const g=c.createLinearGradient(-12,-34,12,-12); g.addColorStop(0,'#8a6a4a'); g.addColorStop(1,'#5a3a22'); c.fillStyle=F||g; rr(c,-12,-34,24,22,6); c.fill(); c.strokeStyle='#2a1a10'; c.lineWidth=1.4; c.stroke(); c.save(); c.translate(-14,-24); c.rotate(-.6+st*.15); c.fillStyle='#8a5a2a'; c.fillRect(-2,-22,5,26); c.fillStyle='#6a4020'; c.beginPath(); c.arc(0,-24,7,0,TAU); c.fill(); c.restore();
    const hg=c.createRadialGradient(-4,-50,2,0,-46,16); hg.addColorStop(0,'#a8e07a'); hg.addColorStop(1,'#4a8a3a'); c.fillStyle=F||hg; c.beginPath(); c.arc(0,-46,14,0,TAU); c.fill(); c.strokeStyle='#2a4a1a'; c.stroke(); for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*12,-50); c.lineTo(s*26,-58); c.lineTo(s*13,-42); c.closePath(); c.fill(); c.stroke(); } eyes(c,-48,6,3.6,'#ffd23f',true); c.fillStyle='#fff'; c.beginPath(); c.moveTo(-5,-38); c.lineTo(-3,-34); c.lineTo(-1,-38); c.moveTo(1,-38); c.lineTo(3,-34); c.lineTo(5,-38); c.fill(); if(f.boss){ c.fillStyle='#e8e0d0'; for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*6,-58); c.lineTo(s*4,-74); c.lineTo(s*10,-60); c.fill(); } } }
  else if(k==='skel'){ const st=Math.sin(ph); c.strokeStyle=F||'#e8e4d8'; c.lineWidth=4; c.lineCap='round'; c.beginPath(); c.moveTo(-4,-20); c.lineTo(-6,0); c.moveTo(4,-20); c.lineTo(6,0); c.stroke(); c.fillStyle=F||'#e8e4d8'; rr(c,-10,-40,20,22,5); c.fill(); c.strokeStyle='#5a5448'; c.lineWidth=1.3; c.stroke(); for(let q=0;q<3;q++){ c.beginPath(); c.moveTo(-8,-36+q*6); c.lineTo(8,-36+q*6); c.stroke(); }
    c.save(); c.translate(-12,-32); c.rotate(-.4+st*.1); c.strokeStyle='#a8b0c0'; c.lineWidth=3.5; c.beginPath(); c.moveTo(0,0); c.lineTo(-4,-30); c.stroke(); c.fillStyle='#6a5a3a'; c.fillRect(-6,-2,10,3); c.restore(); if(f.boss||f.elite){ c.fillStyle='#6a6a7a'; c.beginPath(); c.arc(10,-28,10,0,TAU); c.fill(); c.strokeStyle='#ffd23f'; c.lineWidth=1.5; c.stroke(); }
    c.fillStyle=F||'#f4f0e4'; c.beginPath(); c.arc(0,-52,13,0,TAU); c.fill(); c.strokeStyle='#5a5448'; c.lineWidth=1.3; c.stroke(); c.fillStyle='#1a1414'; c.beginPath(); c.ellipse(-5,-53,3.6,4.4,0,0,TAU); c.ellipse(5,-53,3.6,4.4,0,0,TAU); c.fill(); c.fillStyle='#ff4a3a'; c.beginPath(); c.arc(-5,-52,1.3,0,TAU); c.arc(5,-52,1.3,0,TAU); c.fill(); c.fillStyle='#1a1414'; for(let q=-2;q<=2;q++) c.fillRect(q*2.6-.8,-45,1.6,3.5); if(f.boss){ c.fillStyle='#ffd23f'; c.beginPath(); c.moveTo(-11,-62); c.lineTo(-11,-72); c.lineTo(-5,-66); c.lineTo(0,-74); c.lineTo(5,-66); c.lineTo(11,-72); c.lineTo(11,-62); c.closePath(); c.fill(); } }
  else if(k==='wisp'){ const col=f.col||'#7ab8ff',fy=-36+Math.sin(ph*1.5)*5; c.translate(0,fy); const g=c.createRadialGradient(0,0,2,0,0,30); g.addColorStop(0,'rgba(255,255,255,.9)'); g.addColorStop(.4,(ZONES[Math.min(9,f.z||0)].acc)+'cc'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,0,30,0,TAU); c.fill(); c.fillStyle=F||ZONES[Math.min(9,f.z||0)].acc; c.beginPath(); c.moveTo(-14,4); c.quadraticCurveTo(-16,-14,0,-26+Math.sin(ph*4)*3); c.quadraticCurveTo(16,-14,14,4); c.quadraticCurveTo(0,16,-14,4); c.fill(); eyes(c,-4,5,3.2,'#1a1020'); c.fillStyle='#1a1020'; c.beginPath(); c.ellipse(0,4,2.5,3,0,0,TAU); c.fill(); }
  else if(k==='spider'){ c.translate(0,-14); c.strokeStyle=F||'#2a1a30'; c.lineWidth=3; for(const s of [-1,1]) for(let q=0;q<4;q++){ const a=(q-1.5)*.35,lg=Math.sin(ph*3+q)*3; c.beginPath(); c.moveTo(s*8,-2); c.quadraticCurveTo(s*24,-18+q*4+lg,s*30,8+q*2); c.stroke(); } const g=c.createRadialGradient(-4,-10,2,0,-4,20); g.addColorStop(0,'#8a5aa8'); g.addColorStop(1,'#2a1a3a'); c.fillStyle=F||g; c.beginPath(); c.ellipse(4,-8,18,15,0,0,TAU); c.fill(); c.fillStyle='#ff4a8a'; c.beginPath(); c.moveTo(4,-16); c.lineTo(8,-8); c.lineTo(4,0); c.lineTo(0,-8); c.closePath(); c.fill(); c.fillStyle=F||'#3a2448'; c.beginPath(); c.arc(-12,0,10,0,TAU); c.fill(); for(const [ex,ey,r] of [[-16,-3,2.4],[-10,-3,2.4],[-14,2,1.6],[-9,2,1.6]]){ c.fillStyle='#ff3a5a'; c.beginPath(); c.arc(ex,ey,r,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(ex+.5,ey-.6,r*.35,0,TAU); c.fill(); } if(f.boss){ c.fillStyle='#ffd23f'; c.beginPath(); c.moveTo(-18,-8); c.lineTo(-16,-18); c.lineTo(-12,-11); c.lineTo(-8,-18); c.lineTo(-6,-8); c.closePath(); c.fill(); } }
  else if(k==='golem'){ const col=f.col||'#a8a8a0',st=Math.sin(ph*.8)*1.5; const g=c.createLinearGradient(-20,-50,20,0); g.addColorStop(0,shade(col,.3)); g.addColorStop(1,shade(col,-.35)); c.fillStyle=F||g; c.strokeStyle=shade(col,-.65); c.lineWidth=2;
    for(const s of [-1,1]){ rr(c,s*10-6,-12,12,12,3); c.fill(); c.stroke(); } rr(c,-18,-44,36,32,7); c.fill(); c.stroke(); for(const s of [-1,1]){ rr(c,s*24-6,-42+s*st,12,24,4); c.fill(); c.stroke(); } rr(c,-11,-58,22,15,4); c.fill(); c.stroke();
    c.fillStyle=ZONES[Math.min(9,f.z||0)].acc; c.shadowColor=c.fillStyle; c.shadowBlur=10; c.fillRect(-7,-53,5,3); c.fillRect(2,-53,5,3); c.beginPath(); c.arc(0,-30,4,0,TAU); c.fill(); c.shadowBlur=0; if((f.z|0)===4||(f.z|0)===5){ c.fillStyle='rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-14,-44); c.lineTo(-10,-58); c.lineTo(-6,-44); c.fill(); c.beginPath(); c.moveTo(8,-58); c.lineTo(12,-70); c.lineTo(16,-56); c.fill(); } }
  else if(k==='knight'){ const st=Math.sin(ph); c.fillStyle=F||'#4a4a5a'; c.fillRect(-9,-16,7,16); c.fillRect(2,-16,7,16); const g=c.createLinearGradient(-12,-44,12,-14); g.addColorStop(0,'#e8ecf4'); g.addColorStop(1,'#6a7088'); c.fillStyle=F||g; rr(c,-13,-44,26,30,7); c.fill(); c.strokeStyle='#2a2a3a'; c.lineWidth=1.5; c.stroke(); c.fillStyle='#8a1a2a'; c.fillRect(-13,-28,26,4);
    c.save(); c.translate(-16,-30); c.rotate(-.5+st*.08); c.fillStyle='#d8e0f0'; c.fillRect(-2,-36,4,36); c.fillStyle='#ffd23f'; c.fillRect(-7,-2,14,3); c.restore(); c.fillStyle=F||'#c8d0e0'; c.beginPath(); c.arc(0,-56,13,0,TAU); c.fill(); c.stroke(); c.fillStyle='#1a1a2a'; c.fillRect(-10,-58,16,4); c.fillStyle='#ff4a4a'; c.fillRect(-8,-57,3,2); c.fillRect(-1,-57,3,2); c.fillStyle='#e83a4a'; c.beginPath(); c.moveTo(0,-69); c.quadraticCurveTo(14,-80,20,-64); c.quadraticCurveTo(10,-70,0,-66); c.fill(); }
  else if(k==='demon'){ c.translate(0,-4+Math.sin(ph)*2); for(const s of [-1,1]){ c.fillStyle=F||'#5a1a2a'; c.beginPath(); c.moveTo(s*8,-36); c.quadraticCurveTo(s*34,-60,s*36,-30); c.quadraticCurveTo(s*26,-36,s*22,-24); c.quadraticCurveTo(s*16,-30,s*8,-26); c.fill(); } const g=c.createRadialGradient(-4,-34,2,0,-26,24); g.addColorStop(0,'#ff6a7a'); g.addColorStop(1,'#8a1a2a'); c.fillStyle=F||g; c.beginPath(); c.ellipse(0,-24,15,20,0,0,TAU); c.fill(); c.strokeStyle='#3a0a14'; c.lineWidth=1.5; c.stroke();
    c.fillStyle='#2a0a10'; for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*6,-40); c.quadraticCurveTo(s*14,-52,s*10,-60); c.quadraticCurveTo(s*8,-50,s*2,-42); c.fill(); } eyes(c,-30,6,3.6,'#ffd23f',true); c.strokeStyle='#2a0a10'; c.lineWidth=1.5; c.beginPath(); c.moveTo(-6,-18); c.quadraticCurveTo(0,-14,6,-18); c.stroke(); c.strokeStyle=F||'#8a1a2a'; c.lineWidth=3; c.beginPath(); c.moveTo(10,-8); c.quadraticCurveTo(26,-2,24,-18); c.stroke(); c.fillStyle=F||'#8a1a2a'; c.beginPath(); c.moveTo(24,-22); c.lineTo(28,-16); c.lineTo(20,-16); c.fill(); }
  else if(k==='dragon'){ c.translate(0,Math.sin(ph)*2); const col='#3a2a4a'; for(const s of [1]){ c.fillStyle=F||'#2a1a38'; c.beginPath(); c.moveTo(6,-40); c.quadraticCurveTo(40,-90,58,-50); c.lineTo(46,-46); c.lineTo(48,-34); c.lineTo(36,-34); c.lineTo(34,-22); c.quadraticCurveTo(20,-30,6,-28); c.fill(); c.strokeStyle='#ff4a6a'; c.lineWidth=1; c.stroke(); }
    const g=c.createLinearGradient(-20,-50,20,0); g.addColorStop(0,'#6a4a8a'); g.addColorStop(1,'#1a0e28'); c.fillStyle=F||g; c.beginPath(); c.ellipse(4,-20,22,18,0,0,TAU); c.fill(); c.strokeStyle='#ff4a6a'; c.lineWidth=1.2; c.stroke(); c.fillStyle='#c8a86a'; c.beginPath(); c.ellipse(-2,-14,10,12,0,0,TAU); c.fill(); c.strokeStyle='rgba(90,60,20,.6)'; for(let q=0;q<4;q++){ c.beginPath(); c.moveTo(-10,-22+q*5); c.lineTo(6,-22+q*5); c.stroke(); }
    c.fillStyle=F||col; c.beginPath(); c.moveTo(-8,-30); c.quadraticCurveTo(-14,-50,-22,-54); c.lineTo(-10,-34); c.fill(); c.beginPath(); c.ellipse(-26,-56,14,10,-.3,0,TAU); c.fill(); c.beginPath(); c.moveTo(-36,-54); c.lineTo(-46,-50); c.lineTo(-36,-48); c.fill(); c.fillStyle='#e8e0d0'; for(const s of [0,1]){ c.beginPath(); c.moveTo(-22+s*8,-64); c.quadraticCurveTo(-18+s*10,-78,-10+s*10,-80); c.quadraticCurveTo(-14+s*8,-70,-16+s*8,-62); c.fill(); }
    c.fillStyle='#ffd23f'; c.shadowColor='#ff3a3a'; c.shadowBlur=8; c.beginPath(); c.ellipse(-30,-58,3,2,-.3,0,TAU); c.fill(); c.shadowBlur=0; c.fillStyle='rgba(255,120,60,'+(.4+.3*Math.sin(ph*4))+')'; c.beginPath(); c.arc(-46,-50,4,0,TAU); c.fill(); }
  c.restore(); }
function cardArt(c,id,x,y,w,h,on,dim,cost){ const C=CARDS[id],tc=TYPC[C[2]],rc=RARC[C[3]]; c.save(); c.translate(x,y);
  c.fillStyle='rgba(0,0,0,.45)'; rr(c,-w/2+3,-h/2+5,w,h,10); c.fill();
  const g=c.createLinearGradient(0,-h/2,0,h/2); g.addColorStop(0,tc[0]); g.addColorStop(1,tc[1]); c.fillStyle=g; rr(c,-w/2,-h/2,w,h,10); c.fill(); c.strokeStyle=on?'#fff':rc; c.lineWidth=on?3.5:2.2; c.stroke();
  // 圖片區
  const ax=-w/2+8,ay=-h/2+22,aw=w-16,ah=h*.38; const ag=c.createRadialGradient(0,ay+ah*.4,4,0,ay+ah*.5,aw*.7); ag.addColorStop(0,'#fff8e0'); ag.addColorStop(1,shade(tc[0],-.2)); c.fillStyle=ag; rr(c,ax,ay,aw,ah,6); c.fill(); c.strokeStyle='rgba(0,0,0,.4)'; c.lineWidth=1.2; c.stroke();
  c.font=Math.round(ah*.62)+'px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(C[4],0,ay+ah*.54);
  // 名字
  c.fillStyle='rgba(20,12,30,.55)'; rr(c,-w/2+6,-h/2+4,w-12,16,6); c.fill(); c.fillStyle='#fff'; c.font='900 '+Math.round(w*.12)+'px '+TC; c.fillText(C[0],4,-h/2+12.5,w-30);
  // 說明
  c.fillStyle='#fff8ec'; rr(c,-w/2+6,ay+ah+5,w-12,h/2-(ay+ah+5)-6,6); c.fill(); c.fillStyle='#2a1a1a'; c.font='700 '+Math.round(w*.095)+'px '+TC; wrap(c,C[5],0,ay+ah+18,w-18,Math.round(w*.12));
  c.fillStyle=rc; c.beginPath(); c.arc(0,h/2-3,3,0,TAU); c.fill();
  // 費用
  const cg=c.createRadialGradient(-w/2+8,-h/2+8,1,-w/2+10,-h/2+10,14); cg.addColorStop(0,'#fff6b0'); cg.addColorStop(1,'#e8901a'); c.fillStyle=cg; c.beginPath(); c.arc(-w/2+10,-h/2+10,12,0,TAU); c.fill(); c.strokeStyle='#5a2a00'; c.lineWidth=1.6; c.stroke(); c.fillStyle='#3a1a00'; c.font='900 15px '+TC; c.fillText(cost!=null?cost:C[1],-w/2+10,-h/2+11);
  if(dim){ c.fillStyle='rgba(10,8,20,.5)'; rr(c,-w/2,-h/2,w,h,10); c.fill(); } c.restore(); }
function wrap(c,s,x,y,mw,lh){ let line='',yy=y; for(const ch of s){ if(c.measureText(line+ch).width>mw){ c.fillText(line,x,yy); line=ch; yy+=lh; } else line+=ch; } if(line) c.fillText(line,x,yy); }
function intentOf(f){ const p=f.pat[f.pi%f.pat.length],o={}; for(let i=0;i<p.length;i+=2){ if(p[i]==='m'){ o.a=p[i+1]; o.n=p[i+2]; i++; } else o[p[i]]=p[i+1]; } return o; }

/* ---------- 遊戲 ---------- */
function create(env,opts){
  const si=clamp(opts.stage|0,0,LV-1),L=levelOf(si),SIM=!!opts.sim,cv=env.canvas2d(W,H),c=cv.ctx,canvas=cv.canvas,R=mul(si*977+(Date.now()%100000)),look=Object.assign({cape:'#3a7ae8',hair:'#6a3a1a'},opts.look||{});
  const fails=Math.min(5,+(LS('arcade.ctower.f.'+si)||0)),HP0=Math.round(L.hp*(1+.1*fails)),P={hp:HP0,max:HP0,b:0,st:0,wk:0,vu:0,en:3,enN:0,pb:0,ps:0},deck0=getDeck();
  const foes=L.foes.map((f,i)=>Object.assign({},f,{mh:f.hp,b:0,st:0,wk:0,vu:0,pat:EN[f.t][2],pi:Math.floor(R()*EN[f.t][2].length),ph:i*1.7,z:L.z,fl:0,lunge:0}));
  let draw=[],hand=[],disc=[],exh=[],turn=0,phase='intro',pt=SIM?0:1.6,tgt=0,ended=false,t=0,fx=[],shake=0,pose='',poseT=0,queue=[],reward=null,rsel=0,msg='',msgT=0,hover=-1,uidc=0;
  draw=deck0.map(id=>({id,u:uidc++})); shuffle(draw);
  function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } }
  function drawN(n){ for(let i=0;i<n;i++){ if(!draw.length){ if(!disc.length) return; draw=disc; disc=[]; shuffle(draw); } if(hand.length>=10) return; hand.push(draw.pop()); } }
  const alive=()=>foes.filter(f=>f.hp>0);
  function fixT(){ if(!foes[tgt]||foes[tgt].hp<=0){ const i=foes.findIndex(f=>f.hp>0); tgt=i<0?0:i; } }
  function foeX(i){ const n=foes.length; return n===1?590:n===2?[520,680][i]:[470,590,710][i]; }
  const pop=(txt,x,y,col,big)=>fx.push({k:'txt',txt,x,y,col,t:0,big});
  function hitFoe(f,d){ let dd=Math.round(d*(f.vu>0?1.5:1)); const ab=Math.min(f.b,dd); f.b-=ab; dd-=ab; f.hp-=dd; f.fl=.15; const i=foes.indexOf(f); pop(dd>0?'-'+dd:'擋住',foeX(i),HY-120*(f.big||1),dd>0?'#ffd23f':'#9ad0ff',dd>=20); for(let q=0;q<8;q++) fx.push({k:'sp',x:foeX(i),y:HY-50,vx:(Math.random()-.5)*300,vy:-Math.random()*240,t:0,col:'#fff2a8'}); shake=Math.min(.3,.08+dd/120); if(f.hp<=0){ f.hp=0; env.sfx('pop'); for(let q=0;q<18;q++) fx.push({k:'sp',x:foeX(i),y:HY-40,vx:(Math.random()-.5)*360,vy:-Math.random()*300,t:0,col:'#cfd2e8'}); } return dd; }
  function hitMe(d){ let dd=Math.round(d*(P.vu>0?1.5:1)); const ab=Math.min(P.b,dd); P.b-=ab; dd-=ab; P.hp-=dd; pop(dd>0?'-'+dd:'擋住',HX,HY-140,dd>0?'#ff6a6a':'#9ad0ff',dd>=15); if(dd>0){ shake=Math.min(.35,.1+dd/80); pose='hurt'; poseT=.4; env.sfx('hurt'); } else env.sfx('bump'); }
  function canPlay(cd){ return phase==='me'&&CARDS[cd.id][1]<=P.en; }
  function play(hi){ const cd=hand[hi]; if(!cd||!canPlay(cd)) { if(cd&&phase==='me'){ msg='能量不夠'; msgT=1.2; env.sfx('bump'); } return false; } fixT(); const C=CARDS[cd.id],E=C[6],f=foes[tgt]; P.en-=C[1]; hand.splice(hi,1);
    const dmg=b=>Math.max(0,Math.floor((b+P.st)*(P.wk>0?.75:1)));
    if(C[2]==='atk'){ pose='atk'; poseT=.35; env.sfx('click'); }
    if(E.d!=null||E.bd){ const n=E.n||1; for(let q=0;q<n;q++){ const base=E.bd?P.b:E.d; if(E.all){ for(const o of alive()) hitFoe(o,dmg(base)); } else { const tg=f.hp>0?f:alive()[0]; if(!tg) break; let d=dmg(base); if(E.ki&&tg.hp<tg.mh*.3) d*=2; const got=hitFoe(tg,d); if(E.ls){ P.hp=Math.min(P.max,P.hp+Math.floor(got/2)); } } } }
    if(E.b){ P.b+=E.b; pose=pose||'def'; poseT=.3; env.sfx('land'); pop('+'+E.b+' 護甲',HX,HY-150,'#9ad0ff'); }
    if(E.vu){ for(const o of E.all?alive():[f]) if(o.hp>0) o.vu+=E.vu; } if(E.wk){ for(const o of E.all?alive():[f]) if(o.hp>0) o.wk+=E.wk; }
    if(E.st){ P.st+=E.st; pop('力量 +'+E.st,HX,HY-160,'#ff9a6a'); env.sfx('item'); } if(E.self){ P.hp-=E.self; }
    if(E.hl){ P.hp=Math.min(P.max,P.hp+E.hl); pop('+'+E.hl,HX,HY-150,'#7aee6a'); env.sfx('heal'); } if(E.en) P.enN+=E.en; if(E.pb) P.pb+=E.pb; if(E.ps) P.ps+=E.ps;
    if(E.dr) drawN(E.dr);
    if(E.ex||C[2]==='pow') exh.push(cd); else disc.push(cd);
    fixT(); if(!alive().length) win(); else if(P.hp<=0) lose(); return true; }
  function startTurn(){ turn++; P.b=0; P.en=3+P.enN; P.enN=0; if(P.pb){ P.b+=P.pb; } if(P.ps){ P.st+=P.ps; } drawN(5); phase='me'; fixT(); }
  function endTurn(){ if(phase!=='me') return; disc.push(...hand); hand=[]; if(P.wk>0) P.wk--; if(P.vu>0) P.vu--; phase='foe'; queue=alive().map(f=>f); for(const f of foes) f.b=0; pt=SIM?0:.6; env.sfx('click'); }
  function foeAct(f){ const it=intentOf(f); const i=foes.indexOf(f); f.lunge=.35; if(it.a!=null){ const n=it.n||1; for(let q=0;q<n;q++){ const d=Math.max(0,Math.floor((it.a*f.at+f.st)*(f.wk>0?.75:1))); hitMe(d); if(P.hp<=0) break; } }
    if(it.b){ f.b+=Math.round(it.b*f.at); pop('+護甲',foeX(i),HY-130,'#9ad0ff'); } if(it.s){ f.st+=it.s; pop('力量 +'+it.s,foeX(i),HY-140,'#ff9a6a'); } if(it.w){ P.wk+=it.w; pop('虛弱',HX,HY-120,'#c8a8ff'); } if(it.v){ P.vu+=it.v; pop('破綻',HX,HY-120,'#ffb04a'); }
    if(f.wk>0) f.wk--; if(f.vu>0) f.vu--; f.pi++; }
  function win(){ if(phase==='reward'||ended) return; disc.push(...hand); hand=[]; phase='won'; pt=SIM?0:1.2; env.sfx('lap'); const hr=P.hp/P.max; P.stars=hr>=.7?3:hr>=.35?2:1;
    const rar=()=>{ const r=R(),k=L.k; return r<.04+k*.12+(L.boss?.25:L.elite?.1:0)?3:r<.3+k*.25+(L.boss||L.elite?.2:0)?2:1; }; const opts2=[]; let guard=0; while(opts2.length<3&&guard++<200){ const rr2=rar(),cands=POOL.filter(k=>CARDS[k][3]===rr2&&!opts2.includes(k)); if(cands.length) opts2.push(cands[Math.floor(R()*cands.length)]); } reward=opts2; rsel=0; }
  function lose(){ if(ended) return; phase='lost'; pt=SIM?0:1.4; P.hp=0; env.sfx('lose'); }
  function finish(ok){ if(ended) return; ended=true; LS('arcade.ctower.f.'+si,ok?0:fails+1); if(ok){ const o=getRec(si); if(o==null||P.stars>o) LS(recKey(si),P.stars); }
    env.end({title:ok?'過關！':'被打倒了…',big:ok?'★'.repeat(P.stars)+'☆'.repeat(3-P.stars):'第 '+(si+1)+' 層',text:L.name+(ok?'：剩下 '+P.hp+' / '+P.max+' 血，用了 '+turn+' 回合。':'：再挑戰一次血量會多 10%（最多 +50%）。')+'牌組現在有 '+getDeck().length+' 張。',score:ok?si+1:null,next:ok&&si<LV-1}); }
  function takeReward(i){ if(phase!=='reward') return; const d=getDeck(); if(i>=0&&i<3&&reward[i]){ d.push(reward[i]); setDeck(d); env.sfx('item'); } else if(i===3){ const k=['strike','guard'].sort((a,b)=>d.filter(x=>x===b).length-d.filter(x=>x===a).length).find(k=>d.includes(k)); if(k&&d.length>5){ d.splice(d.indexOf(k),1); setDeck(d); env.sfx('pop'); } } phase='done'; pt=SIM?0:.4; }
  // 滑鼠／觸控
  function handPos(i){ const n=hand.length,sp=Math.min(CW*.86,500/Math.max(1,n)),x0=W/2-14-(n-1)*sp/2; return {x:x0+i*sp,y:H-58,a:(i-(n-1)/2)*.04}; }
  const toG=e=>{ const b=canvas.getBoundingClientRect(); return [(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]; };
  function pick(x,y){ for(let i=hand.length-1;i>=0;i--){ const p=handPos(i); if(Math.abs(x-p.x)<CW/2&&y>p.y-CH/2-(i===hover?24:0)&&y<H) return i; } return -1; }
  const pd=e=>{ const [x,y]=toG(e); if(phase==='reward'){ for(let i=0;i<3;i++){ const cx=W/2+(i-1)*170; if(Math.abs(x-cx)<70&&Math.abs(y-230)<95){ takeReward(i); return; } } if(Math.abs(y-372)<18){ if(Math.abs(x-(W/2-90))<80) takeReward(3); else if(Math.abs(x-(W/2+90))<80) takeReward(-1); } return; }
    if(phase!=='me') return; if(x>W-126&&y>H-102&&y<H-48){ endTurn(); return; } const hi=pick(x,y); if(hi>=0){ play(hi); hover=-1; return; } for(let i=0;i<foes.length;i++) if(foes[i].hp>0&&Math.abs(x-foeX(i))<60&&y>HY-180&&y<HY+20){ tgt=i; env.sfx('click'); return; } };
  const pm=e=>{ const [x,y]=toG(e); hover=phase==='me'?pick(x,y):-1; };
  if(!SIM){ canvas.addEventListener('pointerdown',pd); canvas.addEventListener('pointermove',pm); canvas.style.touchAction='none'; }
  function update(dt){ t+=dt; if(shake>0) shake-=dt; if(poseT>0){ poseT-=dt; if(poseT<=0) pose=''; } if(msgT>0) msgT-=dt; for(const f of foes){ if(f.fl>0) f.fl-=dt; if(f.lunge>0) f.lunge-=dt; }
    for(const f of fx){ f.t+=dt; if(f.vx!=null){ f.vy+=700*dt; f.x+=f.vx*dt; f.y+=f.vy*dt; } } fx=fx.filter(f=>f.t<(f.k==='txt'?1.1:.7));
    if(phase==='intro'){ pt-=dt; if(pt<=0) startTurn(); return; }
    if(phase==='me'){ const n=hand.length; for(let i=0;i<Math.min(9,n);i++) if(env.hit('Digit'+(i+1))){ play(i); return; } if(env.hit('ArrowLeft')||env.hit('KeyA')){ do{ tgt=(tgt+foes.length-1)%foes.length; }while(foes[tgt].hp<=0&&alive().length); } if(env.hit('ArrowRight')||env.hit('KeyD')||env.hit('Tab')){ do{ tgt=(tgt+1)%foes.length; }while(foes[tgt].hp<=0&&alive().length); } if(env.hit('KeyE')||env.hit('Enter')||env.hit('Space')) endTurn(); return; }
    if(phase==='foe'){ pt-=dt; if(pt<=0){ const f=queue.shift(); if(f&&f.hp>0){ foeAct(f); pt=SIM?0:1.0; if(P.hp<=0){ lose(); return; } } else if(!f){ startTurn(); } } return; }
    if(phase==='won'){ pt-=dt; if(pt<=0) phase='reward'; return; }
    if(phase==='reward'){ if(env.hit('ArrowLeft')) rsel=(rsel+4)%5; if(env.hit('ArrowRight')) rsel=(rsel+1)%5; for(let i=0;i<3;i++) if(env.hit('Digit'+(i+1))) takeReward(i); if(env.hit('Space')||env.hit('Enter')) takeReward(rsel===4?-1:rsel); return; }
    if(phase==='done'){ pt-=dt; if(pt<=0) finish(true); return; }
    if(phase==='lost'){ pt-=dt; if(pt<=0) finish(false); return; } }
  function drawF(){ c.save(); if(shake>0) c.translate((Math.random()-.5)*shake*20,(Math.random()-.5)*shake*20); c.drawImage(zoneBg(L.z),0,0,W,H); torches(c,t,L.z);
    drawKnight(c,HX,HY,t,P.hp<=0?'hurt':pose,look);
    foes.forEach((f,i)=>{ if(f.hp<=0&&phase!=='lost'){ return; } const x=foeX(i)-(f.lunge>0?Math.sin(f.lunge/.35*Math.PI)*40:0); drawFoe(c,f,x,HY,t,f.fl>0);
      // 目標標示
      if(i===tgt&&phase==='me'&&alive().length>1){ c.strokeStyle='rgba(255,220,80,'+(.6+.4*Math.sin(t*6))+')'; c.lineWidth=3; c.beginPath(); c.ellipse(foeX(i),HY+2,40*(f.big||1),11*(f.big||1),0,0,TAU); c.stroke(); }
      // 血條、意圖
      const bw=96,bx=foeX(i)-bw/2,by=HY+14; c.fillStyle='rgba(0,0,0,.65)'; rr(c,bx,by,bw,12,6); c.fill(); c.fillStyle='#e83a4a'; rr(c,bx+1,by+1,(bw-2)*clamp(f.hp/f.mh,0,1),10,5); c.fill(); c.fillStyle='#fff'; c.font='800 10px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(f.hp+' / '+f.mh,foeX(i),by+6.5);
      c.fillStyle='#fff'; c.font='800 12px '+TC; c.fillText(f.n,foeX(i),by+24); stat(c,foeX(i)-bw/2,by+36,f);
      if(f.b>0) shieldIcon(c,bx-12,by+6,f.b);
      if(phase==='me'||phase==='intro'||phase==='foe'){ const it=intentOf(f),iy=HY-130*(f.big||1)-(f.boss?20:0); let txt='',ic=''; if(it.a!=null){ const d=Math.max(0,Math.floor((it.a*f.at+f.st)*(f.wk>0?.75:1))*(P.vu>0?1.5:1)); ic='🗡️'; txt=Math.floor(d)+(it.n?'×'+it.n:''); } else if(it.b){ ic='🛡️'; txt=''; } else if(it.s){ ic='💪'; } if(it.w||it.v) ic+=(ic?'':'')+'🌀';
        window.ARCADE_UI.chip(c,foeX(i)-36,iy-17+Math.sin(t*3)*2,72,30,it.a!=null?'red':'night'); c.textAlign='center'; c.textBaseline='middle'; c.font='15px sans-serif'; c.fillText(ic,foeX(i)-(txt?14:0),iy-2+Math.sin(t*3)*2); if(txt){ window.ARCADE_UI.text(c,txt,foeX(i)+14,iy-1+Math.sin(t*3)*2,'900 14px '+TC,'#fff',{lw:3,stroke:'rgba(60,0,10,.8)'}); } } });
    // 自己的血條
    const bw=120,bx=HX-bw/2,by=HY+14; window.ARCADE_UI.bar(c,bx,by,bw,14,P.hp/P.max,P.hp/P.max>.3?'#4ec058':'#e83a3a'); window.ARCADE_UI.text(c,Math.max(0,P.hp)+' / '+P.max,HX,by+7.5,'800 11px '+TC,'#fff',{lw:3,stroke:'rgba(0,0,0,.7)'}); c.textAlign='center'; c.textBaseline='middle'; if(P.b>0) shieldIcon(c,bx-14,by+7,P.b); stat(c,bx,by+26,P);
    for(const f of fx){ const a=clamp(1-f.t/(f.k==='txt'?1.1:.7),0,1); if(f.k==='txt'){ c.globalAlpha=Math.min(1,a*2); c.font='900 '+(f.big?28:20)+'px '+TC; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='#14102a'; c.strokeText(f.txt,f.x,f.y-f.t*36); c.fillStyle=f.col; c.fillText(f.txt,f.x,f.y-f.t*36); c.globalAlpha=1; } else { c.globalAlpha=a; c.fillStyle=f.col; c.beginPath(); c.arc(f.x,f.y,2.5,0,TAU); c.fill(); c.globalAlpha=1; } }
    c.restore();
    // 上方
    window.ARCADE_UI.ribbon(c,W/2,8,360,36,'stone',{r:8}); c.fillStyle='#ffd23f'; c.font='900 16px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(L.name+'　回合 '+Math.max(1,turn),W/2,26.5);
    // 能量、牌堆
    { const rg=c.createLinearGradient(0,H-180,0,H-112); rg.addColorStop(0,'#fff0b0'); rg.addColorStop(.5,'#c89a3a'); rg.addColorStop(1,'#5a3a10'); c.fillStyle=rg; c.beginPath(); c.arc(50,H-146,34,0,TAU); c.fill(); c.fillStyle='#1a1018'; c.beginPath(); c.arc(50,H-146,30.5,0,TAU); c.fill(); for(let q=0;q<8;q++){ const a=q/8*TAU; c.fillStyle='#ffe08a'; c.beginPath(); c.arc(50+Math.cos(a)*32.2,H-146+Math.sin(a)*32.2,1.3,0,TAU); c.fill(); } }
    const eg=c.createRadialGradient(46,H-150,4,50,H-146,30); eg.addColorStop(0,'#fff6b0'); eg.addColorStop(.6,'#ffb02a'); eg.addColorStop(1,'#a85a00'); c.fillStyle=eg; c.beginPath(); c.arc(50,H-146,28,0,TAU); c.fill(); c.strokeStyle='#5a2a00'; c.lineWidth=2.5; c.stroke(); c.fillStyle='rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(46,H-160,14,6,-.3,0,TAU); c.fill(); c.fillStyle='#3a1a00'; c.font='900 22px '+TC; c.fillText(P.en+'/'+(3),50,H-145);
    pile(c,36,H-62,'抽牌',draw.length,'#4a6aa8'); pile(c,92,H-62,'棄牌',disc.length,'#6a4a4a');
    if(phase==='me'){ const can=hand.some(cd=>canPlay(cd)); const cy=window.ARCADE_UI.btn(c,W-122,H-98,110,50,can?'#6a4a9a':'#d84a3a',{edge:'#e8c060',glow:can?null:'rgba(255,210,80,'+(.5+.4*Math.sin(t*5))+')'}); window.ARCADE_UI.text(c,'結束回合',W-67,cy,'900 16px '+TC,'#fff',{lw:3,stroke:'rgba(20,0,30,.6)'}); c.textAlign='center'; c.textBaseline='middle'; }
    // 手牌
    hand.forEach((cd,i)=>{ if(i===hover) return; const p=handPos(i); c.save(); c.translate(p.x,p.y+18); c.rotate(p.a); cardArt(c,cd.id,0,0,CW,CH,false,!canPlay(cd)&&phase==='me'); c.restore(); if(!SIM&&!document.body.classList.contains('touch')&&i<9){ c.fillStyle='rgba(14,10,30,.85)'; c.beginPath(); c.arc(p.x+CW/2-10,p.y-CH/2+28,8,0,TAU); c.fill(); c.strokeStyle='#d8b060'; c.lineWidth=1; c.stroke(); c.fillStyle='#fff'; c.font='900 10px '+TC; c.fillText(i+1,p.x+CW/2-10,p.y-CH/2+28.5); } });
    if(hover>=0&&hand[hover]){ const p=handPos(hover); cardArt(c,hand[hover].id,p.x,p.y-30,CW*1.25,CH*1.25,true,!canPlay(hand[hover])); }
    if(msgT>0){ window.ARCADE_UI.chip(c,W/2-82,H-211,164,32,'red'); c.fillStyle='#fff'; c.font='900 15px '+TC; c.fillText(msg,W/2,H-195); }
    if(phase==='foe'){ window.ARCADE_UI.chip(c,W/2-92,50,184,32,'stone'); c.fillStyle='#ff9a8a'; c.font='900 14px '+TC; c.fillText('敵人的回合…',W/2,66); }
    if(phase==='intro'){ window.ARCADE_UI.ribbon(c,W/2,144,500,fails?122:112,'stone'); window.ARCADE_UI.text(c,'第 '+(si+1)+' 層　'+L.Z.n,W/2,180,'900 26px '+TC,'#ffd23f'); window.ARCADE_UI.divider(c,W/2-160,W/2+160,201,'stone'); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#fff'; c.font='700 15px '+TC; c.fillText('對手：'+L.foes.map(f=>f.n).join('、')+'　牌組 '+deck0.length+' 張',W/2,222,450); if(fails){ c.fillStyle='#7aee6a'; c.font='800 14px '+TC; c.fillText('再接再厲：這次血量 +'+fails*10+'%',W/2,244); } }
    if(phase==='won'){ window.ARCADE_UI.ribbon(c,W/2,166,300,70,'stone'); window.ARCADE_UI.text(c,'勝利！',W/2,201,'900 30px '+TC,'#8af07a'); c.textAlign='center'; c.textBaseline='middle'; }
    if(phase==='lost'){ window.ARCADE_UI.ribbon(c,W/2,166,300,70,'stone'); window.ARCADE_UI.text(c,'被打倒了…',W/2,201,'900 28px '+TC,'#ff7a7a'); c.textAlign='center'; c.textBaseline='middle'; }
    if(phase==='reward'||phase==='done'){ c.fillStyle='rgba(8,6,20,.82)'; c.fillRect(0,0,W,H); { const g=c.createRadialGradient(W/2,236,40,W/2,236,320); g.addColorStop(0,'rgba(255,200,90,.16)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,0,W,H); } window.ARCADE_UI.ribbon(c,W/2,62,340,72,'stone'); window.ARCADE_UI.text(c,'選一張牌加進牌組',W/2,90,'900 24px '+TC,'#ffd23f'); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#e8dcc8'; c.font='700 12px '+TC; c.fillText('牌組會一直保留到下一層（目前 '+getDeck().length+' 張）',W/2,116);
      reward.forEach((id,i)=>cardArt(c,id,W/2+(i-1)*170,236,CW*1.3,CH*1.3,rsel===i)); [['移除一張基本牌',W/2-90,3],['跳過',W/2+90,4]].forEach(([s,x,k])=>{ const cy=window.ARCADE_UI.btn(c,x-78,354,156,40,k===3?'#4a6a9a':'#5a5068',{edge:rsel===k?'#ffd23f':'#c8a050',glow:rsel===k?'rgba(255,210,80,.8)':null}); window.ARCADE_UI.text(c,s,x,cy,'800 14px '+TC,'#fff',{lw:3,stroke:'rgba(0,0,0,.5)'}); c.textAlign='center'; c.textBaseline='middle'; }); } }
  return {update,draw:drawF,destroy(){ canvas.removeEventListener('pointerdown',pd); canvas.removeEventListener('pointermove',pm); },_dbg:{L,P,foes,play,endTurn,takeReward,get hand(){ return hand; },get phase(){ return phase; },get reward(){ return reward; },get turn(){ return turn; },get ended(){ return ended; },intentOf}};
}
function pile(c,x,y,lb,n,col){ for(let q=2;q>=0;q--){ c.fillStyle=shade(col,-.2*q); rr(c,x-20+q*2,y-28-q*2,40,54,6); c.fill(); c.strokeStyle='rgba(255,255,255,.4)'; c.lineWidth=1.2; c.stroke(); } c.fillStyle='#fff'; c.font='900 16px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(n,x,y-4); c.font='700 10px '+TC; c.fillText(lb,x,y+34); }
function shieldIcon(c,x,y,v){ c.fillStyle='#4a8ae8'; c.beginPath(); c.moveTo(x-11,y-11); c.lineTo(x+11,y-11); c.lineTo(x+11,y+2); c.quadraticCurveTo(x,y+14,x-11,y+2); c.closePath(); c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke(); c.fillStyle='#fff'; c.font='900 11px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(v,x,y-2); }
function stat(c,x,y,o){ const L2=[]; if(o.st) L2.push(['💪'+o.st,'#ff9a6a']); if(o.vu) L2.push(['破綻'+o.vu,'#ffb04a']); if(o.wk) L2.push(['虛弱'+o.wk,'#c8a8ff']); c.font='800 10px '+TC; c.textAlign='left'; let xx=x; for(const [s,col] of L2){ const w=c.measureText(s).width+10; c.fillStyle='rgba(0,0,0,.6)'; rr(c,xx,y-8,w,16,8); c.fill(); c.fillStyle=col; c.fillText(s,xx+5,y); xx+=w+3; } c.textAlign='center'; }

function stageShow(c,w,h,si,t){ const L=levelOf(si); c.save(); c.scale(w/W,h/H); c.drawImage(zoneBg(L.z),0,0,W,H); torches(c,t,L.z); drawKnight(c,HX,HY,t,'',{}); const n=L.foes.length; L.foes.forEach((f,i)=>drawFoe(c,Object.assign({ph:i,z:L.z},f),n===1?590:n===2?[520,680][i]:[470,590,710][i],HY,t,false));
  ['strike','guard','bash'].forEach((id,i)=>{ c.save(); c.translate(W/2-110+i*110,H-40); c.rotate((i-1)*.08); cardArt(c,id,0,0,CW,CH,false,false); c.restore(); });
  window.ARCADE_UI.ribbon(c,W/2,8,470,44,'stone'); c.fillStyle='#ffd23f'; c.font='900 19px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.fillText(L.name,W/2,30,440); c.restore(); }
function preview(c,w,h,Lk,t){ c.save(); c.scale(w/W,h/H); c.drawImage(zoneBg(0),0,0,W,H); drawKnight(c,W/2,HY+40,t,'',Lk); c.restore(); }
function thumb(c,w,h,t){ stageShow(c,w,h,179,t); c.save(); c.scale(w/W,h/H); c.font='900 60px '+TC; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=12; c.strokeStyle='#1a0e28'; c.strokeText('百層牌塔',W/2,120); c.fillStyle='#ffe08a'; c.fillText('百層牌塔',W/2,120); c.restore(); }

(window.ARCADE_GAMES=window.ARCADE_GAMES||{}).ctower={
  name:'百層牌塔',tag:'HUNDRED-FLOOR CARD TOWER',color:'#8a5ae8',
  desc:'帶著一副牌一層一層往上爬！每回合 3 點能量，出攻擊牌打怪、防禦牌擋傷害，看懂怪物頭上的下一步再出牌。打贏可以挑新牌放進牌組，牌組會一直保留。10 個區域共 200 層。',
  goal:'把這一層的怪物全部打倒就過關，剩越多血星星越多。',
  stages:Array.from({length:LV},(_,i)=>levelOf(i).name),stars:Array.from({length:LV},(_,i)=>levelOf(i).stars),
  stageGoal:i=>{ const L=levelOf(i); return L.name+'：打倒 '+L.foes.map(f=>f.n).join('、')+'。你的血量 '+L.hp+'。怪物頭上的🗡️是下回合要打你的傷害，記得先出防禦牌。'; },
  stageLocked:i=>i>0&&getRec(i-1)==null,stageBest:i=>{ const v=getRec(i); return v?'★'.repeat(v)+'☆'.repeat(3-v):''; },
  hubBest:()=>{ let n=0; for(let i=0;i<LV;i++) if(getRec(i)!=null) n++; return n?'過關 <b>'+n+' / '+LV+'</b>　牌組 '+getDeck().length+' 張':'尚無紀錄'; },
  help:[['滑鼠點牌','出牌（點怪物可以換攻擊目標）'],['數字鍵 1～9','出第幾張牌；← → 換目標'],['空白鍵','結束回合']],
  touchHelp:[['點牌','出牌（先點怪物可以換目標）'],['結束回合','右下角的按鈕']],
  looks:[{key:'cape',label:'披風',type:'color',opts:['#3a7ae8','#e8384a','#2aa860','#8a4ac8','#ffb02a','#2a2a3a']},{key:'hair',label:'頭髮',type:'color',opts:['#6a3a1a','#2a1a14','#e8b84a','#c84a2a','#8a8aa8','#4a6ad8']}],
  best:{label:'過關',fmt:v=>v+' 層',lower:false},
  stageShow,preview,thumb,create,_sim:{levelOf,CARDS,getDeck,setDeck}};
})();
