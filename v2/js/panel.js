/* Temari v2 — panel */
/* ---------- panel ---------- */
function lcd(){
  $('lcdMode').textContent=(S.compose?'Compose':NAMES[S.mode]).toUpperCase();
  $('lcdBpm').firstChild.textContent=String(S.speed).padStart(3,'0');
  if(!rec)$('lcdState').textContent=recState==='ready'?'◆ SAVE?':(running||(S.compose&&CP.on))?'▶ PLAY':'■ STOP';
}
const keyHTML=(g,v,label,on)=>`<button class="k${['back','more','libnext','close'].includes(g)?' gr':''}" data-g="${g}" data-v="${v}" aria-pressed="${on}"${g==='layer'?` style="--lv:${S.vol[v]/100}"`:''}>${label}</button>`;
function renderModes(){$('modes').innerHTML=Object.entries(NAMES).map(([k,v])=>keyHTML('mode',k,v,k===S.mode)).join('')}
function renderPages(){$('pages').innerHTML=Object.entries(PAGES).map(([k,v])=>keyHTML('page',k,v,k===S.page)).join('')}
function renderCtx(){
  let h='';
  if(S.page==='mood')h=moreView==='mood'?MORE.map(k=>keyHTML('mood',k,MOODS[k].n,k===S.mood)).join('')+keyHTML('back','mood','Back',false)
    :MAIN_MOODS.map(k=>keyHTML('mood',k,MOODS[k].n,k===S.mood)).join('')+keyHTML('more','mood',MORE.includes(S.mood)?MOODS[S.mood].n:'More',MORE.includes(S.mood));
  else if(S.page==='sound')h=moreView==='sound'?SMORE.map(k=>keyHTML('sound',k,SOUNDS[k].n,k===S.sound)).join('')+keyHTML('back','sound','Back',false)
    :SMAIN.map(k=>keyHTML('sound',k,SOUNDS[k].n,k===S.sound)).join('')+keyHTML('more','sound',SMORE.includes(S.sound)?SOUNDS[S.sound].n:'More',SMORE.includes(S.sound));
  else if(S.page==='fx')h=keyHTML('fx','fxTape','Tape',!!S.fxTape)+keyHTML('fx','fxDark','Dark echo',!!S.fxDark)+keyHTML('fx','kankyo','Kankyō',!!S.kankyo);
  else if(S.page==='yours')h=moreView==='lib'?LIB.list.map(x=>keyHTML('libpick',x.id,LIB.del===x.id?'Delete?':x.name,false)).join('')+(LIB.all.length>4?keyHTML('libnext','p',`${LIB.page+1}/${Math.ceil(LIB.all.length/4)}`,false):'')+keyHTML('back','yours','Back',false)
    :keyHTML('ys','mic','Mic 5s',false)+keyHTML('ys','cam','Camera',false)+keyHTML('ys','up','Upload',false)+keyHTML('ys','photo','Photo',false)+keyHTML('ys','saved','Saved',false)+keyHTML('ys','use','Use it',S.sound==='yours');
  else if(S.page==='layer')h=Object.entries(AMB).map(([k,v])=>keyHTML('layer',k,v,!!S[k])).join('');
  else h=Object.entries(LOOKS).map(([k,v])=>keyHTML('look',k,v.n,k===S.look)).join('')+keyHTML('tour','go','Tour',false)+keyHTML('about','go','About',false);
  if(S.page!=='look'||1)h=keyHTML('close','x',PAGES[S.page],false)+h;
  $('ctx').innerHTML=h;const cx_=$('ctx'),keys=cx_.querySelectorAll('.k').length;cx_.classList.toggle('dense',keys>6);cx_.classList.toggle('grouped',!!cx_.querySelector('.sp'));
}
function setLook(v){S.look=v;dev.dataset.look=v;dev.toggleAttribute('data-gly',v==='glyph'||v==='void'||v==='alu');document.body.dataset.look=v;S.disp=LOOKS[v].d;renderCtx();save()}
function setMode(m){setRunning(false);releaseTiles();S.mode=m;queue.length=0;blooms.length=0;cx.fillStyle='#0d0b14';cx.fillRect(0,0,W,H);lcd();say(HINTS[m])}
$('filePhoto').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)loadPhoto(f)});
['fileUp','fileCam'].forEach(id=>$(id).addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)loadYours(await f.arrayBuffer(),id==='fileCam'?'Camera':'File')}));
(()=>{
  let dk=null,moved=false;const ctxEl=$('ctx');
  ctxEl.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-g=layer]');if(!b)return;dk={b,k:b.dataset.v,y:cY(e),v:S.vol[b.dataset.v],id:e.pointerId};moved=false});
  ctxEl.addEventListener('pointermove',e=>{if(!dk||e.pointerId!==dk.id)return;const dy=dk.y-cY(e);if(!moved&&Math.abs(dy)<9)return;
    if(!moved){moved=true;try{dk.b.setPointerCapture(e.pointerId)}catch(_){}}
    const v=Math.round(Math.max(0,Math.min(100,dk.v+dy)));S.vol[dk.k]=v;dk.b.style.setProperty('--lv',v/100);
    if(LB[dk.k])LB[dk.k].gain.setTargetAtTime(vg(dk.k),ctx.currentTime,.03);showVol(dk.k,v);save()});
  const end=()=>{dk=null};['pointerup','pointercancel'].forEach(t=>ctxEl.addEventListener(t,end));
  ctxEl.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
})();
/* hold a gallery sample to delete it (hold again to confirm) */
(()=>{let tm=null;const c=$('ctx');
  c.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-g=libpick]');if(!b)return;const id=+b.dataset.v;tm=setTimeout(async()=>{LIB.lp=true;
    if(LIB.del===id){await libDel(id);LIB.del=null;say('Deleted.',1500);libOpen(LIB.page)}else{LIB.del=id;renderCtx();say('Hold again to delete it. Tap another key to keep it.',3500)}},650)});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>c.addEventListener(t,()=>{clearTimeout(tm)}))})();
document.querySelector('.panel').addEventListener('click',e=>{
  const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g,v=b.dataset.v;
  if(g==='mode'){if(v!==S.mode)setMode(v);renderModes()}
  else if(g==='page'){S.page=v;moreView=null;dev.classList.add('open');renderPages();renderCtx();if(v==='layer')say('Tap a layer to switch it on. Drag a key up or down to change its volume.',4500)}
  else if(g==='mood'){moreView=null;setMood(v,true);initAudio();if(ctx)voice(note(4),ctx.currentTime+.01,.3)}
  else if(g==='more'){moreView=v;renderCtx();return}
  else if(g==='back'){moreView=null;renderCtx();return}
  else if(g==='close'){if(moreView){moreView=null;renderCtx();return}dev.classList.remove('open');requestAnimationFrame(fit);return}
  else if(g==='tour'){dev.classList.remove('open');setPlace('compose');setTimeout(startTour,300);return}
  else if(g==='about'){$('about').classList.add('show');return}
  else if(g==='libpick'){if(LIB.lp){LIB.lp=false;return}moreView=null;LIB.del=null;renderCtx();libLoad(+v);return}
  else if(g==='libnext'){LIB.del=null;libOpen((LIB.page+1)%Math.ceil(LIB.all.length/4));return}
  else if(g==='sound'){moreView=null;setSound(v,true)}
  else if(g==='fx'){initAudio();S[v]=!S[v];applyFx();renderCtx();say(v==='fxTape'?(S.fxTape?'Tape on: chorus, a gentle wobble and warm saturation on everything.':'Tape off.'):v==='fxDark'?(S.fxDark?'Dark echo on: every repeat gets softer and darker.':'Dark echo off.'):(S.kankyo?'Kankyō on: fewer notes, more silence, quieter. Made to play for hours in a room.':'Kankyō off.'),4500)}
  else if(g==='layer'){initAudio();S[v]=!S[v];S[v]?layerOn(v):layerOff(v);renderCtx()}
  else if(g==='disp'){S.disp=v;moreView=null;renderCtx();showPick([v],()=>v,k=>k==='glyph'?'Dots':k,v==='glyph'?'Dots':v)}
  else if(g==='ys'){initAudio();
    if(v==='mic')micRecord();
    else if(v==='cam'){$('fileCam').click();say('Record a few seconds of any sound. Only the audio is used.',5000)}
    else if(v==='up')$('fileUp').click();
    else if(v==='saved'){LIB.del=null;libOpen(0);say('Your sample gallery, newest first. Tap to play with one, hold to delete. The number key shows more.',4500);return}
    else if(v==='photo'){$('filePhoto').click();say('Take or pick a photo. It becomes notes, a mood and an instrument.',5000)}
    else if(v==='show'){if(YS.coef){YS.showUntil=performance.now()+5000;say('These are the 16 waves made from your sound. Shimmer picks the orange one.',5000)}else say('Nothing yet. Record or upload a sound first.')}
    else if(v==='use'){if(YS.coef){S.sound='yours';say('Playing with your sound.',2000);renderCtx()}else say('Nothing yet. Record or upload a sound first.')}}
  else if(g==='look')setLook(v);
  else if(g==='wide')setWide(!S.wide);
  else if(g==='studio'){setStudio(true);return}
  else if(g==='compose'){setCompose(true);return}
  save();
});
$('aboutClose').addEventListener('click',()=>$('about').classList.remove('show'));
$('brand').addEventListener('click',()=>{if(tourOn)return;const ks=Object.keys(LOOKS);setLook(ks[(ks.indexOf(S.look)+1)%ks.length]);say(LOOKS[S.look].n+' look',1500)});
renderModes();renderPages();renderCtx();
stage.classList.toggle('vert',S.fmt==='vt');dev.dataset.look=S.look;dev.toggleAttribute('data-gly',isGly());document.body.dataset.look=S.look;

function setK(id,v){
  const[mn,mx]=KN[id];v=Math.round(Math.max(mn,Math.min(mx,v)));if(id==='speed'&&stLocked()&&v!==ST.song.speed){lockMsg();v=ST.song.speed}S[id]=v;
  const el=document.querySelector(`.knob[data-k="${id}"]`);
  el.style.setProperty('--a',(-135+270*(v-mn)/(mx-mn))+'deg');el.setAttribute('aria-valuenow',v);el.setAttribute('aria-valuemin',mn);el.setAttribute('aria-valuemax',mx);
  $(id+'-v').textContent=String(v).padStart(3,'0');{const kv=$(id+'-v');kv.classList.add('on');clearTimeout(kv._t);kv._t=setTimeout(()=>kv.classList.remove('on'),1200)}applyMix();if(id==='mvol')applyFx();if(id==='speed')lcd();save();
}
document.querySelectorAll('.knob').forEach(el=>{
  const id=el.dataset.k,[mn,mx]=KN[id];let y0=0,v0=0,drag=false;
  el.addEventListener('pointerdown',e=>{drag=true;y0=cY(e);v0=S[id];el.setPointerCapture(e.pointerId);e.preventDefault()});
  el.addEventListener('pointermove',e=>{if(drag)setK(id,v0+(y0-cY(e))*(mx-mn)/160)});
  const end=()=>{drag=false};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('keydown',e=>{const st=(mx-mn)/40;if(e.key==='ArrowUp'||e.key==='ArrowRight'){setK(id,S[id]+st);e.preventDefault()}if(e.key==='ArrowDown'||e.key==='ArrowLeft'){setK(id,S[id]-st);e.preventDefault()}});
  setK(id,S[id]);
});

$('play').addEventListener('click',()=>{touched=true;setRunning(!running)});
let prevDisp=null;
function setZen(v){zen=v;document.body.classList.toggle('zen',v);if(v){prevDisp=S.disp;S.disp='glyph';say('Tap or drag to play. × to exit.',2500)}else if(prevDisp){S.disp=prevDisp}fit();renderCtx()}
$('zenBtn').addEventListener('click',()=>setZen(true));$('zenX').addEventListener('click',()=>setZen(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&zen)setZen(false)});
(()=>{const el=$('lcd');let y0=0,v0=0,id=null,moved=false;el.style.touchAction='none';
  el.addEventListener('pointerdown',e=>{id=e.pointerId;y0=cY(e);v0=S.mvol;moved=false});
  el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dy=y0-cY(e);if(!moved&&Math.abs(dy)<8)return;if(!moved){moved=true;try{el.setPointerCapture(id)}catch(_){}}
    setK('mvol',v0+dy*.8);showVol('master',S.mvol)});
  ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>{id=null}));
  el.addEventListener('click',e=>{if(moved){moved=false;return}say(HINTS[S.mode]+' Drag this display up or down for volume.',6000)})})();
$('clear').addEventListener('click',()=>{
  if(recState==='ready'){recState='idle';lastBlob=null;$('rec').textContent='● Rec';$('rec').classList.remove('live');lcd();say('Clip discarded');return}
  if(S.mode==='drift'){DR.loops.forEach(L=>L.muted=true);say('All loops muted. Tap rings to bring them back.')}else if(S.mode==='ink')INK.trail.length=0;else if(S.mode==='garden')garden.fill(false);else if(S.mode==='wind'){WD.gt=null;WD.g=.15;WD.leaves.length=0;say('Calm',1500)}else if(S.mode==='chimes'){CH.loops.forEach(L=>L.ev.length=0);say('Chimes silent. Surprise or tap the bar for new loops.')}else if(S.mode==='orbit')planets.length=0;else if(S.mode==='river')petals.length=0;else if(S.mode==='tiles')releaseTiles();else setRunning(false);
  save();
});
$('rand').addEventListener('click',()=>{
  initAudio();touched=true;
  if(S.mode==='drift'){driftStop();newPiece();say('New piece',1500)}
  else if(S.mode==='ink'){const up=Math.random()<.5,x=W*(.2+.6*Math.random());for(let j=0;j<INK.n;j++)setTimeout(()=>pluck(up?INK.n-1-j:j,.35,x+Math.sin(j)*W*.05),j*90)}
  else if(S.mode==='garden'){garden.fill(false);for(let c=0;c<8;c++){if(Math.random()<.8)garden[Math.floor(Math.random()*8)*8+c]=true;if(Math.random()<.3)garden[(5+Math.floor(Math.random()*3))*8+c]=true}}
  else if(S.mode==='orbit'){planets.length=0;const used=new Set();while(planets.length<8){const k=Math.floor(Math.random()*5),s=Math.floor(Math.random()*16)*2;if(!used.has(k+'-'+s)){used.add(k+'-'+s);planets.push({k,s,h:0})}}}
  else if(S.mode==='river'){for(let k=0;k<6;k++)riverTap(Math.random()*W*.6,H*(.1+.8*Math.random()))}
  else if(S.mode==='tiles'){releaseTiles();const a=Math.floor(Math.random()*16);tileOn(a);tileOn((a+5+Math.floor(Math.random()*8))%16)}
  else if(S.mode==='chimes'){newChimes();say('New chimes',1500)}
  else if(S.mode==='wind'){WD.d=WD.d.map(Math.random);WD.dir=Math.random()-.5;WD.last=Math.round(2+Math.random()*8);say('New wind',1500)}
  else{const ks=Object.keys(MOODS);setMood(ks[(ks.indexOf(S.mood)+1)%ks.length],true)}
  if(!running&&!['tiles','breathe','ink'].includes(S.mode))setRunning(true);
  save();
});
