(()=>{
const nonce=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
const boss=()=>!!window.ADMIN&&(localStorage.getItem('myname')||'').toLowerCase()===window.ADMIN;
const KEY='stt_on';
let on=localStorage.getItem(KEY)==='1',frame,rec,ready=0,have=0,job=0,timer;
const small='width:auto!important;min-width:0!important;height:auto!important;margin:8px auto!important;padding:6px 14px!important;font-size:13px!important;border-radius:20px!important;';
const sw=document.createElement('button'),x=document.createElement('button');
x.textContent='✕ بستن';
x.style.cssText=small+'position:fixed;top:4px;left:8px;z-index:61;display:none';
document.body.append(x);
const label=()=>{sw.textContent=(on?'🟢':'⚪')+' متن صدا: '+(on?'روشن':'خاموش')};
sw.style.cssText=small+'display:block';label();
const panel=v=>{if(frame)frame.style.display=x.style.display=v?'block':'none'};
x.onclick=()=>panel(false);
const ask=()=>frame.contentWindow.postMessage({type:'jibi-voice:init',nonce,caps:{fileMaxDurationSec:120,fileMaxBytes:8e6}},location.origin);
function load(){
 if(frame)return;
 frame=document.createElement('iframe');frame.src='stt/embed.html';
 frame.style.cssText='display:none;position:fixed;top:52px;left:8px;width:calc(100% - 16px);height:calc(100% - 60px);z-index:60;border:0;border-radius:16px;background:#fff';
 frame.onload=()=>{clearInterval(timer);ask();timer=setInterval(()=>{if(have)return clearInterval(timer);ask()},2000)};
 document.body.append(frame)}
sw.onclick=()=>{on=!on;localStorage.setItem(KEY,on?'1':'0');label();
 if(!on)return panel(false);
 load();if(!have)panel(true)};
setInterval(()=>{
 const mine=boss()&&$('p1');
 if(!mine){sw.remove();return}
 if(!sw.isConnected)$('p1').append(sw);
 if(on)load()},2000);
addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
 const d=e.data||{};if(d.nonce!==nonce)return;
 if(d.type==='jibi-voice:ready'){
  const was=have;ready=1;have=d.modelState==='ready'?1:0;
  if(have&&!was)panel(false);else if(!have&&on&&d.modelState==='none')panel(true)}
 if(d.type==='jibi-voice:error')toast('تبدیل به متن ناموفق: '+d.code,5000);
 if(d.type==='jibi-voice:result'&&d.text&&boss()){
  const i=$('ct'),old=i.value;
  i.value=('📻 بی‌سیم: '+d.text).slice(0,1000);$('cs').click();i.value=old}});
addEventListener('pointerdown',e=>{
 if(!e.target.closest('#ptt')||!on||!boss()||!ready||$('ptt').disabled||rec||!mic)return;
 const chunks=[],r=new MediaRecorder(mic);rec=r;
 r.ondataavailable=v=>chunks.push(v.data);
 r.onstop=async()=>{
  const bytes=await new Blob(chunks,{type:r.mimeType}).arrayBuffer();
  if(bytes.byteLength<2000)return;
  frame.contentWindow.postMessage({type:'jibi-voice:transcribe-bytes',nonce,jobId:'w'+(++job),title:'walkie',source:'voice',bytes,maxDurationSec:120},location.origin,[bytes])};
 r.start()},true);
['pointerup','pointercancel'].forEach(v=>addEventListener(v,()=>{
 if(!rec)return;if(rec.state==='recording')rec.stop();rec=null},true));
})();
