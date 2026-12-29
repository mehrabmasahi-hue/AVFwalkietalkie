(()=>{
const nonce=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
const boss=()=>!!window.ADMIN&&(localStorage.getItem('myname')||'').toLowerCase()===window.ADMIN;
let frame,stream,rec,holding=0,ready=0,job=0;
const btn=document.createElement('button');
btn.textContent='📝 متن بی‌سیم';
btn.style.cssText='display:none;position:fixed;top:8px;left:8px;z-index:60';
document.body.append(btn);
function load(){
 if(frame)return;
 frame=document.createElement('iframe');frame.src='stt/embed.html';
 frame.style.cssText='display:none;position:fixed;inset:52px 8px 8px;width:calc(100% - 16px);height:calc(100% - 60px);z-index:59;border:0;border-radius:16px;background:#fff';
 frame.onload=()=>{let n=0;const t=setInterval(()=>{
  if(ready||++n>20)return clearInterval(t);
  frame.contentWindow.postMessage({type:'jibi-voice:init',nonce,caps:{fileMaxDurationSec:120,fileMaxBytes:8e6}},location.origin)},500)};
 document.body.append(frame)}
btn.onclick=()=>{load();const h=frame.style.display==='none';frame.style.display=h?'block':'none';btn.textContent=h?'✖ بستن':'📝 متن بی‌سیم'};
setInterval(()=>{const on=boss()&&$('app').style.display==='block';btn.style.display=on?'block':'none';if(on)load()},2000);
addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
 const d=e.data||{};if(d.nonce!==nonce)return;
 if(d.type==='jibi-voice:ready')ready=1;
 if(d.type==='jibi-voice:error')toast('تبدیل به متن ناموفق: '+d.code,5000);
 if(d.type==='jibi-voice:result'&&d.text&&boss()){
  const i=$('ct'),old=i.value;
  i.value=('📻 بی‌سیم: '+d.text).slice(0,1000);$('cs').click();i.value=old}});
addEventListener('pointerdown',async e=>{
 if(!e.target.closest('#ptt')||!boss()||!ready||holding||$('ptt').disabled)return;
 holding=1;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!holding)return stream.getTracks().forEach(t=>t.stop());
  const chunks=[],s=stream,r=rec=new MediaRecorder(s);
  r.ondataavailable=x=>chunks.push(x.data);
  r.onstop=async()=>{
   s.getTracks().forEach(t=>t.stop());
   const bytes=await new Blob(chunks,{type:r.mimeType}).arrayBuffer();
   if(bytes.byteLength<2000)return;
   frame.contentWindow.postMessage({type:'jibi-voice:transcribe-bytes',nonce,jobId:'w'+(++job),title:'walkie',source:'voice',bytes,maxDurationSec:120},location.origin,[bytes])};
  r.start()
 }catch(x){holding=0;toast('میکروفون در دسترس نیست')}},true);
['pointerup','pointercancel'].forEach(v=>addEventListener(v,()=>{
 if(!holding)return;holding=0;if(rec&&rec.state==='recording')rec.stop()},true));
})();
