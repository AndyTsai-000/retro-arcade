// 共用的質感介面元件：面板、緞帶標題、按鈕、進度條、小標籤
(function(){
const TH={
  wood: {f:['#563419','#2a1608'],b:['#f2c98a','#8a5626'],hi:'rgba(255,228,180,.32)',stud:'#ffd88a',dv:'#e8b870'},
  farm: {f:['#6e4522','#3e230d'],b:['#fbe0a4','#9a6630'],hi:'rgba(255,240,205,.36)',stud:'#fff0c0',dv:'#f4d394'},
  night:{f:['#2a3260','#10142a'],b:['#f6d98a','#7a5a22'],hi:'rgba(205,220,255,.26)',stud:'#ffe7a0',dv:'#e6c470'},
  stone:{f:['#3b3044','#17111c'],b:['#ecc670','#6a4c1c'],hi:'rgba(255,236,200,.24)',stud:'#ffe08a',dv:'#d8b060'},
  red:  {f:['#d9343c','#8c1118'],b:['#ffd0c0','#a82830'],hi:'rgba(255,220,220,.4)',stud:'#fff',dv:'#ffc0b0'},
  green:{f:['#3c9a3a','#1d5a1c'],b:['#d8ffb0','#2e7a26'],hi:'rgba(230,255,210,.4)',stud:'#fff',dv:'#c8f0a0'}
};
const T=k=>TH[k]||TH.wood;
function rr(c,x,y,w,h,r){ r=Math.max(0,Math.min(r,w/2,h/2)); c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function lg(c,y0,y1,a,b){ const g=c.createLinearGradient(0,y0,0,y1); g.addColorStop(0,a); g.addColorStop(1,b); return g; }
function stud(c,x,y,col){ const g=c.createRadialGradient(x-.8,y-.8,.2,x,y,2.6); g.addColorStop(0,'#fff'); g.addColorStop(.4,col); g.addColorStop(1,'rgba(0,0,0,.6)'); c.fillStyle=g; c.beginPath(); c.arc(x,y,2.4,0,Math.PI*2); c.fill(); }
// 面板：金屬邊框＋漸層底＋上緣反光＋內細線＋角落鉚釘
function panel(c,x,y,w,h,th,o){ o=o||{}; const t=T(th),r=o.r!=null?o.r:12;
  c.save(); c.shadowColor='rgba(0,0,0,.42)'; c.shadowBlur=o.flat?6:14; c.shadowOffsetY=o.flat?2:5;
  c.fillStyle=lg(c,y,y+h,t.b[0],t.b[1]); rr(c,x,y,w,h,r); c.fill(); c.restore();
  c.save(); const ga=c.globalAlpha; c.globalAlpha=ga*(o.alpha!=null?o.alpha:.95); c.fillStyle=lg(c,y,y+h,t.f[0],t.f[1]); rr(c,x+2.5,y+2.5,w-5,h-5,r-2); c.fill(); c.globalAlpha=ga;
  c.fillStyle=lg(c,y,y+Math.min(h*.5,46),'rgba(255,255,255,.14)','rgba(255,255,255,0)'); rr(c,x+2.5,y+2.5,w-5,h-5,r-2); c.fill();
  if(w>30&&h>26){ c.strokeStyle=t.hi; c.lineWidth=1; rr(c,x+5.5,y+5.5,w-11,h-11,Math.max(2,r-5)); c.stroke(); }
  if(o.studs!==false&&w>70&&h>50){ const d=9; stud(c,x+d,y+d,t.stud); stud(c,x+w-d,y+d,t.stud); stud(c,x+d,y+h-d,t.stud); stud(c,x+w-d,y+h-d,t.stud); }
  c.restore(); }
// 分隔線：兩端淡出，中間一顆菱形
function divider(c,x0,x1,y,th){ const t=T(th),g=c.createLinearGradient(x0,0,x1,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,t.dv); g.addColorStop(1,'rgba(0,0,0,0)');
  c.save(); c.fillStyle=g; c.fillRect(x0,y-.6,x1-x0,1.2); const m=(x0+x1)/2; c.fillStyle=t.dv; c.beginPath(); c.moveTo(m,y-3.5); c.lineTo(m+3.5,y); c.lineTo(m,y+3.5); c.lineTo(m-3.5,y); c.closePath(); c.fill(); c.restore(); }
// 緞帶標題：兩側有摺起來的尾巴
function ribbon(c,cx,y,w,h,th,o){ o=o||{}; const t=T(th),x=cx-w/2,tw=Math.min(34,h*.55),dy=Math.min(12,h*.18);
  c.save(); for(const s of [-1,1]){ const ex=s<0?x+10:x+w-10,ox=ex+s*tw; c.fillStyle=lg(c,y+dy,y+h+dy,t.b[1],t.f[1]);
    c.beginPath(); c.moveTo(ex,y+dy); c.lineTo(ox+s*6,y+dy); c.lineTo(ox-s*8,y+dy+h/2); c.lineTo(ox+s*6,y+h+dy); c.lineTo(ex,y+h+dy); c.closePath(); c.fill();
    c.fillStyle='rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(ex,y+h); c.lineTo(ex,y+h+dy); c.lineTo(ex-s*10,y+h); c.closePath(); c.fill(); }
  c.restore(); panel(c,x,y,w,h,th,{r:o.r!=null?o.r:10,alpha:o.alpha!=null?o.alpha:.96});
  c.save(); c.strokeStyle=t.dv; c.globalAlpha*=.55; c.lineWidth=1; c.setLineDash([2,4]); rr(c,x+9,y+9,w-18,h-18,4); c.stroke(); c.restore(); }
// 按鈕：有厚度、亮面、外框；col＝主色
function shade(hex,k){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; const f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k); return 'rgb('+f(r)+','+f(g)+','+f(b)+')'; }
function btn(c,x,y,w,h,col,o){ o=o||{}; const r=o.r!=null?o.r:Math.min(14,h/2),dn=o.down?2:0,lip=4;
  c.save(); c.shadowColor='rgba(0,0,0,.4)'; c.shadowBlur=8; c.shadowOffsetY=3; c.fillStyle=shade(col,-.45); rr(c,x,y+lip,w,h-lip,r); c.fill(); c.restore();
  c.save(); if(o.dim) c.globalAlpha=.55; const yy=y+dn,hh=h-lip;
  c.fillStyle=lg(c,yy,yy+hh,shade(col,.28),shade(col,-.12)); rr(c,x,yy,w,hh,r); c.fill();
  c.fillStyle=lg(c,yy,yy+hh*.5,'rgba(255,255,255,.38)','rgba(255,255,255,.04)'); rr(c,x+3,yy+2,w-6,hh*.48,Math.max(2,r-3)); c.fill();
  c.strokeStyle=o.edge||shade(col,-.55); c.lineWidth=1.5; rr(c,x+.75,yy+.75,w-1.5,hh-1.5,r); c.stroke();
  if(o.glow){ c.strokeStyle=o.glow; c.lineWidth=3; c.shadowColor=o.glow; c.shadowBlur=12; rr(c,x-1.5,yy-1.5,w+3,hh+3,r+1.5); c.stroke(); }
  c.restore(); return yy+hh/2; }
// 進度條：凹槽＋亮面填色
function bar(c,x,y,w,h,f,col,o){ o=o||{}; f=Math.max(0,Math.min(1,f)); const r=h/2;
  c.save(); c.fillStyle='rgba(0,0,0,.5)'; rr(c,x,y,w,h,r); c.fill(); c.strokeStyle=o.edge||'rgba(255,255,255,.22)'; c.lineWidth=1; rr(c,x-.5,y-.5,w+1,h+1,r+.5); c.stroke();
  if(f>0){ const fw=Math.max(h,w*f); c.fillStyle=lg(c,y,y+h,shade(col,.3),shade(col,-.2)); rr(c,x+1,y+1,fw-2,h-2,r-1); c.fill();
    c.fillStyle='rgba(255,255,255,.35)'; rr(c,x+3,y+1.5,Math.max(0,fw-6),Math.max(1,(h-2)*.38),r); c.fill(); }
  c.restore(); }
// 小標籤：圓角藥丸
function chip(c,x,y,w,h,th,o){ o=o||{}; panel(c,x,y,w,h,th,{r:h/2,studs:false,flat:true,alpha:o.alpha}); }
// 有描邊的字
function text(c,s,x,y,font,col,o){ o=o||{}; c.save(); c.font=font; c.textAlign=o.align||'center'; c.textBaseline='middle'; c.lineJoin='round';
  if(o.stroke!==false){ c.lineWidth=o.lw||4; c.strokeStyle=o.stroke||'rgba(20,10,0,.75)'; c.strokeText(s,x,y,o.max); }
  c.fillStyle=col; c.fillText(s,x,y,o.max); c.restore(); }
window.ARCADE_UI={TH,rr,panel,divider,ribbon,btn,bar,chip,text,shade};
})();
