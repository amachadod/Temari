/* Temari v2 — playgrounds */
/* ---------- clock ---------- */
const GH=[{e:2,d:1,o:0,v:.55},{e:3,d:-1,o:-1,v:.4},{e:5,d:1,o:1,v:.2},{e:8,d:-1,o:0,v:.3}],ghCol=[-1,-1,-1,-1];let gt=0;
let running=false,touched=false,step=0,nextT=0,curCol=-1,colT=0,colDur=.4;const queue=[];
const stepLen=()=>S.mode==='orbit'?60/S.speed/4:60/S.speed/2;
const orbitNote=k=>note((4-k)*2);
function sched(){
  if(CP.on&&ctx)cpSched();
  if(running&&ctx&&S.mode==='drift'){driftSched();return}
  if(running&&ctx&&S.mode==='chimes'){chimesSched();return}
  if(running&&ctx&&S.mode==='wind'){windSched();return}
  if(running&&ctx&&S.mode==='garden'){
    const tl=stepLen()/2;if(nextT<ctx.currentTime-.25)nextT=ctx.currentTime+.05;
    while(nextT<ctx.currentTime+.12){
      GH.forEach((h,hi)=>{if(gt%h.e)return;const k=Math.floor(gt/h.e),c=h.d>0?k%8:7-k%8;
        for(let r=0;r<8;r++)if(garden[r*8+c]&&thin()){voice(note(7-r)+12*h.o,nextT+hi*.004,h.v*(.85+Math.random()*.3));queue.push({t:nextT,y:'g',r,c,h:hi})}
        queue.push({t:nextT,y:'gh',h:hi,c})});
      gt++;nextT+=tl;
    }
    return;
  }
  if(!running||!ctx||S.mode!=='orbit')return;
  const n=S.mode==='garden'?8:32;
  if(nextT<ctx.currentTime-.25)nextT=ctx.currentTime+.05;
  while(nextT<ctx.currentTime+.12){
    step%=n;
    if(S.mode==='garden'){for(let r=0;r<8;r++)if(garden[r*8+step]){voice(note(7-r),nextT,.5+Math.random()*.25);queue.push({t:nextT,y:'g',r,c:step})}}
    else planets.forEach(p=>{if(p.s===step&&thin()){voice(orbitNote(p.k),nextT,.5+Math.random()*.2);queue.push({t:nextT,y:'o',p})}});
    queue.push({t:nextT,y:'col',c:step,d:stepLen()});
    step=(step+1)%n;nextT+=stepLen();
  }
}
function setRunning(v){if(v&&typeof CP!=='undefined'&&CP.on)cpPlay(false);
  running=v;
  if(v){initAudio();if(ctx){nextT=ctx.currentTime+.06;step=0;gt=0;CH.loops.forEach(L=>{L.c0=0;L.i=0})}if(S.mode==='breathe'){br.t0=performance.now();br.ph=-1}if(S.mode==='tiles')lastDrift=performance.now()}
  else{queue.length=0;curCol=-1;ghCol.fill(-1);breatheStop();driftStop()}
  $('play').textContent=v?'Pause':'Play';lcd();
}

/* ---------- canvases ---------- */
const stage=$('stage'),cv=$('cv'),out=cv.getContext('2d');
const scene=document.createElement('canvas'),cx=scene.getContext('2d');
const mc=document.createElement('canvas'),mcx=mc.getContext('2d');
const pc=document.createElement('canvas'),pcx=pc.getContext('2d',{willReadFrequently:true});
let W=1,H=1,dpr=1;
const ro=new ResizeObserver(()=>{dpr=Math.min(devicePixelRatio||1,2);W=Math.max(1,Math.round(stage.clientWidth*dpr));H=Math.max(1,Math.round(stage.clientHeight*dpr));cv.width=scene.width=W;cv.height=scene.height=H;cx.fillStyle='#0d0b14';cx.fillRect(0,0,W,H);initRiver()});
ro.observe(stage);
const blooms=[],parts=[];let energy=0;
function bloom(x,y,ci,big=1){
  blooms.push({x,y,ci,r:6*dpr,a:1,big});
  for(let k=0;k<10*big;k++)parts.push({x,y,ci,vx:(Math.random()-.5)*1.6*dpr,vy:(-Math.random()*1.6-.2)*dpr,a:1,s:(Math.random()*2+1)*dpr});
  energy=Math.min(1,energy+.22);if(parts.length>500)parts.splice(0,parts.length-500);
}
const GCOLS=()=>zen?Math.max(14,Math.round(stage.clientWidth/14)):S.fmt==='vt'?23:33;
const isGly=()=>S.look==='glyph'||S.look==='void'||S.look==='alu';const round=()=>isGly()&&S.fmt==='sq'&&!zen;let zen=false;const touchDev=matchMedia('(pointer:coarse)').matches;
const oAng=()=>{const a=screen.orientation&&typeof screen.orientation.angle==='number'?screen.orientation.angle:typeof window.orientation==='number'?window.orientation:90;return((a%360)+360)%360};
/* orientation lock: normal Temari stays upright on the phone, Keys stays horizontal; returns the rotation in degrees */
const RD=()=>{if(zen||!touchDev)return 0;const land=innerWidth>innerHeight;if(S.wide)return land?0:90;if(!land)return 0;return oAng()===270?90:-90};
const ROT=()=>RD()!==0,cY=e=>{const r=RD();return r===90?-e.clientX:r===-90?e.clientX:e.clientY};
const box=()=>{if(S.disp==='glyph'&&round()&&S.fmt==='sq'){const c=W/33;return{x:5*c,y:5*c,s:24*c}}const s=Math.min(W,H)*(round()?.66:.9);return{x:(W-s)/2,y:(H-s)/2,s}};
function dot(x,y,r,fill){cx.fillStyle=fill;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()}
function glow(x,y,r,ci,a){const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col(ci,a));g.addColorStop(1,col(ci,0));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()}
function rr(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)}

/* Garden */
const hitT=new Array(64).fill(0);
const gardenXY=(r,c)=>{const b=box(),cs=b.s/8;return[b.x+(c+.5)*cs,b.y+(r+.5)*cs]};
let paintVal=true,paintLast=-1;
const gardenAt=(x,y)=>{const b=box(),c=Math.floor((x-b.x)/b.s*8),r=Math.floor((y-b.y)/b.s*8);return c<0||c>7||r<0||r>7?-1:r*8+c};
function gardenDrag(x,y){const i=gardenAt(x,y);if(i<0||i===paintLast)return;paintLast=i;if(garden[i]===paintVal)return;garden[i]=paintVal;save();if(paintVal&&ctx){const r=i>>3;voice(note(7-r),ctx.currentTime+.01,.4);bloom(...gardenXY(r,i&7),r);hitT[i]=performance.now()}}
function gardenTap(x,y){
  const i=gardenAt(x,y);if(i<0)return;const r=i>>3,c=i&7;garden[i]=!garden[i];paintVal=garden[i];paintLast=i;save();
  if(garden[i]&&ctx){voice(note(7-r),ctx.currentTime+.01,.45);bloom(...gardenXY(r,c),r);hitT[i]=performance.now()}
}
function drawGarden(now){
  const b=box(),cs=b.s/8;
  if(running)ghCol.forEach((c,h)=>{if(c>=0){cx.fillStyle=`rgba(255,255,255,${[.06,.04,.03,.025][h]})`;cx.fillRect(b.x+c*cs,b.y,cs,b.s);dot(b.x+(c+.5)*cs,b.y-cs*.28,cs*.05,`rgba(255,255,255,${[.9,.6,.45,.35][h]})`)}});
  for(let i=0;i<64;i++){
    const r=i>>3,c=i&7,[x,y]=gardenXY(r,c),on=garden[i],h=Math.max(0,1-(now-hitT[i])/260),ph=running&&ghCol.includes(c);
    const rad=cs*(on?.2:.07)*(1+h*.55);
    if(on)glow(x,y,rad*2.6,r,.3+h*.3);
    dot(x,y,rad,col(r,on?1:ph?.45:.2));
  }
}

/* Orbit */
const orb=()=>({x:W/2,y:H/2,R:Math.min(W,H)*.44});
const ringR=k=>.3+.175*k;
const planetXY=p=>{const o=orb(),a=p.s/32*Math.PI*2,r=o.R*ringR(p.k);return[o.x+Math.sin(a)*r,o.y-Math.cos(a)*r]};
function orbitAt(x,y){const o=orb(),d=Math.hypot(x-o.x,y-o.y)/o.R,k=Math.round((d-.3)/.175);if(k<0||k>4||Math.abs(d-ringR(k))>.09)return null;let a=Math.atan2(x-o.x,-(y-o.y));if(a<0)a+=Math.PI*2;return{k,s:Math.round(a/(Math.PI*2)*32)%32}}
let orbLast='';
function orbitDrag(x,y){const q=orbitAt(x,y);if(!q||orbLast===q.k+'-'+q.s)return;orbLast=q.k+'-'+q.s;if(planets.some(p=>p.k===q.k&&p.s===q.s))return;const p={k:q.k,s:q.s,h:performance.now()};planets.push(p);if(ctx){voice(orbitNote(q.k),ctx.currentTime+.01,.4);bloom(...planetXY(p),q.k)}save()}
function orbitTap(x,y){
  const q=orbitAt(x,y);if(!q)return;const{k,s}=q;orbLast=k+'-'+s;
  const ex=planets.findIndex(p=>p.k===k&&p.s===s);
  if(ex>=0)planets.splice(ex,1);else{const p={k,s,h:performance.now()};planets.push(p);if(ctx){voice(orbitNote(k),ctx.currentTime+.01,.45);bloom(...planetXY(p),k)}}
  save();
}
let lastAng=0;
function drawOrbit(now){
  const o=orb();cx.lineWidth=1*dpr;
  for(let k=0;k<5;k++){cx.strokeStyle=col(k,.13);cx.beginPath();cx.arc(o.x,o.y,o.R*ringR(k),0,7);cx.stroke()}
  for(let s=0;s<32;s++){const a=s/32*Math.PI*2;dot(o.x+Math.sin(a)*o.R*1.06,o.y-Math.cos(a)*o.R*1.06,(s%8?1:2)*dpr,'rgba(255,255,255,.18)')}
  if(running&&ctx&&curCol>=0)lastAng=Math.PI*2*((curCol+Math.min(1,(ctx.currentTime-colT)/colDur))/32);
  const a=lastAng;
  for(let k=0;k<8;k++){cx.fillStyle='rgba(255,255,255,.022)';cx.beginPath();cx.moveTo(o.x,o.y);cx.arc(o.x,o.y,o.R*1.02,a-Math.PI/2-.06*(k+1),a-Math.PI/2);cx.closePath();cx.fill()}
  cx.strokeStyle=col(2,.6);cx.lineWidth=1.5*dpr;cx.beginPath();cx.moveTo(o.x,o.y);cx.lineTo(o.x+Math.sin(a)*o.R*1.02,o.y-Math.cos(a)*o.R*1.02);cx.stroke();
  const sc=(Math.min(W,H)/(560*dpr))**.5;
  planets.forEach(p=>{const[x,y]=planetXY(p),h=Math.max(0,1-(now-p.h)/300),r=(6+3*h)*dpr*sc;glow(x,y,r*4,p.k,.35+h*.3);dot(x,y,r,col(p.k,1))});
  dot(o.x,o.y,3*dpr,'rgba(255,255,255,.5)');
}

/* River */
let flow=[],petals=[],riverT=0,riverInit=false;const POSTS=[.3,.55,.8];
const newPetal=(x,y)=>({x,y,px:x,ri:Math.floor(Math.random()*8),b:Math.random()*6,h:0});
function initRiver(){flow=Array.from({length:170},()=>({x:Math.random()*W,y:Math.random()*H}));if(!riverInit){riverInit=true;for(let k=0;k<5;k++)petals.push(newPetal(Math.random()*W*.5,H*(.15+.7*Math.random())))}}
const fv=(x,y)=>{const base=(S.speed/70)*1.2*dpr*(running?1:.12);return[base*(1+.35*Math.sin(y/H*6+riverT*.4)),base*.25*Math.sin(x/W*5+riverT*.3)]};
let rLast=[0,0];
function riverDrag(x,y){if(Math.hypot(x-rLast[0],y-rLast[1])<40*dpr)return;riverTap(x,y)}
function riverTap(x,y){rLast=[x,y];
  petals.push(newPetal(x,y));if(petals.length>22)petals.shift();
  if(ctx){const band=Math.max(0,Math.min(6,Math.floor((1-y/H)*7)));voice(note(band+3),ctx.currentTime+.01,.22,'kalimba')}
  blooms.push({x,y,ci:4,r:4*dpr,a:.8,big:1});
}
function drawRiver(now){
  riverT+=1/60;
  cx.lineWidth=1.2*dpr;cx.strokeStyle=col(5,.22);cx.beginPath();
  flow.forEach(p=>{const[vx,vy]=fv(p.x,p.y);cx.moveTo(p.x,p.y);cx.lineTo(p.x+vx*7,p.y+vy*7);p.x+=vx;p.y+=vy;if(p.x>W){p.x=-10;p.y=Math.random()*H}if(p.y<0)p.y+=H;if(p.y>H)p.y-=H});
  cx.stroke();
  cx.setLineDash([3*dpr,9*dpr]);cx.lineWidth=1*dpr;
  POSTS.forEach((px,i)=>{cx.strokeStyle=col(i*3,.25);cx.beginPath();cx.moveTo(px*W,H*.06);cx.lineTo(px*W,H*.94);cx.stroke();dot(px*W,H*.05,3*dpr,col(i*3,.7))});
  cx.setLineDash([]);
  petals.forEach(p=>{
    const[vx,vy]=fv(p.x,p.y);p.px=p.x;p.x+=vx*.8;p.y+=vy*.8+Math.sin(now/900+p.b)*.15*dpr;
    if(running&&ctx)POSTS.forEach((px,i)=>{if(p.px<px*W&&p.x>=px*W&&thin()){const band=Math.max(0,Math.min(6,Math.floor((1-p.y/H)*7)));voice(note(band+i),ctx.currentTime+.005,.45);bloom(p.x,p.y,p.ri,.8);p.h=now}});
    if(p.x>W+20)p.x=-20;
    const h=Math.max(0,1-(now-p.h)/400),s=(1+h*.6)*dpr*Math.max(1,Math.min(W,H)/(500*dpr));
    glow(p.x,p.y,16*s,p.ri,.35+h*.3);
    cx.fillStyle=col(p.ri,.95);cx.beginPath();cx.ellipse(p.x,p.y,7*s,4*s,Math.sin(now/1200+p.b)*.6,0,7);cx.fill();
  });
}

/* Tiles */
let latched=[],lastDrift=0;
const TB=[0,2,4,1,3,5,2,4,6,0,3,5,1,4,6,2];
const tileRect=i=>{if(S.disp==='glyph'&&round()&&S.fmt==='sq'){const c=W/33,b=box();return[b.x+(i&3)*6*c,b.y+(i>>2)*6*c,5*c]}const b=box(),g=b.s*.03,ts=(b.s-g*3)/4,c=i&3,r=i>>2;return[b.x+c*(ts+g),b.y+r*(ts+g),ts]};
function tileOn(i){if(!ctx)return;if(latched.length>=3){const o=latched.shift();o.rel(4)}const b=TB[i],rels=[b-5,b-3,b-1].map((k,j)=>hold(note(k),.055-j*.008,1.8,1,.9));latched.push({i,rel:r=>rels.forEach(f=>f(r))});const[x,y,ts]=tileRect(i);bloom(x+ts/2,y+ts/2,i,1.4)}
function tileOff(i){const k=latched.findIndex(l=>l.i===i);if(k>=0){latched[k].rel(4);latched.splice(k,1)}}
function releaseTiles(){latched.forEach(l=>l.rel(3));latched=[]}
let tLast=-1;
const tileAt=(x,y)=>{for(let i=0;i<16;i++){const[tx,ty,ts]=tileRect(i);if(x>=tx&&x<=tx+ts&&y>=ty&&y<=ty+ts)return i}return -1};
function tilesDrag(x,y){const i=tileAt(x,y);if(i<0||i===tLast)return;tLast=i;if(!latched.some(l=>l.i===i))tileOn(i)}
function tilesTap(x,y){tLast=tileAt(x,y);for(let i=0;i<16;i++){const[tx,ty,ts]=tileRect(i);if(x>=tx&&x<=tx+ts&&y>=ty&&y<=ty+ts){latched.some(l=>l.i===i)?tileOff(i):tileOn(i);return}}}
function drawTiles(now){
  if(running&&ctx&&now-lastDrift>9000){lastDrift=now;let i;do{i=Math.floor(Math.random()*16)}while(latched.some(l=>l.i===i));if(latched.length>=2){const o=latched.shift();o.rel(5)}tileOn(i)}
  latched.forEach(l=>{const[x,y,ts]=tileRect(l.i);glow(x+ts/2,y+ts/2,Math.max(W,H)*.7,l.i,.06)});
  for(let i=0;i<16;i++){
    const[x,y,ts]=tileRect(i),on=latched.some(l=>l.i===i),br=.5+.5*Math.sin(now/1000*1.3+i);
    rr(cx,x,y,ts,ts,ts*.18);cx.fillStyle=col(i,on?.2+.22*br:.06);cx.fill();
    cx.lineWidth=(on?2:1)*dpr;cx.strokeStyle=col(i,on?.9:.22);cx.stroke();
    if(on)glow(x+ts/2,y+ts/2,ts*.5,i,.35*br);
  }
}

/* Breathe */
const br={t0:0,ph:-1,rel:null,n:0};const PH=[['Breathe in',4],['Hold',2],['Breathe out',6]];
function breatheStop(){if(br.rel){br.rel(2);br.rel=null}}
function drawBreathe(now){
  const o=orb();let s=.35,label='Press Play',count='';
  if(running&&ctx){
    const tc=((now-br.t0)/1000)%12;let ph=0,acc=0;while(tc>=acc+PH[ph][1]){acc+=PH[ph][1];ph++}
    const p=(tc-acc)/PH[ph][1],e=.5-.5*Math.cos(Math.PI*p);
    if(ph!==br.ph){br.ph=ph;
      if(ph===0){breatheStop();const r=[0,2,4].map((k,j)=>hold(note(k)-12,.05-j*.01,3.5,1,.6));br.rel=t=>r.forEach(f=>f(t));br.n++}
      if(ph===2){breatheStop();voice(note(4),ctx.currentTime+.01,.35,'bell');bloom(o.x,o.y,4,2)}}
    s=ph===0?.35+.65*e:ph===1?1:1-.65*e;label=PH[ph][0];count=String(Math.ceil(PH[ph][1]*(1-p)));
  }
  const r=o.R*(.35+.6*s)*(round()?.85:1);
  glow(o.x,o.y,r*1.5,4,.18);glow(o.x,o.y,r,2,.25);
  cx.strokeStyle=col(4,.6);cx.lineWidth=2*dpr;cx.beginPath();cx.arc(o.x,o.y,r,0,7);cx.stroke();
  for(let k=0;k<3;k++){const a=now/1000*.4+k*2.094;dot(o.x+Math.cos(a)*r,o.y+Math.sin(a)*r,3*dpr,col(k*2,.9))}
  if(S.disp==='smooth'){
    cx.fillStyle='rgba(239,234,247,.95)';cx.textAlign='center';cx.textBaseline='middle';
    const fs=Math.min(W,H)*.06;cx.font=`600 ${fs}px Inter, sans-serif`;cx.fillText(label,o.x,o.y-(count?fs*.4:0));
    if(count){cx.font=`400 ${fs*.6}px Silkscreen, monospace`;cx.fillStyle='rgba(239,234,247,.6)';cx.fillText(count,o.x,o.y+fs*.6)}
  }
}


/* Drift: self-playing tape loops of unequal length (Music for Airports idea) */
const DR={loops:[],bass:null,bassOsc:null,nextBass:0,bj:0,nextBreath:0,nextPulse:0,ps:0,pulse:[]};
const euclid=(k,n)=>Array.from({length:n},(_,i)=>Math.floor(i*k/n)!==Math.floor((i-1)*k/n));
function newPiece(){
  const pool=[0,1,2,3,4,5,6,7,8,9].sort(()=>Math.random()-.5).slice(0,6).sort((a,b)=>b-a);
  const base=[17.8,20.1,23.4,26.6,29.9,31.9].sort(()=>Math.random()-.5);
  DR.loops=pool.map((n,i)=>({n,P:base[i]*(.85+Math.random()*.3),next:0,last:0,muted:false,h:0}));
  DR.pulse=euclid(3+Math.floor(Math.random()*3),11+Math.floor(Math.random()*4)*2);DR.ps=0;
}
newPiece();
function driftSched(){
  const now=ctx.currentTime,k=70/S.speed;
  DR.loops.forEach((L,i)=>{
    if(!L.next){L.next=now+.4+Math.random()*L.P*k*.6;L.last=now}
    while(L.next<now+.12){if(!L.muted&&thin()){voice(note(L.n),L.next,.32+Math.random()*.15);queue.push({t:L.next,y:'d',i})}L.last=L.next;L.next+=L.P*k}
  });
  if(!DR.bassOsc){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=hz(note(0)-24);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.07,now+6);o.connect(g);g.connect(dry);o.start();DR.bassOsc=o;DR.bass=g;DR.nextBass=now+16}
  if(now>DR.nextBass){const seq=[0,3,1,0,4,2];DR.bj=(DR.bj+1)%seq.length;DR.bassOsc.frequency.setTargetAtTime(hz(note(seq[DR.bj])-24),now,1.8);DR.nextBass=now+(14+Math.random()*6)*k}
  if(now>DR.nextBreath){const L=DR.loops[Math.floor(Math.random()*DR.loops.length)];const h=hold(note(L.n)-12,.03,5,1,.45);setTimeout(()=>h(7),9000);DR.nextBreath=now+(10+Math.random()*8)*k}
  if(!DR.nextPulse)DR.nextPulse=now+.2;
  while(DR.nextPulse<now+.12){if(DR.pulse[DR.ps]&&!S.kankyo)voice(note(4)+12,DR.nextPulse,.07,'kalimba');DR.ps=(DR.ps+1)%DR.pulse.length;DR.nextPulse+=60/S.speed/2}
}
function driftStop(){
  if(DR.bassOsc&&ctx){const n=ctx.currentTime;DR.bass.gain.cancelScheduledValues(n);DR.bass.gain.setValueAtTime(DR.bass.gain.value,n);DR.bass.gain.linearRampToValueAtTime(0,n+3);DR.bassOsc.stop(n+3.1)}
  DR.bassOsc=null;DR.loops.forEach(L=>L.next=0);DR.nextPulse=0;DR.nextBreath=0;
}
const ringD=i=>.24+.13*i,ringPos=i=>S.disp==='glyph'&&round()?.2+.15*i:ringD(i)*(round()?.8:1);
function driftTap(x,y){
  const o=orb(),d=Math.hypot(x-o.x,y-o.y)/o.R;
  if(d<.16){driftStop();newPiece();if(!running){touched=true;setRunning(true)}say('New piece',1500);return}
  const i=S.disp==='glyph'&&round()?Math.round((d-.2)/.15):Math.round((d/(round()?.8:1)-.24)/.13);if(i<0||i>5)return;
  const L=DR.loops[i];L.muted=!L.muted;say(L.muted?'Loop muted':'Loop back in',1200);
}
function drawDrift(now){
  const o=orb(),t=now/1000,k=70/S.speed;
  glow(o.x,o.y,o.R*(.28+.06*Math.sin(t/3)),2,.14);
  DR.loops.forEach((L,i)=>{
    const r=o.R*ringPos(i);
    cx.lineWidth=1*dpr;cx.strokeStyle=col(i,L.muted?.06:.18);cx.setLineDash(L.muted?[2*dpr,8*dpr]:[]);cx.beginPath();cx.arc(o.x,o.y,r,0,7);cx.stroke();cx.setLineDash([]);
    let ph=0;if(running&&ctx&&L.last){ph=((ctx.currentTime-L.last)/(L.P*k))%1}
    const a=ph*Math.PI*2-Math.PI/2,bx=o.x+Math.cos(a)*r,by=o.y+Math.sin(a)*r,h=Math.max(0,1-(now-L.h)/600);
    if(!L.muted)glow(bx,by,10*dpr*(1+h),i,.35+.3*h);
    dot(bx,by,(3+2*h)*dpr,col(i,L.muted?.25:1));
    dot(o.x,o.y-r,1.5*dpr,col(i,.5));
  });
  dot(o.x,o.y,4*dpr,'rgba(255,255,255,.55)');
}

/* Ink: strum strings by dragging */
const INK={n:12,vib:new Array(12).fill(0),vx:new Array(12).fill(0),last:null,trail:[]};
const strY=j=>H*(.08+.84*j/(INK.n-1));
function pluck(j,v,x){if(ctx)voice(note(INK.n-1-j),ctx.currentTime+.005,v);INK.vib[j]=1;INK.vx[j]=x;bloom(x,strY(j),j,.5)}
function inkTap(x,y){INK.last=[x,y];let j=0,b=1e9;for(let i=0;i<INK.n;i++){const d=Math.abs(strY(i)-y);if(d<b){b=d;j=i}}pluck(j,.45,x);INK.trail.push({x,y,a:1})}
function inkDrag(x,y){
  const l=INK.last;if(!l){INK.last=[x,y];return}
  for(let j=0;j<INK.n;j++){const sy=strY(j);if((l[1]<sy&&y>=sy)||(l[1]>sy&&y<=sy)){const f=(sy-l[1])/(y-l[1]);pluck(j,Math.min(.75,.25+Math.abs(y-l[1])/(40*dpr)),l[0]+(x-l[0])*f)}}
  INK.trail.push({x,y,a:1});if(INK.trail.length>80)INK.trail.shift();INK.last=[x,y];
}
function inkUp(){INK.last=null}
function drawInk(now){
  for(let j=0;j<INK.n;j++){
    const y=strY(j),v=INK.vib[j];cx.strokeStyle=col(j,.18+.6*v);cx.lineWidth=(1+v*1.5)*dpr;cx.beginPath();
    for(let x=0;x<=W;x+=W/40){const env=Math.exp(-Math.pow((x-INK.vx[j])/(W*.35),2));const yy=y+Math.sin(x/W*Math.PI*6+now/25)*v*7*dpr*env;x?cx.lineTo(x,yy):cx.moveTo(x,yy)}
    cx.stroke();INK.vib[j]*=.94;
  }
  for(let i=1;i<INK.trail.length;i++){const a=INK.trail[i-1],b=INK.trail[i];cx.strokeStyle=`rgba(255,255,255,${b.a*.5})`;cx.lineWidth=3*dpr*b.a;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
  INK.trail.forEach(p=>p.a*=.95);while(INK.trail.length&&INK.trail[0].a<.03)INK.trail.shift();
}
/* Chimes: three unsynced loops (5, 7, 11 bars), ~75% note chance, soft random velocity — inspired by Hiroshi Yoshimura's kankyō ongaku */
const CH={loops:[],sw:new Array(7).fill(0),h:new Array(7).fill(0),lastX:null};
function newChimes(){CH.loops=[[5,[0,1,2,3]],[7,[2,3,4,5]],[11,[3,4,5,6]]].map(([bars,pool])=>{const beats=bars*4,n=Math.round(bars*1.2),ev=[];
  for(let k=0;k<n;k++)ev.push({b:Math.floor(Math.random()*beats*2)/2,r:pool[Math.floor(Math.random()*pool.length)]});ev.sort((a,b)=>a.b-b.b);return{beats,ev,i:0,c0:0}})}
newChimes();
const chNote=r=>note(r+3);
function chimesSched(){const beat=60/S.speed,now=ctx.currentTime;
  CH.loops.forEach(L=>{if(!L.ev.length)return;if(!L.c0)L.c0=now+.05;let g=0;
    while(g++<64){const e=L.ev[L.i],t=L.c0+e.b*beat;if(t>now+.15)break;
      if(t>=now-.05&&Math.random()<.75&&thin()){voice(chNote(e.r),t,.28+Math.random()*.3);queue.push({t,y:'ch',r:e.r})}
      L.i++;if(L.i>=L.ev.length){L.i=0;L.c0+=L.beats*beat}}})}
const chGeo=()=>{const b=box();return{b,bar:b.y+b.s*.06,x:k=>b.x+b.s*(.1+.8*k/6),len:k=>b.s*(.86-.075*k)}};
function strike(r,v=.45){if(ctx)voice(chNote(r),ctx.currentTime+.005,v);CH.h[r]=performance.now();CH.sw[r]=1;const g=chGeo();bloom(g.x(r),g.bar+g.len(r),r,.7)}
function chimesTap(x,y){const g=chGeo();if(y<g.bar+g.b.s*.05&&y>g.b.y-g.b.s*.08){newChimes();CH.loops.forEach(L=>L.c0=0);say('New chimes',1500);return}
  let k=Math.round((x-g.b.x-g.b.s*.1)/(g.b.s*.8)*6);if(k<0||k>6)return;if(Math.abs(x-g.x(k))<g.b.s*.07&&y<g.bar+g.len(k)+g.b.s*.06)strike(k);CH.lastX=x}
function chimesDrag(x,y){const g=chGeo(),lx=CH.lastX;CH.lastX=x;if(lx==null)return;for(let k=0;k<7;k++){const rx=g.x(k);if((lx-rx)*(x-rx)<0&&y<g.bar+g.len(k)+g.b.s*.06)strike(k,.38)}}
function drawChimes(now){const g=chGeo();cx.lineCap='round';
  cx.strokeStyle='rgba(255,255,255,.5)';cx.lineWidth=3*dpr;cx.beginPath();cx.moveTo(g.b.x+g.b.s*.04,g.bar);cx.lineTo(g.b.x+g.b.s*.96,g.bar);cx.stroke();
  for(let k=0;k<7;k++){const h=Math.max(0,1-(now-CH.h[k])/900),sw=Math.sin(now/140+k)*CH.sw[k]*g.b.s*.03;CH.sw[k]*=.985;
    cx.strokeStyle=col(k,.35+.6*h);cx.lineWidth=(4+2*h)*dpr;cx.beginPath();cx.moveTo(g.x(k),g.bar);cx.lineTo(g.x(k)+sw,g.bar+g.len(k));cx.stroke();
    if(h>0)glow(g.x(k)+sw,g.bar+g.len(k),24*dpr,k,.4*h)}
  cx.lineCap='butt'}
/* Wind: an endless melody from 1/f (pink) noise, like wind or a stream. Voss-McCartney dice change every 1, 2, 4, 8, 16 steps,
   so notes mostly stay near and sometimes leap. A slower pink 'gust' sets how many notes and how loud. Touch steers it. */
const WD={d:[.5,.5,.5,.5,.5],gd:[.5,.5,.5,.5],k:0,g:.4,gt:null,dir:0,t0:0,last:6,leaves:[],tl:0};
function windSched(){const st=60/S.speed/2,now=ctx.currentTime;if(!WD.t0||WD.t0<now-.25)WD.t0=now+.05;
  while(WD.t0<now+.15){const t=WD.t0;WD.k++;
    for(let i=0;i<5;i++)if(WD.k%(1<<i)===0)WD.d[i]=Math.random();
    for(let i=0;i<4;i++)if(WD.k%(4<<i)===0)WD.gd[i]=Math.random();
    const nat=WD.gd.reduce((a,b)=>a+b)/4,tg=WD.gt!=null?WD.gt:nat;WD.g+=(tg-WD.g)*.12;
    if(Math.random()<.1+.5*WD.g&&thin()){const p=WD.d.reduce((a,b)=>a+b)/5;let i=Math.round(1+p*10+WD.dir*3);
      if(Math.abs(i-WD.last)>4&&Math.random()<.65)i=WD.last+Math.sign(i-WD.last)*2;WD.last=i;
      voice(note(i),t,.16+.32*WD.g*(.5+Math.random()*.5));queue.push({t,y:'w',i})}
    if(WD.k%32===0&&Math.random()<.7){voice(note(Math.random()<.7?0:4)-12,t,.2);queue.push({t,y:'w',i:-1})}
    WD.t0+=st*(Math.random()<.18?1.5:1)}}
const wdGeo=()=>{const b=box();return{b,base:b.y+b.s*.9,x:k=>b.x+b.s*(.16+.68*k/10),len:k=>b.s*(.22+.12*Math.sin(k*2.3)+.06*(k%3))}};
function wdBend(k,now){return(.12+.55*WD.g)*(WD.dir<-.15?-1:1)*(1+.35*Math.sin(now/650+k*.9))}
function wdLeaf(i,now){const g=wdGeo(),y=i<0?g.base-g.b.s*.04:g.base-g.b.s*(.12+Math.min(1,Math.max(0,i/12))*.6),x=g.b.x+g.b.s*(WD.dir<-.15?.85:.15)+Math.random()*g.b.s*.1*(WD.dir<-.15?-1:1);
  WD.leaves.push({x,y,h:now,big:i<0});if(WD.leaves.length>24)WD.leaves.shift();bloom(x,y,i<0?0:((i%8)+8)%8,i<0?1.1:.6)}
function wdStep(now){const dt=Math.min(.05,(now-(WD.tl||now))/1000);WD.tl=now;const g=wdGeo(),sp=g.b.s*(.04+.22*WD.g)*(WD.dir<-.15?-1:1);
  WD.leaves.forEach(l=>{l.x+=sp*dt;l.y+=Math.sin(now/400+l.h)*g.b.s*.0015});WD.leaves=WD.leaves.filter(l=>l.x>g.b.x-10&&l.x<g.b.x+g.b.s+10&&now-l.h<9000)}
function windTouch(x,y){const b=box();WD.dir=Math.max(-1,Math.min(1,((x-b.x)/b.s-.5)*2));WD.gt=Math.max(0,Math.min(1,1-(y-b.y)/b.s))}
function windTap(x,y){initAudio();touched=true;windTouch(x,y);if(!running)setRunning(true);
  if(ctx){const t=ctx.currentTime+.01,i0=Math.round(3+WD.dir*3+WD.gt*4);for(let j=0;j<3;j++){voice(note(i0+j*2),t+j*.12,.22+.12*WD.gt);queue.push({t:t+j*.12,y:'w',i:i0+j*2})}}}
function drawWind(now){wdStep(now);const g=wdGeo();cx.lineCap='round';
  for(let k=0;k<11;k++){const L=g.len(k),bd=wdBend(k,now),x0=g.x(k);cx.strokeStyle=col(k,.45);cx.lineWidth=3*dpr;cx.beginPath();cx.moveTo(x0,g.base);
    cx.quadraticCurveTo(x0+bd*L*.2,g.base-L*.6,x0+bd*L*.7,g.base-L*Math.cos(bd*.8));cx.stroke()}
  WD.leaves.forEach((l,i)=>{const a=Math.max(0,1-(now-l.h)/9000);glow(l.x,l.y,(l.big?30:16)*dpr,i,.5*a)});cx.lineCap='butt'}
const MODES={chimes:{tap:chimesTap,drag:chimesDrag,up:()=>{CH.lastX=null},draw:drawChimes,fade:.2},drift:{tap:driftTap,draw:drawDrift,fade:.14},ink:{tap:inkTap,drag:inkDrag,up:inkUp,draw:drawInk,fade:.18},garden:{tap:gardenTap,drag:gardenDrag,draw:drawGarden,fade:.16},orbit:{tap:orbitTap,drag:orbitDrag,draw:drawOrbit,fade:.2},river:{tap:riverTap,drag:riverDrag,draw:drawRiver,fade:.2},tiles:{tap:tilesTap,drag:tilesDrag,draw:drawTiles,fade:.14},wind:{tap:windTap,drag:windTouch,up:()=>{WD.gt=null},draw:drawWind,fade:.16},breathe:{tap:()=>{touched=true;setRunning(!running)},draw:drawBreathe,fade:.12}};
