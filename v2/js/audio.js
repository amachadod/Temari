/* Temari v2 — audio */
/* ---------- messages ---------- */
let msgT,sayHeld=null;function say(t,ms=3500){if(typeof INTRO!=='undefined'&&INTRO.on){sayHeld=[t,ms];return}const m=$('msg');$('stage').classList.add('dim');clearTimeout(say._d);say._d=setTimeout(()=>$('stage').classList.remove('dim'),ms);m.textContent=t;m.classList.add('show');clearTimeout(msgT);msgT=setTimeout(()=>m.classList.remove('show'),ms)}

/* ---------- audio engine ---------- */
let ctx=null,bus,wet,dry,dSend,fb,comp,recDest=null,droneV=[],noiseBuf=null;const amb={};
function impulse(sec){const len=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,len,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}return b}
function initAudio(){
  if(ctx){if(ctx.state!=='running')ctx.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ctx=new AC();
  const master=ctx.createGain();master.gain.value=.85;masterG=master;
  comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=3;comp.attack.value=.01;comp.release.value=.25;
  {const hp=ctx.createBiquadFilter(),hs=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=60;hs.type='highshelf';hs.frequency.value=7000;hs.gain.value=-2.5;comp.connect(hp);hp.connect(hs);hs.connect(ctx.destination)}
  /* Tape: wow & flutter -> soft saturation -> gentle top cut -> stereo chorus; crossfaded with the clean path */
  tapeDry=ctx.createGain();tapeWet=ctx.createGain();tapeWet.gain.value=0;master.connect(tapeDry);tapeDry.connect(comp);
  {const wow=ctx.createDelay(.1);wow.delayTime.value=.012;
   const l1=ctx.createOscillator(),g1=ctx.createGain(),l2=ctx.createOscillator(),g2=ctx.createGain();l1.frequency.value=.55;g1.gain.value=.0014;l2.frequency.value=6.2;g2.gain.value=.00012;l1.connect(g1);g1.connect(wow.delayTime);l2.connect(g2);g2.connect(wow.delayTime);l1.start();l2.start();
   const sh=ctx.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(1.8*x)/Math.tanh(1.8)}sh.curve=cv;
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=8500;lp.Q.value=.3;
   const pre=ctx.createGain();pre.gain.value=.52;master.connect(wow);wow.connect(pre);pre.connect(sh);sh.connect(lp);const direct=ctx.createGain();direct.gain.value=.6;lp.connect(direct);direct.connect(tapeWet);
   [[-.7,.013,.27],[.7,.019,.41]].forEach(([pan,dt,rate])=>{const d=ctx.createDelay(.1),o=ctx.createOscillator(),og=ctx.createGain(),dg=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null;d.delayTime.value=dt;o.frequency.value=rate;og.gain.value=.0025;o.connect(og);og.connect(d.delayTime);o.start();dg.gain.value=.22;lp.connect(d);d.connect(dg);if(p){p.pan.value=pan;dg.connect(p);p.connect(tapeWet)}else dg.connect(tapeWet)});
   tapeWet.connect(comp)}
  if(ctx.createMediaStreamDestination){recDest=ctx.createMediaStreamDestination();comp.connect(recDest)}
  dry=ctx.createGain();dry.connect(master);
  const conv=ctx.createConvolver();conv.buffer=impulse(5);
  wet=ctx.createGain();conv.connect(wet);wet.connect(master);
  const delay=ctx.createDelay(2);delay.delayTime.value=.45;
  fb=ctx.createGain();const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;echoLP=lp;
  {const o=ctx.createOscillator();echoMod=ctx.createGain();echoMod.gain.value=0;o.frequency.value=.31;o.connect(echoMod);echoMod.connect(delay.delayTime);o.start()}
  delay.connect(lp);lp.connect(fb);fb.connect(delay);lp.connect(conv);lp.connect(dry);
  dSend=ctx.createGain();dSend.connect(delay);
  bus=ctx.createGain();bus.connect(dry);bus.connect(conv);bus.connect(dSend);
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const nd=noiseBuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  applyMix();applyFx();setInterval(sched,25);
  if(YS.coef)makeWaves();
  if(S.drone)droneOn();['water','rain','nature','wind'].forEach(k=>{if(S[k])ambOn(k)});
}
let masterG,tapeDry,tapeWet,echoLP,echoMod;
function applyFx(){if(!ctx)return;const n=ctx.currentTime;tapeDry.gain.setTargetAtTime(S.fxTape?0:1,n,.08);tapeWet.gain.setTargetAtTime(S.fxTape?1:0,n,.08);
  echoLP.frequency.setTargetAtTime(S.fxDark?1150:2400,n,.1);echoMod.gain.setTargetAtTime(S.fxDark?.0025:0,n,.1);masterG.gain.setTargetAtTime((S.kankyo?.55:.85)*S.mvol/80,n,.08)}
const thin=()=>!S.kankyo||Math.random()<.5;
const shimF=()=>S.shim<=100?S.shim/100:1+(S.shim-100)/100*.55;
function applyMix(){if(!ctx)return;const sp=S.space/100,ec=S.echo/100;wet.gain.value=sp*1.3;dry.gain.value=1-sp*.55;dSend.gain.value=ec*.9;fb.gain.value=Math.min(.75,ec*.75)}
const hz=m=>440*2**((m-69)/12);
function voice(m,t,vel,snd){
  if(!ctx)return;let key=snd||S.sound;if(key==='yours'){if(YS.waves){yourVoice(m,t,vel);return}key='bell'}const s=SOUNDS[key],f=hz(m+s.oct);
  if(s.pad){glowVoice(f,t,vel,s);return}if(s.soft){warmVoice(f,t,vel,s);return}const I=f*s.idx*shimF();
  const car=ctx.createOscillator(),mod=ctx.createOscillator(),mg=ctx.createGain(),g=ctx.createGain();
  car.frequency.value=f;mod.frequency.value=f*s.ratio;
  mg.gain.setValueAtTime(I,t);mg.gain.exponentialRampToValueAtTime(Math.max(I*.03,.5),t+s.att+s.rel*s.md);
  mod.connect(mg);mg.connect(car.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.2,t+s.att);g.gain.exponentialRampToValueAtTime(.0001,t+s.att+s.rel);
  const end=t+s.att+s.rel+.1,rv=s.rv==null?1:s.rv;let o=g;
  if(s.lp){const f2=ctx.createBiquadFilter();f2.type='lowpass';f2.frequency.value=Math.min(9000,f*s.lp*(.6+S.shim/250));f2.Q.value=.3;g.connect(f2);o=f2}
  if(s.trem){const tr=ctx.createGain(),tl=ctx.createOscillator(),td=ctx.createGain();tl.frequency.value=4.2;td.gain.value=.22;tr.gain.value=.85;tl.connect(td);td.connect(tr.gain);o.connect(tr);o=tr;tl.start(t);tl.stop(end)}
  if(rv>=1){o.connect(bus)}else{const a=ctx.createGain(),b=ctx.createGain();a.gain.value=rv;b.gain.value=1-rv;o.connect(a);a.connect(bus);o.connect(b);b.connect(dry)}
  car.connect(g);car.start(t);mod.start(t);car.stop(end);mod.stop(end);
  if(s.bend)car.detune.setValueAtTime(s.bend,t),car.detune.exponentialRampToValueAtTime(.01,t+.06);
  if(s.chorus){const c2=ctx.createOscillator(),cg=ctx.createGain();c2.frequency.value=f;c2.detune.value=9;cg.gain.setValueAtTime(0,t);cg.gain.linearRampToValueAtTime(vel*.07,t+s.att);cg.gain.exponentialRampToValueAtTime(.0001,end);c2.connect(cg);cg.connect(o===g?bus:o);c2.start(t);c2.stop(end)}
  if(s.click&&noiseBuf){const n=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),ng=ctx.createGain();n.buffer=noiseBuf;hp.type='bandpass';hp.frequency.value=Math.min(8000,f*3);hp.Q.value=1.2;ng.gain.setValueAtTime(vel*s.click,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.035);n.connect(hp);hp.connect(ng);ng.connect(dry);n.start(t,Math.random());n.stop(t+.05)}
  if(s.tine){const o=ctx.createOscillator(),tg=ctx.createGain();o.frequency.value=f*14;tg.gain.setValueAtTime(vel*.03*S.shim/100,t);tg.gain.exponentialRampToValueAtTime(.0001,t+.25);o.connect(tg);tg.connect(bus);o.start(t);o.stop(t+.3)}
  if(s.breath){
    const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=5;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(9,t+.5);lfo.connect(lg);lg.connect(car.detune);lfo.start(t);lfo.stop(end);
    const n=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),ng=ctx.createGain();n.buffer=noiseBuf;n.loop=true;bp.type='bandpass';bp.frequency.value=f*1.5;bp.Q.value=6;
    ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(vel*.12,t+.06);ng.gain.exponentialRampToValueAtTime(.0001,t+s.rel*.8);
    n.connect(bp);bp.connect(ng);ng.connect(bus);n.start(t);n.stop(end);
  }
}
/* Glow: the classic ambient pad. 6 detuned saws spread in stereo -> low-pass (Shimmer opens it) -> slow attack, long release. Max 8 at once. */
const glowV=[];
function glowVoice(f,t,vel,s){
  while(glowV.length>=8){const o=glowV.shift();o.kill()}
  const out=ctx.createGain(),lp=ctx.createBiquadFilter(),end=t+s.att+s.rel+.2,cut=Math.min(7000,f*(1.6+S.shim/100*2.6)),oscs=[];
  lp.type='lowpass';lp.Q.value=.4;lp.frequency.setValueAtTime(cut*.45,t);lp.frequency.linearRampToValueAtTime(cut,t+s.att*1.3);lp.frequency.exponentialRampToValueAtTime(Math.max(120,cut*.4),end);
  out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(vel*.075,t+s.att);out.gain.setTargetAtTime(0,t+s.att,s.rel/4);
  [-14,-8,-3,3,8,14].forEach((dt,i)=>{const o=ctx.createOscillator(),p=ctx.createStereoPanner?ctx.createStereoPanner():null;o.type='sawtooth';o.frequency.value=f;o.detune.value=dt+(Math.random()-.5)*3;
    if(p){p.pan.value=(i/5*2-1)*.75;o.connect(p);p.connect(lp)}else o.connect(lp);o.start(t);o.stop(end);oscs.push(o)});
  const sub=ctx.createOscillator(),sg=ctx.createGain();sub.frequency.value=f/2;sg.gain.value=.35;sub.connect(sg);sg.connect(lp);sub.start(t);sub.stop(end);oscs.push(sub);
  lp.connect(out);out.connect(bus);
  const v={kill(){const n=ctx.currentTime;out.gain.cancelScheduledValues(n);out.gain.setValueAtTime(out.gain.value,n);out.gain.linearRampToValueAtTime(0,n+.4);oscs.forEach(o=>{try{o.stop(n+.45)}catch(e){}})}};
  glowV.push(v);setTimeout(()=>{const i=glowV.indexOf(v);if(i>=0)glowV.splice(i,1)},(end-ctx.currentTime)*1000+100);
}
/* Warm: soft triangle with a little square for a hollow, retro body, gently filtered */
function warmVoice(f,t,vel,s){
  const tri=ctx.createOscillator(),sq=ctx.createOscillator(),sqg=ctx.createGain(),lp=ctx.createBiquadFilter(),g=ctx.createGain(),end=t+s.att+s.rel+.1;
  tri.type='triangle';sq.type='square';tri.frequency.value=f;sq.frequency.value=f;sq.detune.value=6;sqg.gain.value=.16;
  lp.type='lowpass';lp.frequency.value=Math.min(6000,f*(1.5+S.shim/100*2));lp.Q.value=.5;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.22,t+s.att);g.gain.exponentialRampToValueAtTime(.0001,end);
  tri.connect(lp);sq.connect(sqg);sqg.connect(lp);lp.connect(g);g.connect(bus);[tri,sq].forEach(o=>{o.start(t);o.stop(end)});
}
function hold(m,lvl,att,ratio,idx,dest){
  const t=ctx.currentTime,f=hz(m);
  const car=ctx.createOscillator(),mod=ctx.createOscillator(),mg=ctx.createGain(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();
  car.frequency.value=f;mod.frequency.value=f*ratio;mg.gain.value=f*idx*shimF();
  lfo.frequency.value=.12+Math.random()*.2;lg.gain.value=7;lfo.connect(lg);lg.connect(car.detune);
  mod.connect(mg);mg.connect(car.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+att);
  car.connect(g);g.connect(dest||bus);[car,mod,lfo].forEach(o=>o.start(t));
  let done=false;
  return(rel=3)=>{if(done)return;done=true;const n=ctx.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+rel);[car,mod,lfo].forEach(o=>o.stop(n+rel+.1))};
}
const vg=k=>S.vol[k]/100*1.5,LB={};function lb(k,dest){if(!LB[k]){LB[k]=ctx.createGain();LB[k].connect(dest||dry)}LB[k].gain.value=vg(k);return LB[k]}
function droneOn(){if(!ctx||droneV.length)return;const r=mood().root-24;const d=lb('drone',bus);droneV=[hold(r,.06,4,1,.4,d),hold(r+7,.04,6,2,.25,d),hold(r+12,.025,8,1,.3,d)]}
function droneOff(){droneV.forEach(f=>f(4));droneV=[]}
const AMBCFG={water:{brown:true,type:'lowpass',f:900,q:.7,lf:.09,ld:450,g:.4},wind:{brown:false,type:'bandpass',f:700,q:.8,lf:.05,ld:550,g:.13}};
function riverOn(){
  const n=ctx.currentTime,len=ctx.sampleRate*4,mk=(brown)=>{const b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}const s=ctx.createBufferSource();s.buffer=b;s.loop=true;return s};
  const out=ctx.createGain();out.gain.setValueAtTime(0,n);out.gain.linearRampToValueAtTime(1,n+3);out.connect(lb('water'));
  const bed=mk(true),blp=ctx.createBiquadFilter(),bg=ctx.createGain();blp.type='lowpass';blp.frequency.value=380;bg.gain.value=.22;bed.connect(blp);blp.connect(bg);bg.connect(out);
  const bab=mk(false),bp=ctx.createBiquadFilter(),ag=ctx.createGain();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=1.4;ag.gain.value=.03;bab.connect(bp);bp.connect(ag);ag.connect(out);
  const l1=ctx.createOscillator(),l1g=ctx.createGain();l1.frequency.value=.23;l1g.gain.value=260;l1.connect(l1g);l1g.connect(bp.frequency);
  const l2=ctx.createOscillator(),l2g=ctx.createGain();l2.frequency.value=.61;l2g.gain.value=.018;l2.connect(l2g);l2g.connect(ag.gain);
  const sp=mk(false),hp=ctx.createBiquadFilter(),sg=ctx.createGain();hp.type='bandpass';hp.frequency.value=2600;hp.Q.value=2.5;sg.gain.value=.008;sp.connect(hp);hp.connect(sg);sg.connect(out);
  const l3=ctx.createOscillator(),l3g=ctx.createGain();l3.frequency.value=1.7;l3g.gain.value=.006;l3.connect(l3g);l3g.connect(sg.gain);
  [bed,bab,sp,l1,l2,l3].forEach(o=>o.start());amb.water={src:bed,lfo:l1,g:out,extra:[bab,sp,l2,l3]};
}
const SAMPLES={water:{f:'river.mp3',g:.6},rain:{f:'rain.mp3',g:.7},nature:{f:'nature.mp3',g:.7}},sBuf={},sLoad={};
function loadSample(k){if(sBuf[k])return Promise.resolve(sBuf[k]);if(!sLoad[k])sLoad[k]=fetch(SAMPLES[k].f).then(r=>{if(!r.ok)throw new Error('nofile');return r.arrayBuffer()}).then(a=>new Promise((res,rej)=>{const p=ctx.decodeAudioData(a,res,rej);if(p&&p.catch)p.catch(rej)})).then(b=>sBuf[k]=b).catch(()=>null);return sLoad[k]}
async function sampleOn(k){
  amb[k]={pending:true};const b=await loadSample(k);
  if(!amb[k]||!amb[k].pending)return;
  if(!b){delete amb[k];if(k==='water')riverOn();else{S[k]=false;say('Sound file not found.');renderCtx()}return}
  const n=ctx.currentTime,src=ctx.createBufferSource(),g=ctx.createGain(),lfo=ctx.createOscillator();
  src.buffer=b;src.loop=true;src.loopStart=.06;src.loopEnd=b.duration-.06;
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(SAMPLES[k].g,n+3);src.connect(g);g.connect(lb(k));src.start(n,.06);lfo.start();
  amb[k]={src,lfo,g};
}
function ambOn(k){
  if(!ctx||amb[k])return;if(SAMPLES[k]){sampleOn(k);return}const c=AMBCFG[k];
  const len=ctx.sampleRate*3,b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);let last=0;
  for(let i=0;i<len;i++){const w=Math.random()*2-1;if(c.brown){last=(last+.02*w)/1.02;d[i]=last*3.5}else d[i]=w}
  const src=ctx.createBufferSource();src.buffer=b;src.loop=true;
  const fl=ctx.createBiquadFilter();fl.type=c.type;fl.frequency.value=c.f;fl.Q.value=c.q;
  const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=c.lf;lg.gain.value=c.ld;lfo.connect(lg);lg.connect(fl.frequency);
  const g=ctx.createGain();g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(c.g,ctx.currentTime+2);
  src.connect(fl);fl.connect(g);g.connect(lb(k));src.start();lfo.start();amb[k]={src,lfo,g};
}
function ambOff(k){const w=amb[k];if(!w)return;if(w.pending){delete amb[k];return}const n=ctx.currentTime;w.g.gain.cancelScheduledValues(n);w.g.gain.setValueAtTime(w.g.gain.value,n);w.g.gain.linearRampToValueAtTime(0,n+1.5);w.src.stop(n+1.6);w.lfo.stop(n+1.6);(w.extra||[]).forEach(o=>o.stop(n+1.6));delete amb[k]}
const layerOn=k=>k==='drone'?droneOn():k==='tape'?tapeOn():ambOn(k),layerOff=k=>k==='drone'?droneOff():k==='tape'?tapeOff():ambOff(k);

/* ---------- Yours: turn a recorded or uploaded sound into an instrument ---------- */
const YS={buf:null,waves:null,coef:null,shapes:null,secs:0,showUntil:0,tape:null};
try{const c=JSON.parse(localStorage.getItem('temariYours')||'null');if(c&&Array.isArray(c.coef)){YS.coef=c.coef;YS.secs=c.secs||0;YS.shapes=shapesFrom(YS.coef)}}catch(e){}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=n;len<<=1){const ang=-2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const a=i+j,b=a+len/2,tr=re[b]*cr-im[b]*ci,ti=re[b]*ci+im[b]*cr;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function shapesFrom(coef){return coef.map(([re,im])=>{const pts=[];let mx=1e-9;for(let p=0;p<64;p++){let y=0;for(let k=1;k<re.length;k++)y+=re[k]*Math.cos(2*Math.PI*k*p/64)+im[k]*Math.sin(2*Math.PI*k*p/64);pts.push(y);mx=Math.max(mx,Math.abs(y))}return pts.map(y=>y/mx)})}
function analyse(ab){
  const sr=ab.sampleRate,c0=ab.getChannelData(0),c1=ab.numberOfChannels>1?ab.getChannelData(1):null;
  let d=new Float32Array(c0.length);for(let i=0;i<d.length;i++)d[i]=c1?(c0[i]+c1[i])/2:c0[i];
  let pk=0;for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));if(pk<.005)throw new Error('quiet');
  const th=pk*.06;let a=0,b=d.length-1;while(a<b&&Math.abs(d[a])<th)a++;while(b>a&&Math.abs(d[b])<th)b--;
  d=d.slice(a,Math.min(b+1,a+sr*8));if(d.length<sr*.25)throw new Error('short');
  for(let i=0;i<d.length;i++)d[i]/=pk;
  const fade=Math.min(2000,d.length>>3);for(let i=0;i<fade;i++){d[i]*=i/fade;d[d.length-1-i]*=i/fade}
  const buf=ctx.createBuffer(1,d.length,sr);buf.getChannelData(0).set(d);
  const N=2048,F=16,K=40,coef=[];
  for(let f=0;f<F;f++){
    const st=Math.max(0,Math.floor((d.length-N)*f/(F-1))),re=new Float32Array(N),im=new Float32Array(N);
    for(let n=0;n<N;n++)re[n]=(d[st+n]||0)*(.5-.5*Math.cos(2*Math.PI*n/N));
    fft(re,im);
    const R=[0],I=[0];let norm=0;
    for(let k=1;k<=K;k++){
      const fk=90*Math.pow(9000/90,(k-1)/(K-1)),bin=Math.max(1,Math.min(N/2-2,Math.round(fk/(sr/N)))),w=Math.max(1,Math.round(bin*.06));
      let m=0;for(let q=bin-w;q<=bin+w;q++)m+=Math.hypot(re[q],im[q]);m/=(2*w+1);
      const ph=Math.atan2(im[bin],re[bin]),amp=m/Math.sqrt(k);R.push(amp*Math.cos(ph));I.push(amp*Math.sin(ph));norm=Math.max(norm,amp);
    }
    coef.push([R.map(v=>+(v/norm).toFixed(4)),I.map(v=>+(v/norm).toFixed(4))]);
  }
  return{buf,coef,secs:d.length/sr};
}
function makeWaves(){if(!ctx||!YS.coef)return;YS.waves=YS.coef.map(([r,i])=>ctx.createPeriodicWave(new Float32Array(r),new Float32Array(i)))}
async function loadYours(arr,kind='File'){
  initAudio();say('Listening to your sound…',8000);
  try{
    const ab=await new Promise((res,rej)=>{const p=ctx.decodeAudioData(arr,res,rej);if(p&&p.catch)p.catch(rej)});
    const r=analyse(ab);YS.buf=r.buf;YS.coef=r.coef;YS.secs=r.secs;YS.shapes=shapesFrom(r.coef);makeWaves();
    libSave(kind,{sr:r.buf.sampleRate,data:r.buf.getChannelData(0).slice(),coef:r.coef,secs:r.secs});
    try{localStorage.setItem('temariYours',JSON.stringify({coef:r.coef,secs:r.secs}))}catch(e){}
    S.sound='yours';YS.showUntil=performance.now()+5000;renderCtx();save();
    say(`Your instrument is ready: 16 waves from ${r.secs.toFixed(1)}s of sound. Shimmer morphs through them.`,6000);
    voice(note(2),ctx.currentTime+.05,.5);voice(note(4),ctx.currentTime+.6,.45);voice(note(7),ctx.currentTime+1.2,.4);
  }catch(e){say(e&&e.message==='quiet'?'That was too quiet. Try again closer to the sound.':e&&e.message==='short'?'Too short. Give it at least half a second of sound.':'Could not read that file. Try a voice memo (m4a), mp3 or wav.',6000)}
}
/* Photo -> sound: bright spots become Garden notes, colour picks the mood, rows of brightness become 16 waves */
async function loadPhoto(file){
  initAudio();say('Looking at your photo…',5000);
  try{
    const url=URL.createObjectURL(file),img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
    const n=64,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),sq=Math.min(img.naturalWidth,img.naturalHeight);
    g.drawImage(img,(img.naturalWidth-sq)/2,(img.naturalHeight-sq)/2,sq,sq,0,0,n,n);URL.revokeObjectURL(url);
    const px=g.getImageData(0,0,n,n).data,L=new Float32Array(n*n);let R=0,G=0,B=0;
    for(let i=0;i<n*n;i++){const r=px[i*4],gg=px[i*4+1],b=px[i*4+2];L[i]=(.2126*r+.7152*gg+.0722*b)/255;R+=r;G+=gg;B+=b}
    R/=n*n*255;G/=n*n*255;B/=n*n*255;
    // 1. Garden: 8x8 brightness, top 30% bright cells, at most 2 per column
    const cell=new Float32Array(64);for(let y=0;y<n;y++)for(let x=0;x<n;x++)cell[(y>>3)*8+(x>>3)]+=L[y*n+x]/64;
    const thr=[...cell].sort((a,b)=>a-b)[44];garden.fill(false);
    for(let col=0;col<8;col++){const rows=[0,1,2,3,4,5,6,7].filter(r=>cell[r*8+col]>=thr).sort((a,b)=>cell[b*8+col]-cell[a*8+col]).slice(0,2);rows.forEach(r=>garden[r*8+col]=true)}
    // 2. Mood from colour
    const mx=Math.max(R,G,B),mn=Math.min(R,G,B),l=(mx+mn)/2,sat=mx-mn;let h=0;
    if(sat>.001){h=mx===R?((G-B)/sat)%6:mx===G?(B-R)/sat+2:(R-G)/sat+4;h=(h*60+360)%360}
    const md=l<.22?'cave':sat<.08?(l>.6?'snow':'mist'):(h<45||h>=330)?(l>.5?'dawn':'kyoto'):h<75?'dusk':h<165?'island':h<255?'ocean':'dream';
    // 3. Instrument: 16 rows of brightness -> 16 waves (harmonics 1..24, softened)
    const K=24,coef=[];
    for(let f=0;f<16;f++){const y=Math.round(f*(n-1)/15),row=[];let mean=0;for(let x=0;x<n;x++){row.push(L[y*n+x]);mean+=L[y*n+x]/n}
      const Re=[0],Im=[0];let norm=0;
      for(let k=1;k<=K;k++){let a=0,b=0;for(let x=0;x<n;x++){const v=row[x]-mean;a+=v*Math.cos(2*Math.PI*k*x/n);b+=v*Math.sin(2*Math.PI*k*x/n)}const w=1/Math.pow(k,.8);a*=w;b*=w;Re.push(a);Im.push(b);norm=Math.max(norm,Math.hypot(a,b))}
      if(norm<1e-4){Re[1]=1;norm=1}
      coef.push([Re.map(v=>+(v/norm).toFixed(4)),Im.map(v=>+(v/norm).toFixed(4))])}
    YS.coef=coef;YS.secs=0;YS.buf=null;YS.shapes=shapesFrom(coef);makeWaves();
    try{localStorage.setItem('temariYours',JSON.stringify({coef,secs:0}))}catch(e){}
    libSave('Photo',{sr:0,data:null,coef,secs:0});
    YS.photo=L;YS.photoUntil=performance.now()+3800;
    S.sound='yours';if(S.mode!=='garden')setMode('garden');setMood(md);renderModes();renderCtx();save();if(!running)setRunning(true);
    say(`Your photo is now music: bright spots became notes, its colours chose ${MOODS[md].n}, and its rows became your instrument.`,6500);
  }catch(e){say('Could not read that photo. Try a JPG or PNG.',5000)}
}
function drawPhoto(now){
  const a=Math.min(1,(YS.photoUntil-now)/900),b=box(),n=64,cs=b.s/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=YS.photo[y*n+x];if(v<.08)continue;cx.fillStyle=`rgba(255,255,255,${(v*a).toFixed(3)})`;cx.fillRect(b.x+x*cs,b.y+y*cs,cs+.4,cs+.4)}
}
/* Sample library: every recording, upload and photo is kept on the phone (IndexedDB, newest 12) */
const LIB={db:null,list:[],all:[],page:0,lp:false,del:null};
function libDB(){return new Promise((res,rej)=>{if(LIB.db)return res(LIB.db);if(!window.indexedDB)return rej(new Error('noidb'));const r=indexedDB.open('temari',1);r.onupgradeneeded=()=>r.result.createObjectStore('samples',{keyPath:'id'});r.onsuccess=()=>{LIB.db=r.result;res(LIB.db)};r.onerror=()=>rej(r.error)})}
async function libAll(){try{const db=await libDB();return await new Promise(res=>{const q=db.transaction('samples').objectStore('samples').getAll();q.onsuccess=()=>res((q.result||[]).sort((a,b)=>a.id-b.id));q.onerror=()=>res([])})}catch(e){return[]}}
async function libSave(kind,o){try{const all=await libAll(),n=all.filter(x=>x.kind===kind).reduce((m,x)=>Math.max(m,x.n||0),0)+1,db=await libDB();
  await new Promise(r=>{const tx=db.transaction('samples','readwrite'),st=tx.objectStore('samples');st.put({id:Date.now(),kind,n,name:kind+' '+n,...o});tx.oncomplete=r;tx.onerror=r});if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}}
async function libDel(id){try{const db=await libDB();await new Promise(r=>{const tx=db.transaction('samples','readwrite');tx.objectStore('samples').delete(id);tx.oncomplete=r;tx.onerror=r})}catch(e){}}
function libOpen(page){libAll().then(l=>{LIB.all=l.reverse();if(!LIB.all.length){moreView=null;renderCtx();say('Nothing saved yet. Everything you record, upload or photograph is kept here.',4500);return}LIB.page=Math.max(0,Math.min(page,Math.ceil(LIB.all.length/4)-1));LIB.list=LIB.all.slice(LIB.page*4,LIB.page*4+4);moreView='lib';renderCtx()})}
async function libLoad(id){const x=(await libAll()).find(v=>v.id===id);if(!x)return;initAudio();
  YS.coef=x.coef;YS.secs=x.secs||0;YS.shapes=shapesFrom(x.coef);makeWaves();YS.buf=null;
  if(x.data&&ctx){const b=ctx.createBuffer(1,x.data.length,x.sr);b.getChannelData(0).set(x.data);YS.buf=b}
  try{localStorage.setItem('temariYours',JSON.stringify({coef:x.coef,secs:x.secs||0}))}catch(e){}
  S.sound='yours';YS.showUntil=performance.now()+3000;save();showPick([x.name],()=>x.name,k=>k,x.name);if(ctx){voice(note(2),ctx.currentTime+.05,.5);voice(note(4),ctx.currentTime+.5,.45)}}
function yourVoice(m,t,vel){
  const idx=Math.round((S.shim-20)/180*(YS.waves.length-1)),f=hz(m);
  const o=ctx.createOscillator(),g=ctx.createGain(),lf=ctx.createOscillator(),lg=ctx.createGain();
  o.setPeriodicWave(YS.waves[Math.max(0,Math.min(YS.waves.length-1,idx))]);o.frequency.value=f;
  lf.frequency.value=4.5;lg.gain.value=5;lf.connect(lg);lg.connect(o.detune);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+3);
  o.connect(g);g.connect(bus);o.start(t);lf.start(t);o.stop(t+3.1);lf.stop(t+3.1);
  if(YS.buf){
    const src=ctx.createBufferSource(),gg=ctx.createGain(),len=Math.min(1.4,YS.buf.duration);src.buffer=YS.buf;
    src.playbackRate.value=Math.max(.25,Math.min(4,2**((m-69)/12)));
    gg.gain.setValueAtTime(0,t);gg.gain.linearRampToValueAtTime(vel*.3,t+.05);gg.gain.exponentialRampToValueAtTime(.0001,t+len);
    src.connect(gg);gg.connect(bus);src.start(t,Math.random()*Math.max(0,YS.buf.duration-len));src.stop(t+len+.05);
  }
  YS.showUntil=Math.max(YS.showUntil,performance.now()+1200);
}
function tapeOn(){
  if(!ctx||YS.tape)return;if(!YS.buf){S.tape=false;say('Record or upload a sound in Sample first. The Tape layer loops it slowly.');return}
  const src=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=YS.buf;src.loop=true;src.playbackRate.value=.5;
  lp.type='lowpass';lp.frequency.value=1800;g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(.35,ctx.currentTime+3);
  src.connect(lp);lp.connect(g);g.connect(lb('tape',bus));src.start();YS.tape={src,g};
}
function tapeOff(){const w=YS.tape;if(!w)return;const n=ctx.currentTime;w.g.gain.cancelScheduledValues(n);w.g.gain.setValueAtTime(w.g.gain.value,n);w.g.gain.linearRampToValueAtTime(0,n+2);w.src.stop(n+2.1);YS.tape=null}
async function micRecord(){
  initAudio();
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder)){say('No microphone here. Use Camera or Upload.');return}
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){say('The microphone is blocked in this preview. Tap Camera to record with your phone, or Upload a voice memo.',6500);return}
  const mr=new MediaRecorder(st),ch=[];mr.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
  mr.onstop=async()=>{st.getTracks().forEach(t=>t.stop());const blob=new Blob(ch,{type:mr.mimeType});loadYours(await blob.arrayBuffer(),'Mic')};
  mr.start();let n=5;say('Recording… 5',1100);
  const iv=setInterval(()=>{n--;if(n<=0){clearInterval(iv);mr.stop()}else say('Recording… '+n,1100)},1000);
}
function drawWaves(a){
  const sh=YS.shapes;if(!sh)return;const idx=Math.round((S.shim-20)/180*(sh.length-1));
  const x0=W*.16,x1=W*.84,y0=H*.3,dy=H*.028,amp=H*.06;cx.lineWidth=1.2*dpr;
  sh.forEach((pts,f)=>{const on=f===idx;cx.strokeStyle=on?`rgba(255,122,47,${a})`:`rgba(255,255,255,${a*.45})`;cx.beginPath();
    pts.forEach((y,p)=>{const x=x0+(x1-x0)*p/63+f*W*.006,yy=y0+f*dy-y*amp;p?cx.lineTo(x,yy):cx.moveTo(x,yy)});cx.stroke()});
}
