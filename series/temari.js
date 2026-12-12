/* Temari series: shared helpers (dot screens, 手毬 intro, keys, files) */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
/* palette: 0 off · 1 white · 2 blue · 3 green · 4 red · 5 grey · 6 amber */
const COL=['#15171a','#eeece6','#3d6ff0','#27b866','#f0442a','#5e6469','#e8a72a'];
const CSS=['#3a3d40','#eeece6','#4a78f2','#2fbf6c','#f0442a','#8a8f94','#e8a72a'];
const FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
  '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110',
  '-':'000000111000000','.':'000000000000010',':':'000010000010000','/':'001001010100100','+':'000010111010000','?':'110001010000010','!':'010010010000010',"'":'010010000000000','%':'101001010100101',' ':'000000000000000'};
function Dots(cv,o={}){const n=o.n||41,round=o.round!==false,S={cv,cx:cv.getContext('2d'),n,round,rows:n,W:0,H:0,cw:1,G:null,GA:null,M:null,spr:[]};
  S.resize=()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);S.W=cv.width=Math.max(10,Math.round(r.width*d));S.H=cv.height=Math.max(10,Math.round(r.height*d));
    S.cw=S.W/n;S.rows=round?n:Math.max(3,Math.round(S.H/S.cw));const N=n*S.rows;S.G=new Uint8Array(N);S.GA=new Float32Array(N);S.M=new Uint8Array(N);const c=(n-1)/2;
    for(let y=0;y<S.rows;y++)for(let x=0;x<n;x++)S.M[y*n+x]=!round||Math.hypot(x-c,y-c)<=c+.3?1:0;
    S.spr=COL.map((col,i)=>{const s=Math.max(2,Math.ceil(S.cw)),c2=document.createElement('canvas');c2.width=c2.height=s;const g=c2.getContext('2d');g.fillStyle=col;g.beginPath();g.arc(s/2,s/2,s*(i?.38:.3),0,TAU);g.fill();
      if(i){g.globalAlpha=.22;g.beginPath();g.arc(s/2,s/2,s*.5,0,TAU);g.fill()}return c2})};
  S.clear=()=>{if(S.G){S.G.fill(0);S.GA.fill(0)}};
  S.P=(x,y,c,a=1)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=n||y>=S.rows)return;const i=y*n+x;if(!S.M[i])return;if(a>=S.GA[i]){S.GA[i]=a;S.G[i]=c}};
  S.tw=(s,z=1,g=z)=>String(s).length*(3*z+g)-g;
  S.txt=(s,x,y,c,a=1,z=1,g=z)=>{s=String(s).toUpperCase();for(const ch of s){const f=FONT[ch]||FONT[' '];for(let r=0;r<5;r++)for(let q=0;q<3;q++)if(f[r*3+q]==='1')for(let u=0;u<z;u++)for(let v=0;v<z;v++)S.P(x+q*z+u,y+r*z+v,c,a);x+=3*z+g}};
  S.ctxt=(s,y,c,a=1,z=1,g=z)=>S.txt(s,Math.round((n-S.tw(s,z,g))/2),y,c,a,z,g);
  S.ring=(x,y,r,c,a)=>{const k=Math.max(8,Math.round(r*7));for(let i=0;i<k;i++){const t=i/k*TAU;S.P(x+Math.cos(t)*r,y+Math.sin(t)*r,c,a)}};
  S.polar=(ang,rad)=>{const c=(n-1)/2;return[c+Math.sin(ang*TAU)*rad*c,c-Math.cos(ang*TAU)*rad*c]};
  S.paint=()=>{if(!S.G)return;const cx=S.cx,ch=S.H/S.rows,cw=S.cw;cx.clearRect(0,0,S.W,S.H);
    for(let y=0;y<S.rows;y++)for(let x=0;x<n;x++){const i=y*n+x;if(!S.M[i])continue;const c=S.G[i];cx.globalAlpha=c?Math.min(1,S.GA[i]):1;cx.drawImage(S.spr[c],x*cw,y*ch,cw,Math.min(cw,ch))}cx.globalAlpha=1};
  return S}
/* 手毬 intro: drawn in dots, falls and bounces (as in Temari) */
function Intro(D){const I={on:false,t0:0,dots:[],chimed:false,fall:2200,onChime:null};
  I.start=async()=>{try{await Promise.race([document.fonts.load('700 56px "Noto Sans JP"','手毬'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
    const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
    g.font='700 58px "Noto Sans JP","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif';g.fillText('手',32,34);g.fillText('毬',96,34);
    const d=document.createElement('canvas');d.width=33;d.height=16;const dg=d.getContext('2d');dg.drawImage(c,0,0,64,64,0,0,16,16);dg.drawImage(c,64,0,64,64,17,0,16,16);
    const px=dg.getImageData(0,0,33,16).data;I.dots=[];for(let y=0;y<16;y++)for(let x=0;x<33;x++)if(px[(y*33+x)*4+3]>95)I.dots.push({c:4+x,r:12+y,d:Math.random()*900});
    if(I.dots.length>=30){I.t0=performance.now();I.on=true}};
  I.draw=now=>{if(!I.on)return false;const t=now-I.t0;if(t>I.fall+1500){I.on=false;return false}const ft=Math.max(0,t-I.fall);
    I.dots.forEach(p=>{let a=Math.min(1,Math.max(0,(t-p.d)/320)),r=p.r;if(ft>0){const u=Math.max(0,ft-p.d*.25)/1000;let y=p.r+34*u*u;if(y>33)y=33-(y-33)*.35;r=y;a*=Math.max(0,1-ft/1300)}
      if(a>0)D.P(p.c,r,1,.25+.75*a)});return true};
  I.tap=()=>{if(!I.on||I.chimed)return false;I.chimed=true;if(I.onChime)I.onChime();const e=performance.now()-I.t0;if(e<I.fall)I.fall=Math.max(e+700,1200);return true};
  return I}
/* a soft FM bell (te-ma-ri, end-of-session) */
function bell(ctx,out,f,t,vel=.4,dec=2.2){const c=ctx.createOscillator(),m=ctx.createOscillator(),mg=ctx.createGain(),g=ctx.createGain();c.frequency.value=f;m.frequency.value=f*3.5;
  mg.gain.setValueAtTime(f*1.6,t);mg.gain.exponentialRampToValueAtTime(f*.05,t+dec);m.connect(mg);mg.connect(c.frequency);c.connect(g);g.connect(out);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dec);c.start(t);m.start(t);c.stop(t+dec+.05);m.stop(t+dec+.05)}
function temari(ctx,out){const t=ctx.currentTime+.03;[659.25,783.99,987.77].forEach((f,i)=>bell(ctx,out,f,t+i*.24,.35))}
function makeIR(ctx,sec){const sr=ctx.sampleRate,n=Math.floor(sec*sr),b=ctx.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=((Math.random()*2-1)-lp)*(.55-.4*t);d[i]=lp*Math.pow(1-t,2.6)}}return b}
/* keys, fit, files, time */
function press(el,fn){el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('dn');fn(e)});['pointerup','pointercancel','pointerleave'].forEach(t=>el.addEventListener(t,()=>el.classList.remove('dn')))}
function hold(el,ms,onTap,onHold){let tm=null,long=false;el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('dn');long=false;tm=setTimeout(()=>{long=true;tm=null;onHold()},ms)});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>el.addEventListener(t,()=>{el.classList.remove('dn');if(tm){clearTimeout(tm);tm=null;if(!long&&t==='pointerup')onTap()}}))}
function fit(dev,w,h,onResize){const go=()=>{const s=Math.min(innerWidth/w,innerHeight/h)*.97;dev.style.transform=`translate(-50%,-50%) scale(${s})`;requestAnimationFrame(()=>onResize&&onResize())};
  addEventListener('resize',go);addEventListener('orientationchange',()=>setTimeout(go,200));go()}
function knob(el,get,set,show){let y0=0,v0=0,on=false;const i=el.querySelector('i'),draw=()=>{i.style.transform=`rotate(${-135+270*get()}deg)`};
  el.addEventListener('pointerdown',e=>{on=true;y0=e.clientY;v0=get();el.setPointerCapture(e.pointerId);show&&show()});
  el.addEventListener('pointermove',e=>{if(!on)return;const d=el.closest('.dev'),sc=d.getBoundingClientRect().height/740;set(clamp(v0+(y0-e.clientY)/(150*sc),0,1));draw();show&&show()});
  ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>on=false));draw();return draw}
async function share(files,title){files=files.filter(Boolean);if(!files.length)return false;
  if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title:title||'Temari'});return true}catch(e){if(e.name==='AbortError')return true}}
  for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}return true}
function wav(pcm,sr){const n=pcm.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){let s=pcm[i];if(pcm instanceof Float32Array)s=Math.round(clamp(s,-1,1)*32767);v.setInt16(44+i*2,s,true)}return new Blob([b],{type:'audio/wav'})}
const pad=n=>String(n).padStart(2,'0');
const mmss=s=>{s=Math.max(0,Math.round(s));return pad(Math.floor(s/60))+':'+pad(s%60)};
const hm=m=>{m=Math.round(m);return m<60?m+'M':Math.floor(m/60)+'H'+(m%60?' '+pad(m%60):'')};
const dayKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const hhmm=ts=>{const d=new Date(ts);return pad(d.getHours())+':'+pad(d.getMinutes())};
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT'],MONTHS=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(t,ms=1600){let el=$('.toast');if(!el){el=document.createElement('div');el.className='toast';$('.dev').appendChild(el)}el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),ms)}
function tabs(onChange){$$('.tab').forEach(b=>press(b,()=>{$$('.tab').forEach(x=>x.classList.toggle('on',x===b));$$('.view').forEach(v=>v.classList.toggle('on',v.dataset.v===b.dataset.v));onChange&&onChange(b.dataset.v)}))}
window.TM={$,$$,clamp,TAU,COL,CSS,Dots,Intro,bell,temari,makeIR,press,hold,fit,knob,share,wav,pad,mmss,hm,dayKey,hhmm,DAYS,MONTHS,esc,toast,tabs};
})();
