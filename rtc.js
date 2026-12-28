(()=>{
const WS='wss://walkie-talkie-9j6dka8v.livekit.cloud';
const code=()=>$('c').value.trim(),me=()=>localStorage.getItem('myname')||'';
const boss=()=>!!window.ADMIN&&me().toLowerCase()===window.ADMIN;
const R={};
let calling=0,talking=0,living=0,beat=0,clsTok='',busy=0,q=Promise.resolve();
const lib=new Promise((ok,no)=>{const s=document.createElement('script');s.src='livekit.js';s.onload=ok;s.onerror=no;document.head.append(s)});
const inApp=()=>$('app').style.display==='block';

function show(track,key,mine){
 const el=track.attach();el.dataset.r=key;
 if(track.kind==='video'){el.playsInline=true;if(mine)el.muted=true;$('vids').append(el)}
 else{el.style.display='none';document.body.append(el)}}
const clear=key=>document.querySelectorAll('[data-r="'+key+'"]').forEach(e=>e.remove());

async function open(key){
 if(R[key])return R[key];
 return R[key]=(async()=>{
  await lib;
  const {url,headers}={url:sb.supabaseUrl+'/functions/v1/lk-token',headers:{apikey:sb.supabaseKey,'Content-Type':'application/json'}};
  const res=await fetch(url,{method:'POST',headers,body:JSON.stringify({room:key,code:code(),name:me(),secret:localStorage.getItem('cactus_secret'),pw:$('pw')?$('pw').value:''})});
  const d=await res.json();if(!d.token)throw new Error(d.error||res.status);
  const L=LivekitClient,room=new L.Room({adaptiveStream:true,dynacast:true});
  room.on(L.RoomEvent.TrackSubscribed,t=>show(t,key))
   .on(L.RoomEvent.TrackUnsubscribed,t=>t.detach().forEach(e=>e.remove()))
   .on(L.RoomEvent.LocalTrackPublished,p=>{if(p.track.kind==='video')show(p.track,key,1)})
   .on(L.RoomEvent.LocalTrackUnpublished,p=>p.track.detach().forEach(e=>e.remove()))
   .on(L.RoomEvent.ActiveSpeakersChanged,s=>{if(key==='class'&&!talking)st(s.length?'🔊 '+s.map(p=>p.name).join('، '):'آماده')});
  await room.connect(WS,d.token);
  return room})().catch(e=>{delete R[key];toast('اتصال تماس برقرار نشد: '+e.message,6000);throw e})}
async function close(key){
 const p=R[key];if(!p)return;delete R[key];
 try{(await p).disconnect()}catch(e){}
 clear(key)}

const mic=()=>q=q.then(async()=>{const r=await open('class');await r.startAudio();await r.localParticipant.setMicrophoneEnabled(!!(talking||calling))}).catch(()=>{});

window.addEventListener('pointerdown',e=>{
 Object.values(R).forEach(p=>p.then(r=>r.startAudio()).catch(()=>{}));
 if(!e.target.closest('#ptt'))return;
 e.stopImmediatePropagation();e.preventDefault();
 if($('ptt').disabled||!clsTok)return;
 talking=1;$('ptt').classList.add('on');st('🎙 داری صحبت می‌کنی...');mic()},true);
['pointerup','pointercancel'].forEach(v=>window.addEventListener(v,()=>{
 if(!talking)return;talking=0;$('ptt').classList.remove('on');st('آماده');mic()},true));

async function setCall(on){
 calling=on?1:0;
 if(!on&&!R.class)return;
 try{const r=await open('class');await r.localParticipant.setCameraEnabled(!!on);await mic()}
 catch(e){calling=0;toast('دوربین باز نشد')}}

const stopBtn=document.createElement('button');
stopBtn.textContent='⏹ پایان پخش زنده';stopBtn.style.display='none';$('p2').prepend(stopBtn);
const say=on=>ch.send({type:'broadcast',event:'rtclive',payload:{on}});
async function startLive(){
 if(!boss())return;
 await setCall(false);
 try{const r=await open('live');await r.localParticipant.enableCameraAndMicrophone();
  living=1;stopBtn.style.display='';say(1);$('tabs').children[1].click()}
 catch(e){await close('live');toast('پخش زنده شروع نشد')}}
stopBtn.onclick=()=>{living=0;stopBtn.style.display='none';say(0);close('live')};

window.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='cam'){e.stopImmediatePropagation();if(!b.disabled&&clsTok&&!living)setCall(!calling)}
 else if(b.closest('#apop')&&b.textContent==='🔴 پخش زنده'){e.stopImmediatePropagation();$('apop').style.display='none';startLive()}},true);

async function onLive(p){
 if(living)return;
 if(!p.on){beat=0;return close('live')}
 beat=Date.now();
 if(!R.live){toast('🔴 معلم پخش زنده دارد',6000);$('tabs').children[1].click();open('live').catch(()=>{})}}
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o);c.on('broadcast',{event:'rtclive'},({payload})=>onLive(payload));return c};

setInterval(()=>{
 if(living)say(1);
 else if(R.live&&Date.now()-beat>20000)close('live')},5000);
setInterval(async()=>{
 if(busy||!inApp())return;busy=1;
 const r=await sb.rpc('class_get',{p_code:code(),p_name:me(),p_secret:localStorage.getItem('cactus_secret')});busy=0;
 if(r.error)return;
 const t=(r.data&&r.data.token)||'';
 if(t===clsTok)return;
 clsTok=t;talking=calling=0;await close('class');
 if(t)open('class').catch(()=>{clsTok=''})},4000);
})();
