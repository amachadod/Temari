/* Temari v2 — record-midi */
/* ---------- recording: Rec → Stop → Save ---------- */
(async()=>{for(let k=0;k<20&&!window.claude;k++)await new Promise(r=>setTimeout(r,250));try{dl=window.claude?await window.claude.use('downloads'):null}catch(e){dl=null}})();
const pick=l=>{for(const m of l)if(MediaRecorder.isTypeSupported(m))return m;return ''};
function startRec(){
  initAudio();
  if(!ctx||!recDest||!window.MediaRecorder){say('Recording is not supported in this browser.');return}
  const audioOnly=true;let stream,mime;
  if(audioOnly){stream=recDest.stream;mime=pick(['audio/mp4','audio/webm;codecs=opus','audio/webm'])}
  else{
    if(!cv.captureStream){say('Video capture is not supported here. Switch Screen → Rec snd.');return}
    stream=new MediaStream([...cv.captureStream(30).getVideoTracks(),...recDest.stream.getAudioTracks()]);
    mime=pick(['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']);
  }
  try{rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:8e6}:{})}catch(e){rec=null;say('Could not start recording here.');return}
  const type=rec.mimeType||mime||'video/webm';lastExt=type.includes('mp4')?(audioOnly?'m4a':'mp4'):'webm';
  chunks=[];
  rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  rec.onstop=()=>{lastBlob=new Blob(chunks,{type});recState='ready';$('rec').textContent='◆ Save';$('rec').classList.add('live');lcd();
    say(`Clip ready (${(lastBlob.size/1048576).toFixed(1)} MB). Press Save, or Clear to discard.`,5000)};
  rec.start(500);recStart=performance.now();recState='rec';$('rec').textContent='■ Stop';$('rec').classList.add('live');
  if(!running&&S.mode!=='tiles'){touched=true;setRunning(true)}
}
function stopRec(){const r=rec;rec=null;$('rec').classList.remove('live');if(r&&r.state!=='inactive')r.stop()}
async function shareOrSave(blob,name,label){
  if(!dl&&navigator.canShare){try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});say(label+' is ready.',2500);return}}catch(e){if(e&&e.name==='AbortError'){say('Export cancelled.');return}}}
  saveBlob(blob,name)}
function saveBlob(blob,name){if(!dl){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);say('Saved to your downloads.');return}
  dl.save({filename:name,data:blob}).then(()=>say('Saved.')).catch(e=>say(e&&e.code==='declined'?'Save cancelled.':'Could not save here.'))}
function saveRec(){
  if(!dl){try{const u=URL.createObjectURL(lastBlob),a=document.createElement('a');a.href=u;a.download=`temari-${S.mode}.${lastExt}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);say('Saved to your downloads.');recState='idle';lastBlob=null;$('rec').textContent='● Rec';$('rec').classList.remove('live');lcd()}catch(e){say('Saving is not available in this view.')}return}
  dl.save({filename:`temari-${S.mode}.${lastExt}`,data:lastBlob}).then(()=>{say('Saved.');recState='idle';lastBlob=null;$('rec').textContent='● Rec';$('rec').classList.remove('live');lcd()})
    .catch(e=>say(e&&e.code==='declined'?'Save cancelled. Press Save to try again.':e&&e.code==='host_unavailable'?'This app cannot save files. Open the page in a browser.':'Could not save here.'));
}
$('rec').addEventListener('click',()=>{if(rec)stopRec();else if(recState==='ready')saveRec();else startRec()});

/* ---------- MIDI (FM-1) ---------- */
function onMidi(e){
  const[s,d1,d2]=e.data,type=s&0xf0;
  if(type===0x90&&d2>0){if(!ctx||ctx.state!=='running')return;voice(d1,ctx.currentTime+.005,d2/127*.8);bloom(((d1%24)+.5)/24*W,H*Math.min(.92,Math.max(.08,1-(d1-36)/60)),(d1*5)%8)}
  else if(type===0xb0){const id=['space','echo','shim','speed'][d1%4],[mn,mx]=KN[id];setK(id,mn+(mx-mn)*d2/127)}
}
if(navigator.requestMIDIAccess){
  navigator.requestMIDIAccess().then(acc=>{
    const hook=()=>{const names=[];acc.inputs.forEach(inp=>{names.push(inp.name);inp.onmidimessage=onMidi});if(names.length)say('MIDI: '+names.join(', ')+'. Tap the screen to wake the audio.')};
    hook();acc.onstatechange=hook;
  }).catch(()=>{});
}
lcd();
setPlace(S.place);if(S.tourDone===false&&!INTRO.on&&S.compose)setTimeout(()=>{if(!INTRO.on&&!tourOn)startTour()},1800);
