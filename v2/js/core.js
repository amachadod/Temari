/* Temari v2 — core */
const $=id=>document.getElementById(id);
let rec=null,recState='idle',chunks=[],recStart=0,lastBlob=null,lastExt='webm',dl=null;
const MOODS={
  dawn:{n:'Dawn',iv:[0,2,4,7,9],root:60,c:['#ff8fab','#ffb38a','#ffe08a','#b8f2a0','#8ff0d8','#8ac7ff','#b49cff','#f0a6ff']},
  dusk:{n:'Dusk',iv:[0,3,5,7,10],root:57,c:['#c3a6ff','#9fb4ff','#7fd1ff','#8ff0d8','#ff9ecf','#ffc6a8','#a58cff','#7aa2ff']},
  dream:{n:'Dream',iv:[0,2,4,6,7,9,11],root:60,c:['#ffd1f0','#c7f9ff','#e2c7ff','#fff3b0','#b8ffd9','#ffc2d1','#bde0ff','#f6d6ff']},
  kyoto:{n:'Kyoto',iv:[0,1,5,7,8],root:62,c:['#ff6f61','#ffb7c5','#f6e7c1','#e0b04a','#8fc69a','#6f8fcf','#c9a0dc','#ffd6a5']},
  snow:{n:'Snow',iv:[0,2,3,7,8],root:57,c:['#eaf6ff','#cfe8ff','#b5d8ff','#e6e0ff','#d0f4f0','#ffffff','#bcd3e8','#dfe9f5']},
  cave:{n:'Cave',iv:[0,1,5,6,10],root:59,c:['#7a6cff','#5a8bd6','#9b7ad8','#4fb3a9','#c08ad0','#6d7fb8','#8c6fd1','#5fa0c7']},
  island:{n:'Island',iv:[0,4,5,7,11],root:60,c:['#5ee3d1','#ffd166','#ff8fa3','#7bdff2','#b2f7ef','#f7d6e0','#ffe29a','#9ee493']},
  mist:{n:'Mist',iv:[0,2,3,5,7,9,10],root:62,c:['#cfd8dc','#b0bec5','#d7ccc8','#c5cae9','#b2dfdb','#e1bee7','#dcedc8','#cfd8dc']},
  ocean:{n:'Ocean',iv:[0,2,3,5,7,8,10],root:55,c:['#2ec4ff','#3a86ff','#4cc9f0','#4895ef','#56cfe1','#64dfdf','#5390d9','#80ffdb']},
};
const MAIN_MOODS=['dawn','dusk','dream','kyoto'],SMAIN=['bell','pad','koto','shaku'],SMORE=['glass','mallet','kalimba','epiano','glow','warm'];let moreView=null;const MORE=Object.keys(MOODS).filter(k=>!MAIN_MOODS.includes(k));
const SOUNDS={
  bell:{n:'Bells',ratio:3.5,idx:2.2,att:.005,rel:3.2,md:.8,oct:0,rv:1},
  pad:{n:'Pad',ratio:1,idx:1.1,att:.8,rel:4.5,md:1,oct:-12,rv:1,lp:4,chorus:true},
  glass:{n:'Glass',ratio:7,idx:1.1,att:.01,rel:2.6,md:.9,oct:12,rv:1.15},
  kalimba:{n:'Kalimba',ratio:5.4,idx:2.2,att:.001,rel:1.3,md:.07,oct:0,rv:.45,click:.05},
  koto:{n:'Koto',ratio:3,idx:2.8,att:.001,rel:1.9,md:.06,oct:0,rv:.55,bend:35,click:.04},
  shaku:{n:'Flute',ratio:1,idx:.35,att:.18,rel:2.2,md:1,oct:0,breath:true,rv:.85,lp:5},
  mallet:{n:'Mallet',ratio:4,idx:1.4,att:.001,rel:1.1,md:.05,oct:-12,rv:.5,click:.06},
  epiano:{n:'E.Piano',ratio:1,idx:1.7,att:.002,rel:2.8,md:.22,oct:0,tine:true,rv:.6,trem:true},
  glow:{n:'Glow',pad:true,att:1.8,rel:6.5,oct:-12},
  warm:{n:'Warm',soft:true,att:.05,rel:2.6,oct:0},
  yours:{n:'Sample',ratio:1,idx:1,att:.02,rel:3,md:1,oct:0}
};
const HINTS={
  drift:'Plays itself. Tap a ring to mute it. Centre: new piece.',
  garden:'Tap dots to plant notes. Play sends four playheads.',
  orbit:'Place planets on the rings. The beam plays them.',
  ink:'Drag across the strings to strum.',
  river:'Drop petals in the water. They chime on the lines.',
  tiles:'Hold up to three squares for soft chords.',
  chimes:'Wind chimes. Brush the rods. Tap the bar: new loops.',
  wind:'Endless wind melody. Touch to steer: left low, right high, up stronger.',
  breathe:'Follow the circle: in 4, hold 2, out 6.'
};
const NAMES={garden:'Garden',orbit:'Orbit',drift:'Drift',ink:'Ink',river:'River',tiles:'Tiles',chimes:'Chimes',wind:'Wind'};
const PAGES={mood:'Mood',sound:'Sound',layer:'Layer',fx:'FX',yours:'Sample',look:'Look'};
const LOOKS={glyph:{n:'White',d:'glyph'},void:{n:'Void',d:'glyph'},alu:{n:'Aluminium',d:'glyph'}};
const KN={space:[0,100],echo:[0,100],shim:[20,200],speed:[40,120],mvol:[0,100]};
const AMB={drone:'Drone',water:'Water',rain:'Rain',nature:'Nature',wind:'Wind',tape:'Tape'};

let S={mvol:80,mode:'garden',mood:'dawn',sound:'bell',space:65,echo:35,shim:100,speed:70,fmt:'sq',rk:'video',drone:false,water:false,rain:false,nature:false,wind:false,vol:{drone:60,water:60,rain:60,nature:60,wind:60,tape:60},volv:0,place:'compose',tourDone:false,wide:false,studio:false,compose:false,seenTip:false,fxTape:false,fxDark:false,kankyo:false,famHint:false,disp:'glyph',look:'glyph',page:'mood'};
let saved={};try{saved=JSON.parse(localStorage.getItem('temari2')||'{}')||{}}catch(e){}
for(const k in S)if(typeof saved[k]===typeof S[k])S[k]=saved[k];
S.mode='garden';S.disp='glyph';if(S.page==='screen')S.page='look';if(!MOODS[S.mood])S.mood=S.mood==='sakura'?'kyoto':'dawn';if(!SOUNDS[S.sound])S.sound='bell';if(!LOOKS[S.look])S.look=S.look==='sumi'?'void':'glyph';if(!PAGES[S.page])S.page='mood';
S.fmt='sq';S.tape=false;S.rk='audio';if(typeof S.wide!=='boolean')S.wide=false;
S.studio=false;S.compose=false;S.wide=false;if(!['compose','toys','keys','studio'].includes(S.place))S.place='compose';{const v0=S.volv===2?S.vol:null;S.vol={};for(const k of ['drone','water','rain','nature','wind','tape'])S.vol[k]=Math.max(0,Math.min(100,(v0&&+v0[k]===+v0[k]?+v0[k]:60)));S.volv=2}
for(const k in KN)S[k]=Math.max(KN[k][0],Math.min(KN[k][1],+S[k]||KN[k][0]));
let garden=Array.isArray(saved.garden)&&saved.garden.length===64?saved.garden.map(Boolean):(()=>{const g=new Array(64).fill(false);[[5,0],[7,0],[3,1],[1,2],[4,3],[6,4],[7,4],[2,5],[0,6],[3,7]].forEach(([r,c])=>g[r*8+c]=true);return g})();
let planets=Array.isArray(saved.planets)?saved.planets.filter(p=>p&&p.k>=0&&p.k<5&&p.s>=0&&p.s<32).map(p=>({k:p.k|0,s:p.s|0,h:0})):[[0,0],[2,6],[1,12],[3,16],[4,22],[2,26],[0,20]].map(([k,s])=>({k,s,h:0}));
let saveT;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('temari2',JSON.stringify({...S,cp:{opt:CP.opt,vol:CP.vol,pace:CP.pace},garden,planets:planets.map(p=>({k:p.k,s:p.s}))}))}catch(e){}},300)};

const mood=()=>MOODS[S.mood];
const note=i=>{const m=mood(),L=m.iv.length;return m.root+12*Math.floor(i/L)+m.iv[((i%L)+L)%L]};
let RGB=[];const setPal=()=>{RGB=mood().c.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)))};setPal();
const col=(i,a)=>{const c=RGB[((i%8)+8)%8];return `rgba(${c[0]},${c[1]},${c[2]},${a})`};
