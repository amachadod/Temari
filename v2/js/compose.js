/* Temari v2 — compose */
/* ---------- Compose: a feeling, a pace, four parts. Temari writes the music in scale, forever ---------- */
const CPL=[{n:'Ground',o:['Glow','Warm','Water','Rain','Off']},{n:'Melody',o:['Bells','Koto','E.Piano','Kalimba','Off']},{n:'Sparkle',o:['Glass','Mallet','Chimes','Off']},{n:'Breeze',o:['Flute','Wind','Shine','Off']}];
const CPS={Glow:'glow',Warm:'warm',Bells:'bell',Koto:'koto','E.Piano':'epiano',Kalimba:'kalimba',Glass:'glass',Mallet:'mallet',Chimes:'bell',Flute:'shaku',Shine:'glow'},CPA={Water:'water',Rain:'rain',Wind:'wind'};
const FEEL=[['dawn','Calm'],['dream','Dreamy'],['dusk','Night'],['kyoto','Zen'],['island','Sunny'],['mist','Rainy'],['snow','Snow'],['ocean','Ocean'],['cave','Deep']],PACE=[['Slow',52],['Gentle',68],['Flowing',86]];
const CP={on:false,opt:[0,0,0,0],vol:[80,80,80,80],next:0,step:0,mel:5,amb:{},pace:0};
if(saved.cp&&Array.isArray(saved.cp.opt)&&saved.cp.opt.length===4){CP.opt=saved.cp.opt.map((v,l)=>Math.max(0,Math.min(CPL[l].o.length-1,v|0)));if(Array.isArray(saved.cp.vol))CP.vol=saved.cp.vol.map(v=>Math.max(0,Math.min(100,+v||80)));CP.pace=Math.max(0,Math.min(2,saved.cp.pace|0))}
const cpName=l=>CPL[l].o[CP.opt[l]];
function cpLabels(){document.querySelectorAll('.cpk').forEach(b=>{const l=+b.dataset.l,n=cpName(l);b.querySelector('b').textContent=n;b.classList.toggle('off',n==='Off');b.style.setProperty('--lv',CP.vol[l]/100)});
  save();const f=FEEL.find(x=>x[0]===S.mood);$('cpFeel').querySelector('b').textContent=f?f[1]:MOODS[S.mood].n;$('cpPace').querySelector('b').textContent=PACE[CP.pace][0]}
function cpAmb(){const want=new Set(CP.on?[0,1,2,3].map(l=>CPA[cpName(l)]).filter(Boolean):[]);
  Object.values(CPA).forEach(k=>{if(want.has(k)&&!CP.amb[k]&&!amb[k]){ambOn(k);CP.amb[k]=true}else if(!want.has(k)&&CP.amb[k]){ambOff(k);delete CP.amb[k]}})}
function cpHit(l,m,t,v,snd){if(!thin())return;voice(m,t,v*CP.vol[l]/80,snd);queue.push({t,y:'cp',l})}
function cpSched(){const st=60/S.speed/2,now=ctx.currentTime;if(CP.next<now-.25)CP.next=now+.05;
  while(CP.next<now+.12){const t=CP.next,k=CP.step,r=Math.random;
    const b=CPS[cpName(0)];if(b&&k%16===0){cpHit(0,note(0),t,.34,b);if(r()<.6)cpHit(0,note(2),t+.05,.26,b)}
    const m=CPS[cpName(1)];if(m&&k%2===0&&r()<.26){CP.mel=Math.max(3,Math.min(11,CP.mel+Math.round((r()-.5)*4)));cpHit(1,note(CP.mel),t,.32+r()*.2,m)}
    const x=CPS[cpName(2)];if(x){if(cpName(2)==='Chimes'){if(k%3===0&&r()<.3)cpHit(2,note(8+Math.floor(r()*5)),t,.22+r()*.15,x)}else if(k%4===2&&r()<.3)cpHit(2,note(7+Math.floor(r()*5)),t,.22+r()*.15,x)}
    const a=CPS[cpName(3)];if(a&&k%32===8&&r()<.7)cpHit(3,note(7+Math.floor(r()*3))+(cpName(3)==='Shine'?12:0),t,.26,a);
    if(k%16===0)[0,1,2,3].forEach(l=>{if(CPA[cpName(l)])queue.push({t,y:'cp',l})});
    CP.step++;CP.next+=st}}
const cpR=l=>[.92,.68,.46,.24][l];
function cpPlay(v){initAudio();if(!ctx)return;if(v&&running)setRunning(false);CP.on=v;if(v){CP.next=ctx.currentTime+.08;CP.step=0}cpAmb();$('cpPlay').textContent=v?'Stop':'Play';lcd()}
function setCompose(v){if(v&&S.studio)setStudio(false);S.compose=v;dev.classList.toggle('compose',v);
  lcd();if(v){if(!FEEL.some(x=>x[0]===S.mood))setMood('dawn');CP.pace=PACE.reduce((b,p,i)=>Math.abs(p[1]-S.speed)<Math.abs(PACE[b][1]-S.speed)?i:b,0);cpLabels();
    if(S.tourDone&&!tourOn)say('Pick a feeling, press Play. Tap a part to change it.',4000)}
  else{cpPlay(false);if(rec)stopRec()}requestAnimationFrame(fit)}
function cpTap(x,y){const o=orb(),snd=CPS[cpName(1)]||'bell',m=note(2+Math.floor(Math.max(0,Math.min(.99,1-y/H))*10));voice(m,ctx.currentTime+.005,.42,snd);bloom(x,y,Math.floor(Math.random()*8),1)}
document.querySelectorAll('.cpk').forEach(b=>{const l=+b.dataset.l;
  dragVal(b,()=>CP.vol[l],v=>{CP.vol[l]=v;b.style.setProperty('--lv',v/100);save();showVol('cp',v,CPL[l].n)},()=>{CP.opt[l]=(CP.opt[l]+1)%CPL[l].o.length;cpLabels();cpAmb();const n=cpName(l);
    showPick([n],()=>n,k=>k,CPL[l].n);initAudio();if(ctx&&CPS[n]&&!CP.on)voice(note(l===0?0:6),ctx.currentTime+.02,.4,CPS[n])})});
$('cpFeel').addEventListener('click',()=>{const i=FEEL.findIndex(x=>x[0]===S.mood),f=FEEL[(i+1)%FEEL.length];setMood(f[0]);cpLabels();showPick([f[1]],()=>f[1],k=>k,f[1]);initAudio();if(ctx&&!CP.on)voice(note(4),ctx.currentTime+.02,.35,CPS[cpName(1)]||'bell')});
$('cpPace').addEventListener('click',()=>{CP.pace=(CP.pace+1)%PACE.length;setK('speed',PACE[CP.pace][1]);cpLabels();const p=PACE[CP.pace][0];showPick([p],()=>p,k=>k,'Pace')});
$('cpPlay').addEventListener('click',()=>cpPlay(!CP.on));$('cpBack').addEventListener('click',()=>setPlace('toys'));
$('cpRec').addEventListener('click',()=>{if(!rec&&recState!=='ready'&&!CP.on)cpPlay(true);$('rec').click()});
$('cpShuf').addEventListener('click',()=>{CP.opt=CPL.map(L=>Math.floor(Math.random()*(L.o.length-1)));const f=FEEL[Math.floor(Math.random()*FEEL.length)];setMood(f[0]);cpLabels();cpAmb();showPick([f[1]],()=>f[1],k=>k,f[1]);if(!CP.on)cpPlay(true)});

/* ---------- v2: places ---------- */
function setPlace(p){S.place=p;
  if(p!=='keys'&&S.wide)setWide(false);if(p!=='studio'&&S.studio)setStudio(false);if(p!=='compose'&&S.compose)setCompose(false);
  if(p==='keys'&&!S.wide)setWide(true);if(p==='studio'&&!S.studio)setStudio(true);if(p==='compose'&&!S.compose)setCompose(true);
  dev.classList.remove('open');document.querySelectorAll('.pl').forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===p));lcd();save();requestAnimationFrame(fit)}
document.querySelectorAll('.pl').forEach(b=>b.addEventListener('click',()=>{setPlace(b.dataset.place);if(b.dataset.place==='toys')say(HINTS[S.mode],3000)}));
/* ---------- v2: first-launch tour (in Compose). Each step blinks the key to press; info steps continue on any tap. Logo = skip ---------- */
const TOUR=[['Welcome! Pick a feeling.','#cpFeel'],['Press Play.','#cpPlay'],['Tap a part to change its sound.','.cpk[data-l="1"]'],['Touch the screen to add notes.','#stage'],['Rec keeps your piece.','#cpRec',1],['More places up here.','#places',1]];
let tourOn=false,tourI=0,tourEl=null,tourH=null;
function startTour(){if(!S.compose)setPlace('compose');tourOn=true;tourI=0;tourStep()}
function tourEnd(){tourOn=false;if(tourEl)tourEl.classList.remove('tut');if(tourH)document.removeEventListener('pointerdown',tourH,true);S.tourDone=true;save();say('Enjoy. Look → Tour shows this again.',3000)}
function tourStep(){if(tourEl)tourEl.classList.remove('tut');if(tourH)document.removeEventListener('pointerdown',tourH,true);
  if(tourI>=TOUR.length){tourEnd();return}const[t,sel,info]=TOUR[tourI];tourEl=document.querySelector(sel);if(tourEl)tourEl.classList.add('tut');
  say(t+(tourI===0?' (Logo: skip)':''),60000);
  tourH=e=>{if(e.target.closest('#brand')){e.stopPropagation();e.preventDefault();tourEnd();return}
    if(info||(tourEl&&tourEl.contains(e.target))){tourI++;setTimeout(tourStep,info?250:650)}};
  setTimeout(()=>document.addEventListener('pointerdown',tourH,true),info?500:0)}
