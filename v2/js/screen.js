/* Temari v2 — screen */
/* ---------- Glyph: every playground drawn straight onto the dot grid so it stays readable ---------- */
let GG=null,gcols=25,grows=25,gcx=1,gcy=1;const GD=.42,GM_=.62;
function gBegin(){gcols=GCOLS();grows=Math.max(1,Math.round(gcols*H/W));gcx=W/gcols;gcy=H/grows;if(!GG||GG.length!==gcols*grows)GG=new Float32Array(gcols*grows);else GG.fill(0)}
function gp(x,y,a){const c=Math.floor(x/gcx),r=Math.floor(y/gcy);if(c<0||r<0||c>=gcols||r>=grows)return;const i=r*gcols+c;if(a>GG[i])GG[i]=a}
function gplus(x,y,a){gp(x,y,a);gp(x+gcx,y,a*.65);gp(x-gcx,y,a*.65);gp(x,y+gcy,a*.65);gp(x,y-gcy,a*.65)}
function gline(x1,y1,x2,y2,a,step=.45){const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/(gcx*step)));for(let k=0;k<=n;k++)gp(x1+(x2-x1)*k/n,y1+(y2-y1)*k/n,a)}
function gcirc(x,y,r,a,step=.45){const n=Math.max(6,Math.ceil(2*Math.PI*r/(gcx*step)));for(let k=0;k<n;k++){const t=k/n*Math.PI*2;gp(x+Math.cos(t)*r,y+Math.sin(t)*r,a)}}
function gPaint(){cx.globalCompositeOperation='source-over';cx.fillStyle='#0d0b14';cx.fillRect(0,0,W,H);for(let r=0;r<grows;r++)for(let c=0;c<gcols;c++){const a=GG[r*gcols+c];if(a>0){cx.fillStyle=`rgba(255,255,255,${a})`;cx.fillRect(c*gcx,r*gcy,gcx+.5,gcy+.5)}}}
const GDRAW={
  drift(now){const o=orb(),k=70/S.speed;gp(o.x,o.y,.85);
    DR.loops.forEach((L,i)=>{const r=o.R*ringPos(i);gcirc(o.x,o.y,r,L.muted?GD*.9:GD,L.muted?2.4:.45);
      let ph=0;if(running&&ctx&&L.last)ph=((ctx.currentTime-L.last)/(L.P*k))%1;
      const a=ph*Math.PI*2-Math.PI/2,h=Math.max(0,1-(now-L.h)/600);
      if(!L.muted&&running)for(let j=1;j<=2;j++){const b=a-j*gcx*.95/r;gp(o.x+Math.cos(b)*r,o.y+Math.sin(b)*r,Math.max(GM_,.9-j*.07))}
      const bx=o.x+Math.cos(a)*r,by=o.y+Math.sin(a)*r;if(h>0&&!L.muted)gplus(bx,by,.7+.3*h);gp(bx,by,L.muted?GM_:1)})},
  garden(now){const b=box(),cs=b.s/8;
    for(let i=0;i<64;i++){const r=i>>3,c=i&7,[x,y]=gardenXY(r,c),h=Math.max(0,1-(now-hitT[i])/300),hd=running&&ghCol.includes(c);
      if(garden[i]){if(h>0)gplus(x,y,.55+.45*h);gp(x,y,1)}else gp(x,y,hd?GM_:GD)}
    if(running)ghCol.forEach((c,h)=>{if(c>=0)gp(b.x+(c+.5)*cs,b.y-cs*.6,[1,.8,.65,.5][h])})},
  orbit(now){const o=orb();for(let k=0;k<5;k++)gcirc(o.x,o.y,o.R*ringR(k),GD);
    for(let q=0;q<32;q+=4){const a=q/32*Math.PI*2;gp(o.x+Math.sin(a)*o.R*1.08,o.y-Math.cos(a)*o.R*1.08,q%8?GD:GM_)}
    if(running&&ctx&&curCol>=0)lastAng=Math.PI*2*((curCol+Math.min(1,(ctx.currentTime-colT)/colDur))/32);
    gline(o.x,o.y,o.x+Math.sin(lastAng)*o.R*1.02,o.y-Math.cos(lastAng)*o.R*1.02,.78);gp(o.x,o.y,.9);
    planets.forEach(p=>{const[x,y]=planetXY(p),h=Math.max(0,1-(now-p.h)/350);if(h>0)gplus(x,y,.6+.4*h);gp(x,y,1)})},
  ink(now){for(let j=0;j<INK.n;j++){const y=strY(j),v=INK.vib[j],a=Math.min(1,GD+v*1.4);
      for(let x=gcx/2;x<W;x+=gcx*.5){const env=Math.exp(-Math.pow((x-INK.vx[j])/(W*.35),2));gp(x,y+Math.sin(x/W*Math.PI*6+now/25)*v*gcy*1.2*env,a)}}
    INK.trail.forEach(p=>gp(p.x,p.y,Math.min(1,p.a*1.2)))},
  river(now){POSTS.forEach(px=>{gline(px*W,H*.09,px*W,H*.93,GD);gp(px*W,H*.05,.9)});
    for(let i=0;i<flow.length;i+=12){const f=flow[i];gline(f.x-gcx*2,f.y,f.x,f.y,GD)}
    petals.forEach(p=>{const h=Math.max(0,1-(now-p.h)/400);gp(p.x-gcx*2,p.y,GM_*.8);gp(p.x-gcx,p.y,GM_);if(h>0)gplus(p.x,p.y,.6+.4*h);gp(p.x,p.y,1);gp(p.x,p.y-gcy,.75)})},
  tiles(now){for(let i=0;i<16;i++){const[x,y,ts]=tileRect(i),on=latched.some(l=>l.i===i),br=.5+.5*Math.sin(now/1000*1.3+i),n=Math.max(2,Math.round(ts/gcx));
      for(let v=0;v<n;v++)for(let u=0;u<n;u++){const edge=u===0||v===0||u===n-1||v===n-1;if(on)gp(x+(u+.5)*gcx,y+(v+.5)*gcy,edge?1:.62+.3*br);else if(edge)gp(x+(u+.5)*gcx,y+(v+.5)*gcy,GD)}}},
  compose(now){const o=orb();gp(o.x,o.y,CP.on?.9:GM_);CP.hit=CP.hit||[];
    for(let l=0;l<4;l++){if(cpName(l)==='Off')continue;const h=Math.max(0,1-(now-(CP.hit[l]||0))/700);gcirc(o.x,o.y,o.R*cpR(l),Math.min(1,(CP.on?GD:GD*.9)+h*.45),l===0?.45:1.3)}},
  wind(now){wdStep(now);const g=wdGeo();
    for(let k=0;k<11;k++){const L=g.len(k),bd=wdBend(k,now),x0=g.x(k),n=4;let px=x0,py=g.base;
      for(let s=1;s<=n;s++){const f=s/n,nx=x0+bd*L*.7*f*f,ny=g.base-L*f*Math.cos(bd*.8*f);gline(px,py,nx,ny,s===n?GM_:GD);px=nx;py=ny}}
    WD.leaves.forEach(l=>{const a=Math.max(0,1-(now-l.h)/9000);gp(l.x,l.y,Math.max(GD,a));if(l.big)gp(l.x+gcx,l.y,a*.8)})},
  chimes(now){const g=chGeo();gline(g.b.x+g.b.s*.04,g.bar,g.b.x+g.b.s*.96,g.bar,GM_);
    for(let k=0;k<7;k++){const h=Math.max(0,1-(now-CH.h[k])/900),sw=Math.sin(now/140+k)*CH.sw[k]*gcx*1.2;gline(g.x(k),g.bar+gcy,g.x(k)+sw,g.bar+g.len(k),Math.min(1,GD+h*.7));if(h>0)gp(g.x(k)+sw,g.bar+g.len(k),1)}}
};
function sample(cols){
  const rows=Math.max(1,Math.round(cols*H/W));
  if(pc.width!==cols||pc.height!==rows){pc.width=cols;pc.height=rows;mc.width=cols*4;mc.height=rows*4}
  mcx.drawImage(scene,0,0,mc.width,mc.height);pcx.drawImage(mc,0,0,cols,rows);
  return[rows,pcx.getImageData(0,0,cols,rows).data];
}
function pixelOut(){
  const cols=S.fmt==='vt'?18:26,[rows,d]=sample(cols);
  out.fillStyle='#070606';out.fillRect(0,0,W,H);
  out.globalCompositeOperation='lighter';out.globalAlpha=.28;out.drawImage(pc,0,0,W,H);out.globalAlpha=1;out.globalCompositeOperation='source-over';
  const cw=W/cols,ch=H/rows,g=Math.min(cw,ch)*.12,r=Math.min(cw,ch)*.2;
  const f=v=>Math.min(255,255*1.35*Math.pow(Math.max(0,v-30)/225,1.7))|0;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=(y*cols+x)*4,m=Math.max(d[i],d[i+1],d[i+2]);
    out.fillStyle=m<52?'rgba(255,255,255,.035)':`rgb(${f(d[i])},${f(d[i+1])},${f(d[i+2])})`;
    rr(out,x*cw+g,y*ch+g,cw-2*g,ch-2*g,r);out.fill();
  }
}
function glyphOut(){
  const cols=GCOLS(),[rows,d]=sample(cols);
  out.fillStyle='#050505';out.fillRect(0,0,W,H);
  const cw=W/cols,ch=H/rows,g=Math.min(cw,ch)*.15;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=(y*cols+x)*4,L=.3*d[i]+.59*d[i+1]+.11*d[i+2];
    const a=L<72?0:Math.ceil(Math.min(1,Math.pow((L-72)/150,1.3))*4)/4;
    if(a>=.75){out.fillStyle='rgba(255,255,255,.09)';out.fillRect(x*cw-g,y*ch-g,cw+2*g,ch+2*g)}
    out.fillStyle=a?`rgba(255,255,255,${.25+.75*a})`:'rgba(255,255,255,.05)';
    out.fillRect(x*cw+g,y*ch+g,cw-2*g,ch-2*g);
  }
}

const DIG=['01110100011001110101110011000101110','00100011000010000100001000010001110','01110100010000100010001000100011111','11111000100010000010000011000101110','00010001100101010010111110001000010','11111100001111000001000011000101110','00110010001000011110100011000101110','11111000010001000100010000100001000','01110100011000101110100011000101110','01110100011000101111000010001001100'];
let VOL={k:'',v:0,until:0},volT;
const FONT=(()=>{const g={'1':'.#.|##.|.#.|.#.|###','2':'##.|..#|.#.|#..|###','3':'##.|..#|.#.|..#|##.','4':'#.#|#.#|###|..#|..#','+':'...|.#.|###|.#.|...','-':'...|...|###|...|...',A:'.#.|#.#|###|#.#|#.#',B:'##.|#.#|##.|#.#|##.',C:'.##|#..|#..|#..|.##',D:'##.|#.#|#.#|#.#|##.',E:'###|#..|##.|#..|###',F:'###|#..|##.|#..|#..',G:'.##|#..|#.#|#.#|.##',H:'#.#|#.#|###|#.#|#.#',I:'#|#|#|#|#',J:'..#|..#|..#|#.#|.#.',K:'#.#|#.#|##.|#.#|#.#',L:'#..|#..|#..|#..|###',M:'#...#|##.##|#.#.#|#...#|#...#',N:'#..#|##.#|#.##|#..#|#..#',O:'.#.|#.#|#.#|#.#|.#.',P:'##.|#.#|##.|#..|#..',Q:'.#.|#.#|#.#|##.|.##',R:'##.|#.#|##.|#.#|#.#',S:'.##|#..|.#.|..#|##.',T:'###|.#.|.#.|.#.|.#.',U:'#.#|#.#|#.#|#.#|###',V:'#.#|#.#|#.#|#.#|.#.',W:'#...#|#...#|#.#.#|##.##|#...#',X:'#.#|#.#|.#.|#.#|#.#',Y:'#.#|#.#|.#.|.#.|.#.',Z:'###|..#|.#.|#..|###'};for(const k in g)g[k]=g[k].split('|');return g})();
const txtW=t=>[...t].reduce((a,ch)=>a+(FONT[ch]?FONT[ch][0].length:2)+1,-1);
function dotText(t,c0,r0,col,cell){let c=c0;for(const ch of t){const gl=FONT[ch];if(gl){gl.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='#')cell(c+x,r0+y,col)}));c+=gl[0].length+1}else c+=3}}
let PICK={until:0,list:[],name:k=>k};
const NARROW={M:'#.#|###|#.#|#.#|#.#',W:'#.#|#.#|#.#|###|#.#',N:'##.|#.#|#.#|#.#|#.#'};
function pickText(t,cols,r0,f,cell,now){let w=txtW(t);if(w>cols-3){const g0={};for(const k in NARROW){g0[k]=FONT[k];FONT[k]=NARROW[k].split('|')}w=txtW(t);
    if(w>cols-3){const span=w+cols,off=now?Math.floor(now/120)%span:cols-1;dotText(t,cols-off,r0,f,(c,r,col)=>{if(c>=0&&c<cols)cell(c,r,col)})}else dotText(t,Math.floor((cols-w)/2),r0,f,cell);
    for(const k in g0)FONT[k]=g0[k];return}
  dotText(t,Math.floor((cols-w)/2),r0,f,cell)}
function drawPick(now){
  const cols=GCOLS(),rows=Math.max(1,Math.round(cols*H/W)),cw=W/cols,ch=H/rows,L=PICK.list,i=L.indexOf(PICK.cur());if(i<0)return;
  const cell=(c,r,f)=>{cx.fillStyle=f;cx.fillRect(c*cw,r*ch,cw+.5,ch+.5)},mid=Math.floor(rows/2)-2;
  cx.fillStyle='#0d0b14';cx.fillRect(0,(mid-9)*ch,W,23*ch);
  (L.length>1?[[-1,'#5a5a5a'],[0,'#fff'],[1,'#5a5a5a']]:[[0,'#fff']]).forEach(([d,f])=>{const k=L[(i+d+L.length)%L.length];pickText(PICK.name(k).toUpperCase(),cols,mid+d*8,f,cell,d?0:now)});
}
let GUIDE={until:0,lines:[]};
function showGuide(i){if(!S.studio||ST.rec>=0)return;GUIDE={until:performance.now()+3200,lines:[(i+1)+' '+ROLES[i][0],ROLES[i][1],ROLES[i][2]]};$('msg').classList.remove('show')}
function drawGuide(now){const cols=GCOLS(),rows=Math.max(1,Math.round(cols*H/W)),cw=W/cols,ch=H/rows,cell=(c,r,f)=>{cx.fillStyle=f;cx.fillRect(c*cw,r*ch,cw+.5,ch+.5)},mid=Math.floor(rows/2)-2;
  cx.fillStyle='#0d0b14';cx.fillRect(0,(mid-9)*ch,W,23*ch);GUIDE.lines.forEach((t,k)=>pickText(t,cols,mid+(k-1)*7,k?'#8a8a8a':'#fff',cell,0))}
function showPick(list,cur,name,lcdName){PICK={until:performance.now()+1300,list,cur,name};$('msg').classList.remove('show');$('lcdMode').textContent=lcdName.toUpperCase();clearTimeout(volT);volT=setTimeout(lcd,1300)}
function setSound(v,show){S.sound=v;initAudio();if(ctx)voice(note(4),ctx.currentTime+.01,.4);renderCtx();save();
  if(show)showPick([v],()=>S.sound,k=>SOUNDS[k].n,SOUNDS[v].n)}
const stLocked=()=>{try{return!!(ST.song&&(ST.tr.some(Boolean)||ST.rec>=0))}catch(e){return false}};let lockSaid=0;
function lockMsg(){if(performance.now()-lockSaid<2500)return;lockSaid=performance.now();say(`Your song is in ${MOODS[ST.song.mood].n} at ${ST.song.speed} BPM so the tracks fit. Clear all tracks to change it.`,3500)}
function setMood(v,show){if(stLocked()&&v!==ST.song.mood){lockMsg();renderCtx();return}S.mood=v;setPal();buildKbd();if(droneV.length){droneOff();droneOn()}renderCtx();save();
  if(show)showPick([v],()=>S.mood,k=>MOODS[k].n,MOODS[v].n)}
function showVol(k,v,name){VOL={k,v,until:performance.now()+1300};$('msg').classList.remove('show');$('lcdMode').textContent=(name||(k==='master'?'Volume':AMB[k])).toUpperCase();clearTimeout(volT);volT=setTimeout(lcd,1300)}
function drawVol(){
  const cols=GCOLS(),rows=Math.max(1,Math.round(cols*H/W)),cw=W/cols,ch=H/rows;
  const t=String(VOL.v),dw=t.length*6-1,c0=Math.floor((cols-dw)/2),r0=Math.floor((rows-10)/2),b0=Math.floor((cols-15)/2);
  const cell=(c,r,f)=>{cx.fillStyle=f;cx.fillRect(c*cw,r*ch,cw+.5,ch+.5)};
  cx.fillStyle='#0d0b14';cx.fillRect((Math.min(c0,b0)-1)*cw,(r0-1)*ch,(Math.max(dw,15)+2)*cw,12*ch);
  [...t].forEach((d,i)=>{const p=DIG[+d];for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(p[y*5+x]==='1')cell(c0+i*6+x,r0+y,'#fff')});
  if(!VOL.nobar){const n=Math.round(VOL.v/100*8);for(let i=0;i<8;i++)cell(b0+i*2,r0+9,i<n?'#fff':'#6e6e6e')}
}
function loop(now){
  if(ctx)while(queue.length&&queue[0].t<=ctx.currentTime){
    const q=queue.shift();
    if(q.y==='col'){curCol=q.c;colT=q.t;colDur=q.d}
    else if(q.y==='gh')ghCol[q.h]=q.c;
    else if(q.y==='cp'){const o=orb(),a=Math.random()*Math.PI*2,r=o.R*cpR(q.l);bloom(o.x+Math.cos(a)*r,o.y+Math.sin(a)*r,q.l*2,q.l?.7:1.3);CP.hit=CP.hit||[];CP.hit[q.l]=now;const kb=document.querySelector(`.cpk[data-l="${q.l}"]`);if(kb){kb.setAttribute('aria-pressed','true');setTimeout(()=>kb.setAttribute('aria-pressed','false'),180)}}
    else if(q.y==='w'&&S.mode==='wind')wdLeaf(q.i,now);
    else if(q.y==='ch'&&S.mode==='chimes'){CH.h[q.r]=now;CH.sw[q.r]=Math.max(CH.sw[q.r],.7);const g=chGeo();bloom(g.x(q.r),g.bar+g.len(q.r),q.r,.7)}
    else if(q.y==='g'&&S.mode==='garden'){if(!q.h)bloom(...gardenXY(q.r,q.c),q.r,.8);hitT[q.r*8+q.c]=now}
    else if(q.y==='o'&&S.mode==='orbit'){bloom(...planetXY(q.p),q.p.k);q.p.h=now}
    else if(q.y==='d'&&S.mode==='drift'){const o=orb(),L=DR.loops[q.i];if(L){L.h=now;bloom(o.x,o.y-o.R*ringPos(q.i),q.i,.8)}}
  }
  const t=now/1000;
  cx.globalCompositeOperation='source-over';cx.fillStyle=`rgba(13,11,20,${MODES[S.mode].fade})`;cx.fillRect(0,0,W,H);
  cx.globalCompositeOperation='lighter';
  for(let k=0;k<2;k++){const ax=W*(.5+.35*Math.sin(t*.13+k*2.4)),ay=H*(.5+.3*Math.cos(t*.17+k*1.7));glow(ax,ay,Math.max(W,H)*(.45+energy*.2),k?6:0,.03+energy*.05)}
  energy*=.985;
  cx.globalCompositeOperation='source-over';
  MODES[S.mode].draw(now);
  const gk=S.compose?'compose':S.mode,GM=S.disp==='glyph'&&GDRAW[gk];
  if(GM){gBegin();GDRAW[gk](now);
    for(let i=blooms.length-1;i>=0;i--){const b=blooms[i];b.r+=1.8*dpr*(1+S.shim/300)*b.big;b.a*=.95;if(b.a>.3)gcirc(b.x,b.y,b.r,Math.min(.9,b.a));if(b.a<.02||b.a<=.3)blooms.splice(i,1)}
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy-=.004*dpr;p.a*=.975;if(p.a>.4)gp(p.x,p.y,p.a);if(p.a<.03)parts.splice(i,1)}
    gPaint()}
  if(now<YS.showUntil)drawWaves(Math.min(1,(YS.showUntil-now)/800));
  cx.globalCompositeOperation='lighter';
  if(!GM){
  for(let i=blooms.length-1;i>=0;i--){const b=blooms[i];b.r+=1.8*dpr*(1+S.shim/300)*b.big;b.a*=.963;cx.strokeStyle=col(b.ci,b.a*.8);cx.lineWidth=2*dpr;cx.beginPath();cx.arc(b.x,b.y,b.r,0,7);cx.stroke();glow(b.x,b.y,b.r*.6,b.ci,b.a*.3);if(b.a<.02)blooms.splice(i,1)}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy-=.004*dpr;p.a*=.975;dot(p.x,p.y,p.s,col(p.ci,p.a));if(p.a<.03)parts.splice(i,1)}}
  cx.globalCompositeOperation='source-over';
  if(YS.photo&&now<YS.photoUntil)drawPhoto(now);
  if(now<VOL.until)drawVol();else if(now<PICK.until)drawPick(now);else if(now<GUIDE.until)drawGuide(now);
  if(S.disp==='pixel')pixelOut();else if(S.disp==='glyph')glyphOut();else out.drawImage(scene,0,0);
  if(INTRO.on)drawIntro(now);
  if(S.studio&&ctx&&(ST.rec>=0||ST.playing)&&(now|0)%3===0)stDraw();
  if(rec)$('lcdState').textContent='● '+fmtT((performance.now()-recStart)/1000);
  if(S.compose&&ctx)$('cpRec').textContent=rec?'Stop':recState==='ready'?'Save':'Rec';
  if(S.studio&&ST.inA){const d=new Float32Array(ST.inA.fftSize);ST.inA.getFloatTimeDomainData(d);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));$('stIn').style.setProperty('--lv',Math.min(1,p*1.4).toFixed(2))}
  if(!rec&&S.studio&&ctx&&(ST.rec>=0||ST.playing)){const tt=Math.max(0,ctx.currentTime-ST.t0);$('lcdState').textContent=(ST.rec>=0?(ctx.currentTime<ST.t0?'READY':'● T'+(ST.rec+1)):'▶')+' '+fmtT(tt)}
  requestAnimationFrame(loop);
}
/* ---------- Intro: 手毬 (temari) appears in dots, then falls and bounces like a little ball ---------- */
const INTRO={on:false,t0:0,dots:[],chimed:false,fall:2300};
async function startIntro(){
  try{await Promise.race([document.fonts.load('700 56px "Noto Sans JP"','手毬'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  g.font='700 58px "Noto Sans JP","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif';g.fillText('手',32,34);g.fillText('毬',96,34);
  const d=document.createElement('canvas');d.width=33;d.height=16;const dg=d.getContext('2d');dg.drawImage(c,0,0,64,64,0,0,16,16);dg.drawImage(c,64,0,64,64,17,0,16,16);
  const px=dg.getImageData(0,0,33,16).data,dots=[];for(let y=0;y<16;y++)for(let x=0;x<33;x++)if(px[(y*33+x)*4+3]>95)dots.push({c:4+x,r:12+y,d:Math.random()*900});
  if(dots.length<30||zen)return;INTRO.dots=dots;INTRO.t0=performance.now();INTRO.on=true;
}
function drawIntro(now){
  const t=now-INTRO.t0;if(t>INTRO.fall+1500){INTRO.on=false;if(!S.tourDone&&S.compose){sayHeld=null;setTimeout(startTour,200)}else if(sayHeld){say(...sayHeld);sayHeld=null}return}
  const n=41,cw=W/n,ch=H/n,g=Math.min(cw,ch)*.15;out.fillStyle='#050505';out.fillRect(0,0,W,H);
  out.fillStyle='rgba(255,255,255,.05)';for(let y=0;y<n;y++)for(let x=0;x<n;x++)out.fillRect(x*cw+g,y*ch+g,cw-2*g,ch-2*g);
  const ft=Math.max(0,t-INTRO.fall);
  INTRO.dots.forEach(p=>{let a=Math.min(1,Math.max(0,(t-p.d)/320)),r=p.r;
    if(ft>0){const u=Math.max(0,ft-p.d*.25)/1000,fl=35;let y=p.r+34*u*u;if(y>fl){y=fl-(y-fl)*.35}r=Math.round(y);a*=Math.max(0,1-ft/1300)}
    if(a>0){out.fillStyle=`rgba(255,255,255,${.25+.75*a})`;out.fillRect(p.c*cw+g,r*ch+g,cw-2*g,ch-2*g)}})
}
function introChime(){if(!INTRO.on||INTRO.chimed)return;INTRO.chimed=true;initAudio();if(!ctx)return;const t=ctx.currentTime+.03;[2,4,7].forEach((k,i)=>voice(note(k),t+i*.24,.42,'bell'));
  const e=performance.now()-INTRO.t0;if(e<INTRO.fall)INTRO.fall=Math.max(e+700,1200)}
addEventListener('pointerdown',introChime,{capture:true});
startIntro();
const fmtT=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
requestAnimationFrame(loop);

const pt=e=>{const rc=cv.getBoundingClientRect(),r=RD();return r===90?[(e.clientY-rc.top)*W/rc.height,(rc.right-e.clientX)*H/rc.width]:r===-90?[(rc.bottom-e.clientY)*W/rc.height,(e.clientX-rc.left)*H/rc.width]:[(e.clientX-rc.left)*W/rc.width,(e.clientY-rc.top)*H/rc.height]};let dragging=false;
cv.addEventListener('pointerdown',e=>{
  if(S.compose){initAudio();if(ctx){const[x,y]=pt(e);cpTap(x,y)}return}
  initAudio();const[x,y]=pt(e);dragging=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(!touched&&!['breathe','tiles','ink'].includes(S.mode)){touched=true;if(!running)setRunning(true)}
  MODES[S.mode].tap(x,y);
});
cv.addEventListener('pointermove',e=>{if(!dragging)return;const m=MODES[S.mode];if(m.drag){const[x,y]=pt(e);m.drag(x,y)}});
const pUp=()=>{if(!dragging)return;dragging=false;paintLast=-1;tLast=-1;orbLast='';const m=MODES[S.mode];if(m.up)m.up()};
cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pUp);

/* ---------- fit the device to one screen ---------- */
const dev=$('device');
function fit(){if(zen){dev.style.transform='none';return}const r=RD(),sw=r!==0,aw=(sw?innerHeight:innerWidth)-(S.wide?4:8),ah=(sw?innerWidth:innerHeight)-(S.wide?4:8);
  if(S.wide){const w=Math.round(Math.max(820,Math.min(1200,dev.offsetHeight*aw/ah)))+'px';if(dev.style.width!==w)dev.style.width=w}else if(dev.style.width)dev.style.width='';
  const s=Math.min(aw/dev.offsetWidth,ah/dev.offsetHeight,1.35);dev.style.transform=(r?`rotate(${r}deg) `:'')+`scale(${s})`}
new ResizeObserver(fit).observe(dev);addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,250));if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',()=>setTimeout(fit,50));fit();
