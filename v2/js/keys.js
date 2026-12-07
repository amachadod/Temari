/* Temari v2 — keys */
/* ---------- Keys: 14 white keys = scale notes, black keys = soft in-scale chords ---------- */
const KB=$('kbd'),NW=14,BL=[0,1,3,4,5,7,8,10,11,12];
function buildKbd(){
  const L=mood().iv.length;let h='';
  for(let i=0;i<NW;i++)h+=`<div class="w${i%L===0?' root':''}" data-n="w${i}" style="left:calc(${i}*100%/${NW} + 1px);width:calc(100%/${NW} - 3px)"></div>`;
  BL.forEach(i=>h+=`<div class="b" data-n="b${i}" style="left:calc(${i+1}*100%/${NW} - 100%/${NW*3.2});width:calc(100%/${NW*1.6})"></div>`);
  KB.innerHTML=h;
}
function kbPlay(id){
  initAudio();if(!ctx)return;if(ctx.state!=='running')ctx.resume();touched=true;
  const i=+id.slice(1),t=ctx.currentTime+.005,ns=id[0]==='w'?[note(i)]:[note(i),note(i+2),note(i+4)];
  ns.forEach((m,k)=>voice(m,t+k*.012,id[0]==='w'?.55:.32));
  bloom((i+.5)/NW*W,H*(.78-i/NW*.56),i%8,id[0]==='b'?1.4:1);
  const el=KB.querySelector(`[data-n="${id}"]`);if(el){el.classList.add('on');setTimeout(()=>el.classList.remove('on'),160)}
}
const kbHeld={};
KB.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-n]');if(!el)return;e.preventDefault();try{KB.setPointerCapture(e.pointerId)}catch(_){}kbHeld[e.pointerId]=el.dataset.n;kbPlay(el.dataset.n)});
KB.addEventListener('pointermove',e=>{if(!(e.pointerId in kbHeld))return;const el=document.elementFromPoint(e.clientX,e.clientY),n=el&&KB.contains(el)&&el.dataset.n;if(n&&n!==kbHeld[e.pointerId]){kbHeld[e.pointerId]=n;kbPlay(n)}});
['pointerup','pointercancel'].forEach(t=>KB.addEventListener(t,e=>{delete kbHeld[e.pointerId]}));
const KMAP={a:'w0',s:'w1',d:'w2',f:'w3',g:'w4',h:'w5',j:'w6',k:'w7',l:'w8',';':'w9',"'":'w10',w:'b0',e:'b1',t:'b3',y:'b4',u:'b5',o:'b7',p:'b8'};
addEventListener('keydown',e=>{if(!S.wide||zen||e.repeat||e.metaKey||e.ctrlKey)return;const n=KMAP[e.key.toLowerCase()];if(n){kbPlay(n);e.preventDefault()}});
function setWide(v){S.wide=v;dev.classList.toggle('wide',v);buildKbd();renderCtx();save();requestAnimationFrame(fit);
  say(v?(touchDev&&innerHeight>innerWidth?'Keys on. Turn your phone sideways and play the keys.':'Keys on. Every key is in the scale.'):'Keys off.',3500)}
buildKbd();
