/* Temari v2 — studio */
/* ---------- Studio: 4-track tape. Records what you hear (Temari + Input) while the other tracks play; export a WAV mix ---------- */
const ROLES=[['BASE','DRIFT','+DRONE'],['MELODY','GARDEN','CHIMES'],['TEXTURE','INK RIVER','OR FM-1'],['AIR','FLUTE','GLASS']],ROLE_TXT=['Base: Drift + Drone or Water','Melody: Garden or Chimes','Texture: Ink, River or FM-1','Air: Flute or Glass, gently'];
const ST={song:null,vol:[80,80,80,80],tg:[],pk:[],inVol:80,inA:null,hold:false,tr:[null,null,null,null],mute:[false,false,false,false],rec:-1,chunks:[],len:0,t0:0,srcs:[],playing:false,bus:null,proc:null,out:null,inSt:null,inG:null,monG:null,mon:false,max:90};
function stInit(){if(ST.bus||!ctx)return;ST.bus=ctx.createGain();comp.connect(ST.bus);ST.proc=ctx.createScriptProcessor(4096,2,2);const sil=ctx.createGain();sil.gain.value=0;
  ST.bus.connect(ST.proc);ST.proc.connect(sil);sil.connect(ctx.destination);
  ST.proc.onaudioprocess=e=>{if(ST.rec<0||e.playbackTime<ST.t0)return;const b=e.inputBuffer;const l=b.getChannelData(0).slice();ST.chunks.push([l,b.getChannelData(1).slice()]);let p=0;for(let k=0;k<l.length;k+=32)p=Math.max(p,Math.abs(l[k]));ST.pk.push(p);ST.len+=b.length;if(ST.len>=ctx.sampleRate*ST.max)setTimeout(stStopRec,0)};
  ST.out=ctx.createGain();ST.out.connect(ctx.destination);if(recDest)ST.out.connect(recDest);
  ST.tg=[0,1,2,3].map(i=>{const g=ctx.createGain();g.gain.value=ST.vol[i]/80;g.connect(ST.out);return g})}
function stPlayAll(t0,skip){stStopPlay();ST.playing=true;ST.t0=t0;ST.tr.forEach((b,i)=>{if(!b||i===skip||ST.mute[i])return;const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(ST.tg[i]);s.start(t0);ST.srcs.push(s)});$('stPlay').textContent='Stop'}
function stStopPlay(){ST.srcs.forEach(s=>{try{s.stop()}catch(e){}});ST.srcs=[];ST.playing=false;$('stPlay').textContent='Play all'}
function songDB(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(0);const r=indexedDB.open('temariSong',1);r.onupgradeneeded=()=>r.result.createObjectStore('song');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
let songT;function songSave(){clearTimeout(songT);songT=setTimeout(async()=>{try{if(!ctx)return;const db=await songDB(),data={sr:ctx.sampleRate,vol:ST.vol,mute:ST.mute,song:ST.song,tr:ST.tr.map(b=>b?[b.getChannelData(0).slice(),b.getChannelData(1).slice()]:null)};db.transaction('song','readwrite').objectStore('song').put(data,'cur')}catch(e){}},700)}
async function songLoad(){if(ST.loaded)return;ST.loaded=true;try{initAudio();stInit();const db=await songDB(),d=await new Promise(r=>{const q=db.transaction('song').objectStore('song').get('cur');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});
  if(!d||!ctx||ST.tr.some(Boolean))return;ST.vol=d.vol||ST.vol;ST.mute=d.mute||ST.mute;ST.song=d.song||null;
  ST.tr=d.tr.map(t=>{if(!t)return null;const b=ctx.createBuffer(2,t[0].length,d.sr);b.getChannelData(0).set(t[0]);b.getChannelData(1).set(t[1]);return b});
  ST.tg.forEach((g,i)=>g.gain.value=ST.vol[i]/80);document.querySelectorAll('.tmute').forEach((b,i)=>b.setAttribute('aria-pressed',ST.mute[i]));stDraw();stLabels();if(ST.tr.some(Boolean))say('Your song is back.',2200)}catch(e){}}
function stLabels(){document.querySelectorAll('.trec').forEach((b,i)=>{b.textContent=ST.rec===i?'Stop':ST.tr[i]?'Redo '+(i+1):'Rec '+(i+1);b.classList.toggle('has',!!ST.tr[i])})}
function stRec(i){if(ST.hold){ST.hold=false;return}initAudio();if(!ctx)return;stInit();if(ST.rec>=0){const r=ST.rec;stStopRec();if(r===i)return}
  if(!ST.song||!ST.tr.some(Boolean))ST.song={mood:S.mood,speed:S.speed};
  ST.rec=i;ST.chunks=[];ST.pk=[];ST.len=0;const beat=60/S.speed,t0=ctx.currentTime+3*beat+.1;ST.t0=t0;stPlayAll(t0,i);$('stPlay').textContent='Stop';
  document.querySelectorAll('.trec')[i].classList.add('live');stLabels();
  for(let k=0;k<3;k++){const tt=ctx.currentTime+.1+k*beat;voice(note(k===2?7:4)+12,tt,.25,'kalimba');setTimeout(()=>{VOL={k:'count',v:3-k,until:performance.now()+beat*1000,nobar:true}},(tt-ctx.currentTime)*1000)}
  $('msg').classList.remove('show')}
function stStopRec(){const i=ST.rec;if(i<0)return;ST.rec=-1;stStopPlay();document.querySelectorAll('.trec')[i].classList.remove('live');stLabels();lcd();
  if(!ST.len){say('Nothing recorded.');if(!ST.tr.some(Boolean))ST.song=null;return}
  const sr=ctx.sampleRate,bar=Math.round(4*60/ST.song.speed*sr),bars=Math.max(1,Math.round(ST.len/bar)),n=bars*bar,L=new Float32Array(n),R=new Float32Array(n);let o=0;
  ST.chunks.forEach(([l,r])=>{for(let k=0;k<l.length;k++){const j=(o+k)%n;L[j]+=l[k];R[j]+=r[k]}o+=l.length});ST.chunks=[];
  stAutoMix(i,L,R,sr);const b=ctx.createBuffer(2,n,sr);b.getChannelData(0).set(L);b.getChannelData(1).set(R);
  ST.tr[i]=b;songSave();stDraw();stLabels();const nx=ST.tr.findIndex(t=>!t);
  say(`Track ${i+1}: ${bars} bar${bars>1?'s':''}, levelled and placed in the mix.${nx>=0?' Next, track '+(nx+1)+' – '+ROLE_TXT[nx]+'.':' Export your song.'}`,4500);if(nx>=0)setTimeout(()=>showGuide(nx),4600)}
function stAutoMix(i,L,R,sr){const n=L.length;
  if(i>0){const a=Math.exp(-2*Math.PI*120/sr);let pl=0,pr=0,yl=0,yr=0;for(let k=0;k<n;k++){const xl=L[k],xr=R[k];yl=a*(yl+xl-pl);yr=a*(yr+xr-pr);pl=xl;pr=xr;L[k]=yl;R[k]=yr}}
  if(i===1||i===2){const p=i===1?-.45:.45,gl=Math.min(1,1-p),gr=Math.min(1,1+p);for(let k=0;k<n;k++){L[k]*=gl;R[k]*=gr}}
  if(i===3){for(let k=0;k<n;k++){const m=(L[k]+R[k])/2,s=(L[k]-R[k])/2*1.7;L[k]=m+s;R[k]=m-s}}
  let e=0;for(let k=0;k<n;k+=4)e+=L[k]*L[k]+R[k]*R[k];const rms=Math.sqrt(e/(n/4*2)||1e-9),g=Math.max(.25,Math.min(4,.09/rms));for(let k=0;k<n;k++){L[k]*=g;R[k]*=g}
  const fd=Math.min(n>>2,Math.round(sr*.01));for(let k=0;k<fd;k++){const f=k/fd;L[k]*=f;R[k]*=f}}
function stDraw(){const sr=ctx?ctx.sampleRate:44100,lens=ST.tr.map(t=>t?t.length:0);if(ST.rec>=0)lens[ST.rec]=ST.len;const len=Math.max(...lens,sr*20);
  document.querySelectorAll('.tw').forEach((c,i)=>{const w=Math.max(40,Math.round(c.clientWidth*2)),h=Math.max(20,Math.round(c.clientHeight*2));if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const g=c.getContext('2d'),cs=6,cols=Math.floor(w/cs)-2,rows=Math.floor(h/cs);g.clearRect(0,0,w,h);const b=ST.tr[i],live=ST.rec===i;
  for(let x=0;x<cols;x++){let pk=0;
    if(live){const a=Math.floor(x/cols*len/4096),z=Math.floor((x+1)/cols*len/4096);for(let k=a;k<=z&&k<ST.pk.length;k++)pk=Math.max(pk,ST.pk[k])}
    else if(b){const a=Math.floor(x/cols*len),z=Math.min(b.length,Math.floor((x+1)/cols*len)),d=b.getChannelData(0);for(let k=a;k<z;k+=64)pk=Math.max(pk,Math.abs(d[k]))}
    const n=Math.round(Math.min(1,pk*2.2)*rows/2);for(let y=0;y<rows;y++){const on=Math.abs(y-(rows-1)/2)<n;g.fillStyle=on?(live?'#ff5a5f':ST.mute[i]?'rgba(255,255,255,.3)':'#fff'):'rgba(255,255,255,.07)';g.fillRect(x*cs+1,y*cs+1,cs-2,cs-2)}}
  const vn=Math.round(ST.vol[i]/100*rows);for(let y=0;y<rows;y++){g.fillStyle=rows-y<=vn?'rgba(255,255,255,.75)':'rgba(255,255,255,.1)';g.fillRect((cols+1)*cs+1,y*cs+1,cs-2,cs-2)}
  g.font=`${Math.round(h*.3)}px Silkscreen,monospace`;g.textBaseline='top';
  if(!b&&!live){g.fillStyle='rgba(255,255,255,.4)';g.font=`${Math.round(h*.24)}px Silkscreen,monospace`;g.fillText(ROLE_TXT[i].toUpperCase(),8,h*.36)}else{g.fillStyle='rgba(255,255,255,.8)';g.fillText(fmtT((live?ST.len:b.length)/sr),8,6)}
  if(live){g.strokeStyle='#e0222a';g.lineWidth=3;g.strokeRect(1.5,1.5,w-3,h-3)}
  const t=(ST.rec>=0||ST.playing)&&b?(((ctx.currentTime-ST.t0)*sr)%b.length)/len:-1;if(!live&&b&&t>=0&&t<=1){g.fillStyle='#e0222a';g.fillRect(Math.floor(t*cols)*cs,0,cs-1,h)}})}
function wavBlob(L,R,sr){const n=L.length,buf=new ArrayBuffer(44+n*4),v=new DataView(buf),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*4,true);
  let o=44;for(let i=0;i<n;i++){v.setInt16(o,Math.max(-1,Math.min(1,L[i]))*32767,true);v.setInt16(o+2,Math.max(-1,Math.min(1,R[i]))*32767,true);o+=4}return new Blob([buf],{type:'audio/wav'})}
function stExport(){const tr=ST.tr.map((b,i)=>[b,ST.vol[i]/80]).filter(([b],i)=>b&&!ST.mute[i]);if(!tr.length){say('Record a track first.');return}
  const n=Math.max(...tr.map(([b])=>b.length)),L=new Float32Array(n),R=new Float32Array(n);tr.forEach(([b,v])=>{const l=b.getChannelData(0),r=b.getChannelData(1),m=b.length;for(let i=0;i<n;i++){L[i]+=l[i%m]*v;R[i]+=r[i%m]*v}});
  say('Finishing your song…',3000);stFinish(L,R,ctx.sampleRate).then(([A,B])=>shareOrSave(wavBlob(A,B,ctx.sampleRate),'temari-song.wav',`Your song (${fmtT(n/ctx.sampleRate)})`))}
async function stFinish(L,R,sr){const n=L.length,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;let A=L,B=R;
  try{const oc=new OAC(2,n,sr),bf=oc.createBuffer(2,n,sr);bf.getChannelData(0).set(L);bf.getChannelData(1).set(R);const src=oc.createBufferSource();src.buffer=bf;
    const cp=oc.createDynamicsCompressor();cp.threshold.value=-20;cp.knee.value=12;cp.ratio.value=2.2;cp.attack.value=.03;cp.release.value=.35;
    const sh=oc.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(1.3*x)/Math.tanh(1.3)}sh.curve=cv;
    const pre=oc.createGain();pre.gain.value=.8;src.connect(cp);cp.connect(pre);pre.connect(sh);sh.connect(oc.destination);src.start();const out=await oc.startRendering();A=out.getChannelData(0);B=out.getChannelData(1)}catch(e){}
  const fi=Math.min(n>>2,Math.round(sr*1.5)),fo=Math.min(n>>1,Math.round(sr*4));for(let i=0;i<fi;i++){const f=i/fi;A[i]*=f;B[i]*=f}for(let i=0;i<fo;i++){const f=i/fo,k=n-1-i;A[k]*=f;B[k]*=f}
  let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(A[i]),Math.abs(B[i]));const k=pk>0?.89/pk:1;for(let i=0;i<n;i++){A[i]*=k;B[i]*=k}return[A,B]}
async function stInput(){initAudio();if(!ctx)return;stInit();
  if(ST.inSt){ST.inSt.getTracks().forEach(t=>t.stop());ST.inSt=null;ST.inG.disconnect();$('stIn').setAttribute('aria-pressed','false');$('stIn').style.setProperty('--lv',0);ST.inA=null;say('Input off.');return}
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)){say('No audio input here.');return}
  try{ST.inSt=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){say('Input blocked. Open Temari in Safari or Chrome (not this preview) and allow the microphone.',5500);return}
  const src=ctx.createMediaStreamSource(ST.inSt);ST.inG=ctx.createGain();ST.inG.gain.value=ST.inVol/80;src.connect(ST.inG);ST.inA=ctx.createAnalyser();ST.inA.fftSize=1024;ST.inG.connect(ST.inA);ST.inG.connect(ST.bus);if(recDest)ST.inG.connect(recDest);
  if(!ST.monG){ST.monG=ctx.createGain();ST.monG.connect(ctx.destination)}ST.monG.gain.value=ST.mon?1:0;ST.inG.connect(ST.monG);
  $('stIn').setAttribute('aria-pressed','true');say('Input on: plug the FM-1 (or any synth) into your phone with an audio adapter or interface. Its sound is recorded with Temari. Use headphones and Monitor to hear it through the phone. Drag Input up or down for its level.',7000)}
function setStudio(v){if(v&&S.compose)setCompose(false);S.studio=v;dev.classList.toggle('studio',v);if(v){songLoad();stDraw();stLabels();const nx=ST.tr.findIndex(t=>!t);if(nx>=0)showGuide(nx);setTimeout(()=>say('Studio: play something, tap Rec, Stop when done. Each track loops in whole bars and is mixed for you. Mood and Speed stay fixed for the song. Export saves it.',6000),3300)}else{if(ST.rec>=0)stStopRec();stStopPlay()}requestAnimationFrame(fit)}
document.querySelectorAll('.trec').forEach(b=>{let tm=null;const i=+b.dataset.t;
  b.addEventListener('click',()=>stRec(i));
  b.addEventListener('pointerdown',()=>{tm=setTimeout(()=>{if(ST.tr[i]&&ST.rec<0){ST.hold=true;ST.tr[i]=null;songSave();if(!ST.tr.some(Boolean))ST.song=null;stDraw();stLabels();say(`Track ${i+1} cleared.${ST.song?'':' Mood and Speed are free again.'}`,2000)}},700)});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,()=>clearTimeout(tm)))});
document.querySelectorAll('.tmute').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.t;ST.mute[i]=!ST.mute[i];b.setAttribute('aria-pressed',ST.mute[i]);stDraw();songSave()}));
$('stPlay').addEventListener('click',()=>{initAudio();if(!ctx)return;stInit();if(ST.playing)stStopPlay();else if(!ST.tr.some(Boolean))say('Record a track first: tap 1.');else stPlayAll(ctx.currentTime+.08,-1)});
$('stExp').addEventListener('click',stExport);
/* drag a track's wave up/down = its volume; drag Input up/down = input level */
function dragVal(el,get,set,onTap){let y0=0,v0=0,id=null,moved=false;el.style.touchAction='none';
  el.addEventListener('pointerdown',e=>{id=e.pointerId;y0=cY(e);v0=get();moved=false});
  el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dy=y0-cY(e);if(!moved&&Math.abs(dy)<8)return;if(!moved){moved=true;try{el.setPointerCapture(id)}catch(_){}}set(Math.round(Math.max(0,Math.min(100,v0+dy))))});
  ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>{id=null}));
  el.addEventListener('click',e=>{if(moved){moved=false;e.stopImmediatePropagation();return}onTap&&onTap()})}
document.querySelectorAll('.tw').forEach(c=>{const i=+c.dataset.t;dragVal(c,()=>ST.vol[i],v=>{ST.vol[i]=v;if(ST.tg[i])ST.tg[i].gain.setTargetAtTime(v/80,ctx.currentTime,.03);showVol('trk',v,'Track '+(i+1));stDraw();songSave()},()=>say(`Drag track ${i+1} up or down to change its volume.`,2500))});
dragVal($('stIn'),()=>ST.inVol,v=>{ST.inVol=v;if(ST.inG)ST.inG.gain.setTargetAtTime(v/80,ctx.currentTime,.03);showVol('in',v,'Input')},stInput);$('stBack').addEventListener('click',()=>setPlace('toys'));
$('stMon').addEventListener('click',()=>{ST.mon=!ST.mon;$('stMon').setAttribute('aria-pressed',ST.mon);if(ST.monG)ST.monG.gain.value=ST.mon?1:0;say(ST.mon?'Monitor on: you hear the Input through the phone. Use headphones.':'Monitor off.',3000)});
