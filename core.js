(()=>{
const SK='cactus_secret';
let secret=localStorage.getItem(SK);
if(!secret){secret=crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36)+Math.random().toString(36).slice(2);localStorage.setItem(SK,secret)}
let CODE='',PERSIST=false,cancelNext=false;window.ADMIN='';
const tc=document.createElement('div');
tc.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:200;display:flex;flex-direction:column;gap:8px;width:min(92vw,360px)';
document.body.appendChild(tc);
window.toast=(t,ms=5000,btns=[])=>{
 const d=document.createElement('div');
 d.style.cssText='background:var(--card);color:var(--fg);padding:12px;border-radius:14px;box-shadow:0 6px 24px #0006;border:1px solid #8886;text-align:center';
 d.textContent=t;
 btns.forEach(b=>{const k=document.createElement('button');k.textContent=b.t;k.style.cssText='margin:6px 4px 0;width:auto;padding:8px 12px';k.onclick=()=>{b.f();d.remove()};d.appendChild(k)});
 tc.appendChild(d);setTimeout(()=>d.remove(),ms)};
window.onerror=(m,s,l)=>toast('خطا: '+m+' ('+String(s||'').split('/').pop()+':'+l+')',9000);
const mn=localStorage.getItem('myname');
if(mn){$('n').value=mn;$('n').readOnly=true}
$('n').insertAdjacentHTML('afterend','<div style="font-size:12px;opacity:.7;max-width:320px;margin:0 auto">'+(mn?'اسمت برای همیشه ثبت شده و قابل تغییر نیست':'⚠️ اسمت بعد از اولین ورود برای همیشه ثبت میشه و قابل تغییر نیست')+'</div>');
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o),os=c.send.bind(c);
 c.send=m=>{
  if(m.event==='audio'&&cancelNext){cancelNext=false;setTimeout(()=>st('لغو شد ✖'),0);return Promise.resolve('ok')}
  if(m.event==='chat'&&PERSIST)sb.rpc('post_msg',{p_code:CODE,p_name:name,p_secret:secret,p_text:m.payload.text});
  return os(m)};
 return c};
const og=$('go').onclick;
$('go').onclick=async()=>{
 const n=$('n').value.trim(),c=$('c').value.trim();
 if(!n||!c)return og();
 $('err').textContent='لحظه‌ای صبر کن...';
 const r1=await sb.rpc('claim_name',{p_name:n,p_secret:secret});
 if(r1.error){$('err').textContent='خطا در ارتباط: '+r1.error.message;return}
 if(!r1.data){$('err').textContent='این اسم قبلاً توسط شخص دیگری ثبت شده. اسم دیگری انتخاب کن';return}
 localStorage.setItem('myname',n);
 const r2=await sb.rpc('claim_channel',{p_code:c,p_name:n,p_secret:secret});
 if(r2.error||!r2.data){$('err').textContent='خطا در ورود به کانال';return}
 window.ADMIN=r2.data.toLowerCase();CODE=c.toLowerCase();PERSIST=/^([1-9]|10)$/.test(CODE);
 $('err').textContent='';
 await og();
 if(PERSIST)hist()};
function addH(m){
 const d=document.createElement('div');
 d.className='m'+(m.name.toLowerCase()===(localStorage.getItem('myname')||'').toLowerCase()?' me':'');
 const b=document.createElement('b');b.textContent=m.name;
 d.append(b,document.createTextNode(m.body));$('msgs').appendChild(d);$('msgs').scrollTop=1e9}
function hist(){let k=0;
 const iv=setInterval(async()=>{
  if(++k>40)return clearInterval(iv);
  if($('app').style.display!=='block')return;
  clearInterval(iv);
  const r=await sb.rpc('get_msgs',{p_code:CODE});
  (r.data||[]).forEach(addH);
  const d=document.querySelector('.dot');d&&d.remove()},300)}
const x=document.createElement('div');
x.textContent='✖';x.style.cssText='font-size:34px;position:fixed;left:50%;bottom:150px;margin-left:-20px;width:40px;text-align:center;pointer-events:none;z-index:150;color:#888;visibility:hidden;transition:transform .1s';
document.body.appendChild(x);
let y0=0,cancel=false;
ptt.addEventListener('pointerdown',e=>{y0=e.clientY;cancel=false;cancelNext=false;x.style.visibility='visible';x.style.color='#888';x.style.transform='scale(1)'});
ptt.addEventListener('pointermove',e=>{
 if(x.style.visibility!=='visible')return;
 const d=Math.max(0,e.clientY-y0),k=Math.min(1,d/90);cancel=d>=90;
 x.style.transform='scale('+(1+k*1.2)+')';
 x.style.color=cancel?'#e03131':'rgb('+Math.round(136+k*90)+','+Math.round(136-k*90)+','+Math.round(136-k*90)+')'});
['pointerup','pointercancel','pointerleave'].forEach(v=>ptt.addEventListener(v,()=>{
 if(x.style.visibility==='visible'){if(cancel)cancelNext=true;x.style.visibility='hidden'}}));
})();
(()=>{
document.head.insertAdjacentHTML('beforeend','<style>html,body{overscroll-behavior-y:none}body.hold{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>');
ptt.addEventListener('pointerdown',()=>document.body.classList.add('hold'));
['pointerup','pointercancel','pointerleave'].forEach(v=>ptt.addEventListener(v,()=>document.body.classList.remove('hold')));
ptt.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
})();
(()=>{const p=$('p1');if(p)p.prepend($('room'),$('peers'),$('st'))})();
(()=>{
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o),os=c.subscribe.bind(c);
 c.subscribe=cb=>os((s,e)=>{if(s!=='SUBSCRIBED')toast('اتصال بیسیم: '+s+(e&&e.message?' - '+e.message:''),9000);if(cb)cb(s,e)});
 return c};
const r0=sb.rpc.bind(sb);
sb.rpc=(n,a)=>r0(n,a).then(r=>{if(r&&r.error)toast('خطای پایگاه داده ('+n+'): '+r.error.message,9000);return r});
})();
(()=>{
const code=()=>$('c').value.trim().toLowerCase();
const mine=()=>localStorage.getItem('myname')||name;
const sec=()=>localStorage.getItem('cactus_secret');
const setRoom=t=>{const r=$('room');if(r)r.textContent=t?('گروه: '+t):('کانال: '+$('c').value.trim())};
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o);
 c.on('broadcast',{event:'title'},()=>{sb.rpc('get_title',{p_code:code()}).then(r=>r.data&&setRoom(r.data))})
  .on('broadcast',{event:'newadmin'},async()=>{
   const r=await sb.rpc('claim_channel',{p_code:code(),p_name:mine(),p_secret:sec()});
   if(r.data){window.ADMIN=r.data.toLowerCase();ch.track({id,name,t:Date.now()});toast('👑 مدیر جدید: '+r.data,6000)}});
 return c};
const og2=$('go').onclick;
$('go').onclick=async()=>{
 await og2();let k=0;
 const iv=setInterval(async()=>{
  if(++k>40)return clearInterval(iv);
  if($('app').style.display!=='block')return;
  clearInterval(iv);
  const r=await sb.rpc('get_title',{p_code:code()});if(r.data)setRoom(r.data)},300)};
async function rename(){
 const t=prompt('نام جدید گروه:');if(!t||!t.trim())return;
 const r=await sb.rpc('set_title',{p_code:code(),p_name:mine(),p_secret:sec(),p_title:t});
 if(r.data){setRoom(t.trim());ch.send({type:'broadcast',event:'title',payload:{}})}
 else toast('فقط مدیر می‌تونه نام گروه رو عوض کنه')}
function pickAdmin(){
 const l=Object.values(ch.presenceState()).flat().filter(p=>p.id!==id);
 if(!l.length)return toast('کسی دیگه‌ای آنلاین نیست');
 toast('مدیر جدید رو انتخاب کن',15000,l.map(p=>({t:p.name,f:async()=>{
  if(!confirm('مدیریت به '+p.name+' داده بشه؟'))return;
  const r=await sb.rpc('transfer_admin',{p_code:code(),p_name:mine(),p_secret:sec(),p_new:p.name});
  if(!r.data)return toast('انتقال انجام نشد');
  window.ADMIN=r.data.toLowerCase();
  ch.send({type:'broadcast',event:'newadmin',payload:{}});
  ch.track({id,name,t:Date.now()});toast('👑 مدیر جدید: '+r.data,6000)}})))}
function playVideo(){
 const i=document.createElement('input');i.type='file';i.accept='video/*';
 i.onchange=async()=>{
  const f=i.files[0];if(!f)return;
  if(cam)$('cam').onclick();
  const v=document.createElement('video');
  v.src=URL.createObjectURL(f);v.playsInline=true;v.style.display='none';document.body.appendChild(v);
  try{await v.play()}catch(e){return toast('پخش ویدیو شروع نشد')}
  if(!v.captureStream)return toast('مرورگرت از این قابلیت پشتیبانی نمی‌کنه');
  cam=v.captureStream();
  v.onended=()=>{ch.send({type:'broadcast',event:'mode',payload:{from:id,m:''}});$('cam').onclick();v.remove()};
  ch.send({type:'broadcast',event:'mode',payload:{from:id,m:'live'}});
  vid('me',cam,true);
  Object.values(ch.presenceState()).flat().forEach(p=>p.id!==id&&offer(p.id));
  toast('🎞 پخش ویدیو برای همه شروع شد')};
 i.click()}
const am=$('am');
if(am){const old=am.onclick;
 am.onclick=()=>{old();const ap=$('apop');if(ap.style.display!=='block')return;
  const add=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{ap.style.display='none';f()};ap.appendChild(b)};
  add('👑 تغییر مدیر',pickAdmin);add('✏️ تغییر نام گروه',rename);add('🎞 پخش ویدیو از گوشی',playVideo)}}
})();
