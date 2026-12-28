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
(()=>{
const U='https://sndqtliabbjxjvpvmgob.supabase.co',K='sb_publishable_cdy57tPl9krLYw7GVstKTg_xa3UZmXm';
let S={},tok='';window.SUPER=0;
const CSS=`#apop{border-radius:18px!important;padding:8px!important;min-width:250px!important;border:1px solid #8883}#apop button{text-align:right;border:0!important;background:transparent!important;padding:12px 14px!important;border-radius:12px;margin:2px 0!important;font-size:15px}#apop button:active{background:#8882!important}#am{box-shadow:0 4px 14px #0003;background:var(--card)}
.sp{position:fixed;inset:0;z-index:150;background:var(--bg);color:var(--fg);overflow:auto;padding:0 14px 60px;text-align:right}.sp *{box-sizing:border-box}
.sp .top{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:12px 0;background:var(--bg)}.sp h2{margin:0;font-size:20px}
.sp .card{background:var(--card);border:1px solid #8883;border-radius:16px;padding:14px;margin:12px 0;box-shadow:0 2px 10px #0001}.sp .card h3{margin:0 0 8px;font-size:15px}
.sp .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sp .stat{background:var(--card);border:1px solid #8883;border-radius:14px;padding:12px 4px;text-align:center}
.sp .stat b{display:block;font-size:20px}.sp .stat span{font-size:12px;opacity:.7}
.sp .row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0}
.sp .sw{position:relative;width:50px;height:28px;border-radius:14px;background:#8885;border:0;padding:0;margin:0;flex:none;transition:.2s}
.sp .sw::after{content:"";position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:.2s}
.sp .sw.on{background:#2f9e44}.sp .sw.on::after{right:25px}
.sp .chip{display:inline-block;padding:3px 10px;border-radius:12px;background:#8882;font-size:12px;margin:2px}
.sp .bar{height:6px;border-radius:3px;background:#8883;overflow:hidden;margin:8px 0}.sp .bar i{display:block;height:100%;background:var(--ac)}
.sp .b{width:auto;max-width:none;margin:3px;padding:8px 12px;border-radius:10px;font-size:13px}.sp .red{background:#e03131;color:#fff;border-color:#e03131}
.sp textarea{width:100%;min-height:70px;border-radius:12px;border:1px solid #8886;padding:10px;background:var(--bg);color:var(--fg);font:inherit}`;
document.head.insertAdjacentHTML('beforeend','<style>'+CSS+'</style>');
async function rpc(n,a,show,ms){
 const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),ms||8000);
 try{const r=await fetch(U+'/rest/v1/rpc/'+n,{method:'POST',signal:ac.signal,headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify(a||{})});
  const t=await r.text();
  if(!r.ok){if(show)toast('خطا ('+n+'): '+t.slice(0,150),9000);return null}
  return t?JSON.parse(t):null}
 catch(e){if(show)toast('اتصال به سرور برقرار نشد ('+n+')',6000);return null}
 finally{clearTimeout(tm)}}
const pv={w:0,c:0,m:0};
const dis=(ids,k,off)=>{if(off){ids.forEach(i=>$(i).disabled=true);pv[k]=1}else if(pv[k]){ids.forEach(i=>$(i).disabled=false);pv[k]=0}};
function apply(){
 let ov=$('offov');
 if(S.server_on==='0'&&!window.SUPER){
  if(!ov){ov=document.createElement('div');ov.id='offov';
   ov.style.cssText='position:fixed;inset:0;z-index:300;background:var(--bg);color:var(--fg);display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;font-size:20px;line-height:2';
   ov.textContent='⛔ سرور خاموش است و ارائه خدمات ممکن نیست';document.body.appendChild(ov)}}
 else if(ov)ov.remove();
 const w=S.svc_walkie==='0',c=S.svc_camera==='0',m=S.svc_chat==='0';
 dis(['ptt'],'w',w);dis(['cam'],'c',c);dis(['ct','cs','cf'],'m',m);
 const tb=$('tabs');if(tb&&tb.children.length>2)[w,c,m].forEach((off,i)=>{tb.children[i].style.opacity=off?.4:1});
 if(S.notice&&S.notice_id!==localStorage.getItem('seen_notice')&&!window.SUPER){
  localStorage.setItem('seen_notice',S.notice_id);
  toast('📢 '+S.notice,15000,[{t:'🔄 به‌روزرسانی صفحه',f:()=>location.reload()}])}}
async function status(ms){const s=await rpc('get_status',{},0,ms);if(s){S=s;apply()}return !!s}
status();setInterval(status,20000);
const el=(t,x,css,fn)=>{const e=document.createElement(t);if(x)e.textContent=x;if(css)e.style.cssText=css;if(fn)e.onclick=fn;return e};
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
function openPanel(t){
 tok=t;window.SUPER=1;apply();$('login').style.display='none';
 const ov=el('div');ov.className='sp';document.body.appendChild(ov);
 const call=(n,a)=>rpc(n,{p_token:tok,...a},1);
 const card=(title)=>{const c=el('div');c.className='card';if(title)c.append(el('h3',title));ov.append(c);return c};
 const chip=x=>{const s=el('span',x);s.className='chip';s.dir='auto';return s};
 const btn=(x,f,cls)=>{const e=el('button',x,'',f);e.className='b '+(cls||'');return e};
 const sw=(label,on,f)=>{const r=el('div');r.className='row';const s=el('button');s.className='sw'+(on?' on':'');s.onclick=f;r.append(el('span',label),s);return r};
 const set=async(k,v)=>{await call('sup_set',{p_key:k,p_value:v});draw()};
 async function draw(){
  await status();
  const o=await call('sup_overview');ov.innerHTML='';
  if(!o){const c=card('⚠️ خطا');c.append(el('p','جلسه منقضی شده یا ارتباط با سرور برقرار نیست'),btn('بستن',()=>location.reload()));return}
  const top=el('div');top.className='top';top.append(el('h2','🛠 مدیریت کل'),btn('خروج',()=>location.reload()));ov.append(top);
  const st=el('div');st.className='stats';
  [['👥',o.users,'کاربر'],['💬',o.msgs,'پیام'],['💾',fmt(o.db),'پایگاه داده']].forEach(([i,v,l])=>{const d=el('div');d.className='stat';d.append(el('b',i+' '+v),el('span',l));st.append(d)});
  ov.append(st);
  const on=S.server_on!=='0',c1=card('🖥 سرور و خدمات');
  c1.append(sw('⏻ سرور: '+(on?'روشن':'خاموش'),on,()=>{if(confirm(on?'سرور برای همه خاموش بشه؟':'سرور روشن بشه؟'))set('server_on',on?'0':'1')}));
  [['svc_walkie','🎙 خدمات بیسیم'],['svc_camera','📹 خدمات دوربین'],['svc_chat','💬 خدمات پیام']].forEach(([k,l])=>{const s=S[k]!=='0';c1.append(sw(l,s,()=>set(k,s?'0':'1')))});
  if(!on)c1.append(el('p','کاربران پیام «سرور خاموش است و ارائه خدمات ممکن نیست» می‌بینند.','font-size:12px;opacity:.7'));
  const c2=card('📢 اطلاعیه برای همه (مثلاً به‌روزرسانی)'),ta=el('textarea');ta.placeholder='متن اطلاعیه...';
  if(S.notice)c2.append(chip('فعلی: '+S.notice));
  c2.append(ta,btn('ارسال برای همه',()=>{if(ta.value.trim())set('notice',ta.value.trim())}),btn('حذف اطلاعیه',()=>set('notice','')));
  const c3=card('📡 پورت‌ها ('+o.ports.length+')');
  if(!o.ports.length)c3.append(el('p','هنوز پورتی ساخته نشده'));
  const mx=Math.max(1,...o.ports.map(p=>p.msgs));
  o.ports.forEach(p=>{
   const d=el('div','','border-top:1px solid #8883;padding:10px 0');
   const h=el('div','','display:flex;justify-content:space-between;align-items:center');
   h.append(el('b','پورت '+p.code),chip(p.off?'⛔ غیرفعال':'🟢 فعال'));
   const bar=el('div');bar.className='bar';const i=el('i');i.style.width=Math.round(p.msgs/mx*100)+'%';bar.append(i);
   d.append(h,chip('👑 '+p.admin),chip('💬 '+p.msgs+' پیام'),chip('💾 '+fmt(p.bytes)));
   if(p.title)d.append(chip('✏️ '+p.title));
   d.append(bar,
    btn(p.off?'✅ فعال کردن':'⛔ غیرفعال کردن',async()=>{await call('sup_port',{p_code:p.code,p_off:!p.off});draw()}),
    btn('🧹 پاک کردن پیام‌ها',async()=>{if(confirm('پیام‌های پورت '+p.code+' پاک بشه؟')){await call('sup_wipe',{p_what:'port',p_code:p.code});draw()}}));
   c3.append(d)});
  const c4=card('⚠️ منطقه‌ی خطر');c4.style.borderColor='#e03131';
  c4.append(btn('🗑 پاک کردن همه‌ی پیام‌ها',async()=>{if(confirm('همه‌ی پیام‌ها پاک بشه؟')){await call('sup_wipe',{p_what:'messages',p_code:''});draw()}},'red'),
   btn('☠️ پاک کردن کل اطلاعات',async()=>{if(prompt('اسم‌ها، مدیرها و پیام‌ها همه پاک میشن. برای تأیید بنویس: DELETE')==='DELETE'){await call('sup_wipe',{p_what:'all',p_code:''});draw()}},'red'))}
 draw()}
const h2=document.querySelector('#login h2');let tp=0;
h2.addEventListener('click',()=>{if(++tp>=5){tp=0;const n=$('n');n.readOnly=false;n.removeAttribute('maxlength');n.value='';n.focus();toast('ورود مدیریت: ایمیل رو در کادر اسم و پورت مدیریت رو در کادر کانال بنویس',7000)}});
const og3=$('go').onclick;
$('go').onclick=async()=>{
 const n=$('n').value.trim(),c=$('c').value.trim();
 $('err').textContent='⏳ در حال بررسی...';
 if(n.includes('@')&&c){const t=await rpc('super_login',{p_name:n,p_port:c},0,6000);if(t)return openPanel(t)}
 await status(4000);
 if(S.server_on==='0'){$('err').textContent='⛔ سرور خاموش است و ارائه خدمات ممکن نیست';return}
 if(c&&await rpc('port_off',{p_code:c},0,4000)){$('err').textContent='⛔ این پورت موقتاً غیرفعال شده';return}
 $('err').textContent='';
 return og3()};
})();
(()=>{
const css=`html[data-theme=dark]{--bg:#141414;--fg:#eee;--card:#222}html[data-theme=light]{--bg:#f4f4f2;--fg:#1c1c1c;--card:#fff}
body{min-height:100vh;background-attachment:fixed;background-image:radial-gradient(900px 500px at 50% -10%,#ff8a5c26,transparent);transition:background .3s}
#login,#app{animation:fin .4s ease}@keyframes fin{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
#login{max-width:360px;margin:6vh auto 0;padding:24px 18px;background:var(--card);border:1px solid #8883;border-radius:26px;box-shadow:0 14px 44px #0002}
input{border-radius:14px!important;padding:14px!important}button{transition:transform .12s}button:active{transform:scale(.97)}
#go{background:var(--ac);color:#fff;border:0;font-weight:700;box-shadow:0 6px 18px #d9480f55}
#ptt{box-shadow:0 10px 30px #d9480f66}#ptt.on{animation:pu 1.1s infinite}@keyframes pu{0%{box-shadow:0 0 0 0 #2b8a3e77}100%{box-shadow:0 0 0 40px #2b8a3e00}}
#ptt.rx{background:#1c7ed6;animation:pr 1.1s infinite}@keyframes pr{0%{box-shadow:0 0 0 0 #1c7ed677}100%{box-shadow:0 0 0 40px #1c7ed600}}
#msgs{border-radius:20px;background:var(--card)}.m{width:fit-content;max-width:85%;border-radius:16px 16px 16px 4px!important}
.m.me{margin-right:auto;background:var(--ac)!important;color:#fff;border-radius:16px 16px 4px 16px!important}.m.me a{color:#fff}
.m .tm{display:block;font-size:10px;opacity:.55;text-align:left;margin-top:2px}
.rchip{padding:6px 12px;border-radius:14px;background:#8882;font-size:13px;cursor:pointer}
#thm{position:fixed;top:10px;right:10px;z-index:60;width:44px;height:44px;border-radius:50%;padding:0;margin:0;font-size:20px;background:var(--card);box-shadow:0 4px 14px #0003}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const root=document.documentElement,tb=document.createElement('button');tb.id='thm';
const ap=()=>{const t=localStorage.getItem('theme')||'auto';if(t==='auto')root.removeAttribute('data-theme');else root.dataset.theme=t;tb.textContent={auto:'🌗',light:'☀️',dark:'🌙'}[t]};
tb.onclick=()=>{const o=['auto','light','dark'],t=localStorage.getItem('theme')||'auto';localStorage.setItem('theme',o[(o.indexOf(t)+1)%3]);ap()};
document.body.appendChild(tb);ap();
const rp=()=>JSON.parse(localStorage.getItem('ports')||'[]');
const box=document.createElement('div');box.style.cssText='margin:4px 0;display:flex;gap:6px;flex-wrap:wrap;justify-content:center';
$('c').after(box);
const draw=()=>{box.innerHTML='';rp().forEach(p=>{const c=document.createElement('span');c.textContent='📡 '+p;c.className='rchip';c.onclick=()=>{$('c').value=p};box.appendChild(c)})};draw();
const msgs=$('msgs');
$('go').addEventListener('click',()=>{
 const v=$('c').value.trim();
 if(v&&!/@/.test($('n').value))localStorage.setItem('ports',JSON.stringify([v,...rp().filter(x=>x!==v)].slice(0,5)));
 msgs.dataset.ready='';setTimeout(()=>msgs.dataset.ready='1',4500)});
let ac;
const beep=(f,d)=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.08;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}};
ptt.addEventListener('pointerdown',()=>beep(880,.08));
ptt.addEventListener('pointerup',()=>beep(620,.1));
new MutationObserver(()=>{const rx=$('st').textContent.startsWith('🔊');if(rx&&!ptt.classList.contains('rx'))beep(740,.07);ptt.classList.toggle('rx',rx)}).observe($('st'),{childList:true,characterData:true,subtree:true});
new MutationObserver(r=>r.forEach(x=>x.addedNodes.forEach(n=>{
 if(msgs.dataset.ready==='1'&&n.classList&&n.classList.contains('m')&&!n.querySelector('.tm')){
  const t=document.createElement('span'),d=new Date();t.className='tm';
  t.textContent=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');n.appendChild(t)}}))).observe(msgs,{childList:true});
})();
/*cactus-zoom*/
(()=>{
document.head.insertAdjacentHTML('beforeend','<style>#vids video{cursor:pointer}#vids video.big{position:fixed;inset:0;width:100%;height:100%;max-width:none;z-index:120;border-radius:0;object-fit:contain;background:#000}</style>');
$('vids').addEventListener('click',e=>{
 const v=e.target.closest('video');if(!v)return;
 v.classList.toggle('big');
 if(v.classList.contains('big'))toast('برای کوچک کردن دوباره لمس کن',2500)});
})();
/*cactus-voice*/
(()=>{
ptt.removeEventListener('pointerdown',start);
['pointerup','pointercancel','pointerleave'].forEach(v=>ptt.removeEventListener(v,stop));
let active=0,cur=null,iv=0,guard=0;
const SEG=1500;
function mk(){
 const parts=[],r=new MediaRecorder(mic,{audioBitsPerSecond:16000});
 r.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
 r.onstop=()=>{
  const m=(r.mimeType||'audio/webm').split(';')[0],b=new Blob(parts,{type:m});
  if(b.size<800)return;
  const fr=new FileReader();
  fr.onload=()=>ch.send({type:'broadcast',event:'audio',payload:{name,mime:m,data:fr.result.split(',')[1]}});
  fr.readAsDataURL(b)};
 r.start();return r}
function roll(){if(!active)return;const old=cur;cur=mk();if(old&&old.state!=='inactive')old.stop()}
function begin(e){
 e.preventDefault();if(active||ptt.disabled)return;
 active=1;cur=mk();iv=setInterval(roll,SEG);guard=setTimeout(end,60000);
 ptt.classList.add('on');st('🎙 داری صحبت می‌کنی...')}
function end(){
 if(!active)return;active=0;clearInterval(iv);clearTimeout(guard);
 const r=cur;cur=null;if(r&&r.state!=='inactive')r.stop();
 ptt.classList.remove('on');st('آماده')}
ptt.addEventListener('pointerdown',begin);
['pointerup','pointercancel','pointerleave'].forEach(v=>ptt.addEventListener(v,end));
const q=[];let busy=0;
function nextClip(){
 if(busy||!q.length)return;busy=1;const p=q.shift();
 st('🔊 '+p.name+' صحبت می‌کنه');
 const a=new Audio('data:'+p.mime+';base64,'+p.data);
 const done=()=>{busy=0;if(!q.length)st('آماده');nextClip()};
 a.onended=done;a.onerror=done;a.play().catch(done)}
window.play=p=>{q.push(p);if(q.length>4)q.splice(0,q.length-2);nextClip()};
})();
/*cactus-video*/
(()=>{
const _g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
navigator.mediaDevices.getUserMedia=c=>{
 if(c&&c.video){const v=c.video===true?{}:c.video;c={...c,video:{...v,width:{ideal:320},height:{ideal:240},frameRate:{ideal:15,max:15}}}}
 return _g(c)};
const RPC=window.RTCPeerConnection;
if(RPC){
 const W=function(cfg){cfg={...(cfg||{})};
  cfg.iceServers=[...(cfg.iceServers||[]),{urls:['stun:stun.cloudflare.com:3478','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302']},...(window.CACTUS_TURN||[])];
  return new RPC(cfg)};
 W.prototype=RPC.prototype;window.RTCPeerConnection=W}
const _sig=window.sig,pend={};
window.sig=async function(m){
 if(m.to!==id&&m.to!=='all')return;
 if(m.k==='ice'){const key=(m.role==='o'?'i':'o')+m.from,pc=pcs[key];
  if(!pc||!pc.remoteDescription){(pend[key]=pend[key]||[]).push(m.c);return}}
 await _sig(m);
 if(m.k==='offer'||m.k==='answer'){
  const key=(m.k==='offer'?'i':'o')+m.from,pc=pcs[key];
  if(pc)(pend[key]||[]).splice(0).forEach(c=>pc.addIceCandidate(c).catch(()=>{}))}};
const _o=window.offer;
function shape(to){[1500,6000].forEach(ms=>setTimeout(()=>{
 const pc=pcs['o'+to];if(!pc)return;
 const n=Math.max(1,Object.keys(pcs).filter(k=>k[0]==='o').length);
 pc.getSenders().forEach(s=>{
  if(!s.track||s.track.kind!=='video')return;
  try{const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
   p.encodings[0].maxBitrate=Math.max(100000,Math.round(300000/n));
   p.encodings[0].maxFramerate=15;
   s.setParameters(p).catch(()=>{})}catch(e){}})},ms))}
window.offer=function(to){const r=_o.apply(this,arguments);shape(to);return r};
setInterval(()=>{
 if(typeof ch==='undefined'||!ch)return;
 Object.keys(pcs).forEach(k=>{
  const pc=pcs[k],s=pc.connectionState;
  if(s!=='failed'&&s!=='closed')return;
  try{pc.close()}catch(e){}delete pcs[k];
  const peer=k.slice(1);
  if(k[0]==='i')vid(peer,null);
  else if(cam&&cam.getVideoTracks().length&&Object.values(ch.presenceState()).flat().some(p=>p.id===peer))window.offer(peer)})},5000);
const _v=window.vid;
window.vid=function(k,s,mute){
 _v(k,s,mute);const v=$('v'+k);
 if(v&&s){const p=()=>{const r=v.play();if(r)r.catch(()=>toast('برای دیدن تصویر، یک بار صفحه رو لمس کن',4000))};v.onloadedmetadata=p;p()}};
})();
/*cactus-theme*/
(()=>{
const css=`
:root{--ac2:#2f9e44;--grad:linear-gradient(145deg,color-mix(in srgb,var(--ac) 80%,#fff),var(--ac) 55%,color-mix(in srgb,var(--ac) 76%,#000))}
html[data-pal=ocean]{--ac:#1c7ed6;--ac2:#15aabf}html[data-pal=sunset]{--ac:#d6336c;--ac2:#7048e8}
html[data-pal=forest]{--ac:#2f9e44;--ac2:#82c91e}html[data-pal=gold]{--ac:#f08c00;--ac2:#ae3ec9}
body,button,input,textarea{font-family:'Vazirmatn',system-ui,Tahoma,sans-serif}
body{background-image:none!important}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(620px 420px at 88% -6%,color-mix(in srgb,var(--ac) 30%,transparent),transparent),radial-gradient(520px 420px at -4% 104%,color-mix(in srgb,var(--ac2) 26%,transparent),transparent)}
#login{background:color-mix(in srgb,var(--card) 78%,transparent);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid #fff3}
#go,#cs{background:var(--grad)!important;color:#fff;border:0;box-shadow:0 8px 22px color-mix(in srgb,var(--ac) 40%,transparent)}
#ptt:not(.on):not(.rx){background:var(--grad);box-shadow:0 12px 34px color-mix(in srgb,var(--ac) 45%,transparent),inset 0 2px 0 #fff4;outline:8px solid color-mix(in srgb,var(--ac) 16%,transparent)}
#ptt{font-weight:700;letter-spacing:.3px}
#tabs button.on{background:var(--grad)!important;box-shadow:0 4px 14px color-mix(in srgb,var(--ac) 50%,transparent)!important}
#app>div:first-child{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 14px;margin-bottom:12px;border-radius:22px;background:color-mix(in srgb,var(--card) 70%,transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid #8832;box-shadow:0 6px 22px #0001}
#room{display:inline-block;margin:6px 0;padding:6px 18px;border-radius:20px;font-size:15px;background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac)}
#peers{font-size:13px;opacity:.75}
#app[style*="block"]~#thm{display:none}#am{top:auto!important;bottom:calc(98px + env(safe-area-inset-bottom))!important;left:12px!important}#apop{top:auto!important;bottom:calc(150px + env(safe-area-inset-bottom))!important;left:10px!important}#chat h3{display:none}#mem span{background:color-mix(in srgb,var(--ac) 12%,transparent)!important;border-radius:14px}
#row input{border-radius:24px!important}#cs,#cf{border-radius:50%!important;width:46px;min-width:46px;height:46px;padding:0;flex:none}#row{align-items:center}#cf{background:var(--card)}
.m{display:flex!important;gap:8px;align-items:flex-start;box-shadow:0 2px 8px #0001}.m.me{flex-direction:row-reverse}.m .mb{min-width:0}
.av{border-radius:50%;background-size:cover;background-position:center;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;flex:none;box-shadow:0 2px 8px #0003}
.ovl{position:fixed;inset:0;z-index:250;background:#0007;display:flex;align-items:flex-end;justify-content:center}
.sheet{width:100%;max-width:420px;background:var(--card);color:var(--fg);border-radius:26px 26px 0 0;padding:18px 18px calc(24px + env(safe-area-inset-bottom));animation:up .25s ease;max-height:85vh;overflow:auto;text-align:right}
@keyframes up{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.sheet h3{margin:0 0 6px}.sheet h4{margin:14px 0 4px;font-size:13px;opacity:.7}.prow{display:flex;align-items:center;gap:14px;margin:10px 0 6px}
.sb{width:auto;max-width:none;margin:4px 0 0 6px;padding:8px 12px;border-radius:12px;font-size:13px}
.sw2{display:flex;gap:10px;flex-wrap:wrap}.pal{width:46px;height:46px;border-radius:50%;padding:0;margin:0;border:3px solid transparent}.pal.on{border-color:var(--fg)}
.seg{display:flex;gap:6px}.seg .sb{flex:1;margin:0}.seg .sb.on{background:var(--ac);color:#fff;border-color:var(--ac)}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const lk=document.createElement('link');lk.rel='stylesheet';lk.href='https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700&display=swap';document.head.appendChild(lk);
const root=document.documentElement,LS=localStorage;
const mode=()=>{const t=LS.getItem('theme')||'auto';if(t==='auto')root.removeAttribute('data-theme');else root.dataset.theme=t};
const pal=()=>{root.dataset.pal=LS.getItem('pal')||'cactus'};
mode();pal();
const my=()=>LS.getItem('myname')||'';
const cache={};
function avEl(n,src,sz){
 const d=document.createElement('div');d.className='av';
 d.style.cssText='width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz*.45)+'px';
 if(src)d.style.backgroundImage='url("'+src+'")';
 else{d.textContent=[...(n||'?')][0];d.style.background='hsl('+([...(n||'?')].reduce((a,c)=>a+c.charCodeAt(0),0)*47%360)+',55%,48%)'}
 return d}
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o),os=c.send.bind(c);
 c.send=(m,...r)=>{
  if(m&&m.type==='broadcast'&&(m.event==='chat'||m.event==='file')&&m.payload){const a=LS.getItem('avatar_s');if(a)m.payload.av=a}
  return os(m,...r)};
 ['chat','file'].forEach(e=>c.on('broadcast',{event:e},({payload})=>{if(payload&&payload.av)cache[payload.name]=payload.av}));
 return c};
new MutationObserver(r=>r.forEach(x=>x.addedNodes.forEach(n=>{
 if(!n.classList||!n.classList.contains('m')||n.dataset.av)return;n.dataset.av=1;
 const b=n.querySelector('b'),nm=b?b.textContent:'',mine=n.classList.contains('me');
 const body=document.createElement('div');body.className='mb';
 while(n.firstChild)body.appendChild(n.firstChild);
 n.append(avEl(nm,mine?LS.getItem('avatar_s'):cache[nm],32),body)}))).observe($('msgs'),{childList:true});
function refreshMy(){
 const bb=$('app').firstElementChild;if(!bb)return;
 const o=bb.querySelector('.myav');if(o)o.remove();
 const a=avEl(my()||'؟',LS.getItem('avatar'),38);a.classList.add('myav');a.style.cursor='pointer';a.onclick=sheet;bb.prepend(a)}
refreshMy();
new MutationObserver(()=>{if($('app').style.display==='block')refreshMy()}).observe($('app'),{attributes:true,attributeFilter:['style']});
const pic=f=>new Promise(res=>{const im=new Image();im.onload=()=>{
 const mk=s=>{const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d'),m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,s,s);return c.toDataURL('image/jpeg',s>60?.75:.55)};
 res([mk(128),mk(44)])};im.src=URL.createObjectURL(f)});
const P=[['cactus','🌵 کاکتوس','#d9480f','#2f9e44'],['ocean','🌊 اقیانوس','#1c7ed6','#15aabf'],['sunset','🌇 غروب','#d6336c','#7048e8'],['forest','🌲 جنگل','#2f9e44','#82c91e'],['gold','✨ طلایی','#f08c00','#ae3ec9']];
function sheet(){
 const ov=document.createElement('div');ov.className='ovl';ov.onclick=e=>{if(e.target===ov)ov.remove()};
 const s=document.createElement('div');s.className='sheet';ov.append(s);document.body.appendChild(ov);
 const btn=(t,f,on)=>{const b=document.createElement('button');b.textContent=t;b.className='sb'+(on?' on':'');b.onclick=f;return b};
 const h=(t,tag)=>{const e=document.createElement(tag||'h4');e.textContent=t;return e};
 const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.style.display='none';
 fi.onchange=async()=>{const f=fi.files[0];if(!f)return;const[a,b]=await pic(f);LS.setItem('avatar',a);LS.setItem('avatar_s',b);refreshMy();draw()};
 function draw(){
  s.innerHTML='';s.append(h('🎨 ظاهر و پروفایل','h3'));
  const pr=document.createElement('div');pr.className='prow';
  const col=document.createElement('div');const nm=document.createElement('b');nm.textContent=my()||'مهمان';col.append(nm,document.createElement('br'),
   btn('📷 تغییر عکس',()=>fi.click()),btn('حذف',()=>{LS.removeItem('avatar');LS.removeItem('avatar_s');refreshMy();draw()}));
  pr.append(avEl(my()||'؟',LS.getItem('avatar'),64),col);s.append(pr,fi);
  s.append(h('رنگ‌بندی'));
  const sw=document.createElement('div');sw.className='sw2';
  P.forEach(([k,l,a,b])=>{const e=document.createElement('button');e.className='pal'+((LS.getItem('pal')||'cactus')===k?' on':'');e.title=l;
   e.style.background='linear-gradient(135deg,'+a+','+b+')';e.onclick=()=>{LS.setItem('pal',k);pal();draw()};sw.append(e)});
  s.append(sw,h('حالت'));
  const sg=document.createElement('div');sg.className='seg';
  [['auto','🌗 خودکار'],['light','☀️ روشن'],['dark','🌙 تیره']].forEach(([k,l])=>sg.append(btn(l,()=>{LS.setItem('theme',k);mode();draw()},(LS.getItem('theme')||'auto')===k)));
  s.append(sg,btn('بستن',()=>ov.remove()))}
 draw()}
let t=$('thm');
if(!t){t=document.createElement('button');t.id='thm';document.body.appendChild(t)}
t.textContent='🎨';t.onclick=sheet;
})();
/*cactus-beauty*/
(()=>{
const css=`
body::before{animation:drift 18s ease-in-out infinite alternate;will-change:transform}
@keyframes drift{from{transform:translate3d(0,0,0) scale(1)}to{transform:translate3d(-3%,2%,0) scale(1.1)}}
body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(circle 150px at 18% 28%,color-mix(in srgb,var(--ac) 16%,transparent),transparent),radial-gradient(circle 220px at 84% 72%,color-mix(in srgb,var(--ac2) 16%,transparent),transparent),radial-gradient(circle 100px at 70% 16%,color-mix(in srgb,var(--ac) 12%,transparent),transparent);animation:flt 14s ease-in-out infinite alternate}
@keyframes flt{from{transform:translateY(0)}to{transform:translateY(-26px)}}
#login h2 span,#app>div:first-child b{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800}
#login h2 img{animation:flo 3.2s ease-in-out infinite;filter:drop-shadow(0 10px 16px color-mix(in srgb,var(--ac) 45%,transparent))}
@keyframes flo{50%{transform:translateY(-7px)}}
#login{box-shadow:0 20px 60px #0003,inset 0 1px 0 #fff6}
input{background:color-mix(in srgb,var(--card) 85%,transparent)!important;border:1px solid #8833!important;transition:box-shadow .2s,border-color .2s}
input:focus{outline:0;border-color:var(--ac)!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--ac) 22%,transparent)}
#go{position:relative;overflow:hidden;font-size:17px;padding:15px}
#go::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,#fff5 50%,transparent 70%);transform:translateX(-120%);animation:shine 3.5s infinite}
@keyframes shine{to{transform:translateX(120%)}}
#ptt{position:relative;width:216px;height:216px;font-size:21px}
#ptt::before{content:"";position:absolute;inset:7% 15% 52% 15%;border-radius:50%;background:linear-gradient(#fff7,transparent);pointer-events:none}
#ptt:not(.on):not(.rx){animation:breathe 3.2s ease-in-out infinite}
@keyframes breathe{50%{transform:scale(1.03);outline-width:14px}}
#tabs{background:color-mix(in srgb,var(--card) 60%,transparent);box-shadow:0 16px 44px #0003,inset 0 1px 0 #fff7;border-color:#fff4}
#tabs button .ic{display:block;transition:transform .25s}#tabs button.on .ic{transform:translateY(-2px) scale(1.2)}
.m{border:1px solid #8822}.m.me{background:var(--grad)!important;border-color:transparent}
#msgs{scroll-behavior:smooth;box-shadow:0 12px 34px #0001}
#row{background:color-mix(in srgb,var(--card) 72%,transparent);padding:6px;border-radius:30px;border:1px solid #8822;margin-top:12px;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
#row input{border:0!important;background:transparent!important;box-shadow:none!important}
#vids video{border-radius:22px;object-fit:cover;background:#111;border:2px solid color-mix(in srgb,var(--ac) 45%,transparent);box-shadow:0 10px 28px #0004}
div[style*="z-index:200"]>div{animation:tin .3s ease;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-radius:18px!important;box-shadow:0 12px 34px #0004!important}
@keyframes tin{from{opacity:0;transform:translateY(-14px) scale(.95)}}
@keyframes pop{from{transform:scale(.4) rotate(-8deg);opacity:0}60%{transform:scale(1.1)}to{transform:none;opacity:1}}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const sp=document.createElement('div');
sp.style.cssText='position:fixed;inset:0;z-index:500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:var(--bg);transition:opacity .5s';
sp.innerHTML='<img src="splash.gif" alt="" style="width:min(70vw,280px);height:auto;border-radius:30px;animation:pop .8s ease both;box-shadow:0 22px 54px color-mix(in srgb,var(--ac) 45%,transparent)"><b style="font-size:18px;opacity:.85">سامانه یکپارچه ارتباطات کاکتوس</b>';
document.body.appendChild(sp);
setTimeout(()=>{sp.style.opacity=0;setTimeout(()=>sp.remove(),500)},5500);
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
ptt.addEventListener('pointerdown',()=>vib(25));
const tb=$('tabs');if(tb)tb.addEventListener('click',()=>vib(10));
})();
/*cactus-rules*/
(()=>{
const U='https://sndqtliabbjxjvpvmgob.supabase.co',K='sb_publishable_cdy57tPl9krLYw7GVstKTg_xa3UZmXm',VER='1';
async function rpc(n,a,ms){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),ms||6000);
 try{const r=await fetch(U+'/rest/v1/rpc/'+n,{method:'POST',signal:ac.signal,headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify(a||{})});
  const t=await r.text();return r.ok&&t?JSON.parse(t):null}catch(e){return null}finally{clearTimeout(tm)}}
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const css=`.tcrow{display:flex;align-items:center;gap:8px;margin:12px auto;max-width:320px;font-size:13px;text-align:right}
.tcrow input{width:22px!important;height:22px;min-width:22px;padding:0!important;margin:0!important;accent-color:var(--ac)}.tcrow a{color:var(--ac);text-decoration:underline;cursor:pointer;white-space:nowrap}
@keyframes shk{20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
.rl-ov{position:fixed;inset:0;z-index:400;background:#0009;display:flex;align-items:center;justify-content:center;padding:14px;animation:pf .25s ease}
.rl-box{width:100%;max-width:440px;max-height:88vh;overflow:auto;background:var(--card);color:var(--fg);border-radius:24px;padding:20px;text-align:right;line-height:1.9;box-shadow:0 24px 70px #0006}
.rl-box h3{margin:0 0 10px;font-size:17px}.rl-box h4{margin:12px 0 2px;color:var(--ac);font-size:14px}.rl-box p{margin:0;font-size:13px;opacity:.9}.rl-box button{margin-top:16px;max-width:none}
@keyframes pf{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes mi{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
#p1,#p2,#p3,.sp .card{animation:pf .35s ease both}.m{animation:mi .3s ease both}
#tabs button{transition:background .25s,transform .2s}#ptt{transition:transform .15s,box-shadow .25s}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const RULES=[
['۱. ماهیت و هدف','سامانه یکپارچه ارتباطات کاکتوس فقط برای ارتباط معلم با دانش‌آموزان و ارتباط معلمان با یکدیگر ساخته شده است. هر استفاده‌ی دیگر خارج از این هدف مجاز نیست.'],
['۲. اختیاری بودن','استفاده از این سامانه کاملاً اختیاری است و هیچ الزامی برای استفاده از آن وجود ندارد. هر زمان که بخواهید می‌توانید از آن خارج شوید.'],
['۳. رایگان بودن','این سامانه کاملاً رایگان است. هیچ مبلغی دریافت نمی‌شود. اگر کسی به نام این سامانه از شما پول یا هر چیز دیگری خواست، نپردازید و موضوع را به مدیر گزارش دهید.'],
['۴. نبود مجوز رسمی','این سامانه به‌صورت داوطلبانه و برای افراد مشخص فعالیت می‌کند و تحت نظارت یا تأیید هیچ سازمان، نهاد یا مرجع رسمی نیست و گواهینامه‌ی رسمی ندارد.'],
['۵. نگهداری اطلاعات','سامانه هیچ تعهدی برای نگهداری فایل‌ها، پیام‌ها و اطلاعات شما ندارد و ممکن است هر زمان بدون اطلاع قبلی حذف شوند. پیام‌های پورت‌های ۱ تا ۱۰ حداکثر حدود دو هفته نگهداری و سپس به‌طور خودکار پاک می‌شوند. اطلاعات مهم را جای دیگری نگه دارید.'],
['۶. جایگزین فضای ابری نیست','نگهداری فایل‌ها در سامانه یا استفاده از آن به‌جای فضای ابری ممنوع است و این‌گونه محتوا بدون اخطار حذف می‌شود.'],
['۷. محتوای ممنوع','ارسال محتوای غیرقانونی، توهین، تهدید، آزار، تبلیغات، یا محتوایی که حقوق دیگران را نقض کند ممنوع است. استفاده از پورت‌هایی که مدیر سامانه آن‌ها را تأیید یا فعال نکرده نیز مجاز نیست.'],
['۸. مسئولیت کاربر','هر کاربر مسئول تمام محتوایی است که ارسال می‌کند. در صورت ایجاد زیان برای دیگران یا سامانه، مسئولیت آن با خود کاربر است و مالک سامانه حق پیگیری قانونی را مطابق قوانین جاری کشور برای خود محفوظ می‌دارد.'],
['۹. مدیریت پورت‌ها','مدیر هر پورت و مالک سامانه می‌توانند محتوا را بررسی و حذف کنند، کاربر را از پورت خارج یا مسدود کنند، و پورت یا کل سامانه را موقتاً یا دائماً غیرفعال کنند.'],
['۱۰. حریم خصوصی','اسم شما برای همیشه ثبت می‌شود. متن پیام‌ها فقط در پورت‌های ۱ تا ۱۰ ذخیره می‌شوند. عکس پروفایل کوچک شما همراه پیام‌هایتان برای اعضای همان پورت ارسال می‌شود. صدا و تصویر زنده ذخیره نمی‌شوند.'],
['۱۱. بدون ضمانت','سامانه بدون هیچ ضمانتی ارائه می‌شود. قطعی، خطا یا از دست رفتن پیام ممکن است رخ دهد و مالک سامانه مسئول خسارت‌های ناشی از آن نیست.'],
['۱۲. دانش‌آموزان زیر ۱۸ سال','استفاده‌ی دانش‌آموزان زیر ۱۸ سال باید با اطلاع ولی یا معلم آن‌ها باشد.'],
['۱۳. تغییر قوانین','این قوانین ممکن است در هر زمان تغییر کند و ادامه‌ی استفاده از سامانه به معنای پذیرش نسخه‌ی جدید است.'],
['۱۴. نحوه‌ی پذیرش','زدن تیک «قوانین را می‌پذیرم» و سپس دکمه‌ی ورود به پورت، به معنای پذیرش کامل تمام قوانین بالا (و قوانینی است که ممکن است بعداً اضافه شود) است.']];
function showRules(){
 const ov=document.createElement('div');ov.className='rl-ov';ov.onclick=e=>{if(e.target===ov)ov.remove()};
 const b=document.createElement('div');b.className='rl-box';ov.append(b);
 const add=(t,x,c)=>{const e=document.createElement(t);e.textContent=x;if(c)e.className=c;b.append(e);return e};
 add('h3','📜 قوانین و مقررات سامانه یکپارچه ارتباطات کاکتوس');
 RULES.forEach(([h,p])=>{add('h4',h);add('p',p)});
 const ok=add('button','✅ خواندم و می‌پذیرم');ok.onclick=()=>{$('tc').checked=true;ov.remove()};
 document.body.appendChild(ov)}
const row=document.createElement('label');row.className='tcrow';
row.innerHTML='<input type="checkbox" id="tc"><span>قوانین و مقررات را خوانده‌ام و می‌پذیرم</span>';
const lk=document.createElement('a');lk.textContent='مشاهده‌ی قوانین';lk.onclick=e=>{e.preventDefault();showRules()};row.append(lk);
$('go').before(row);
if(localStorage.getItem('terms_ok')===VER)$('tc').checked=true;
function askPw(msg){
 let p=$('pw');
 if(!p){p=document.createElement('input');p.id='pw';p.type='password';p.placeholder='🔒 رمز پورت';p.maxLength=40;row.before(p)}
 $('err').textContent=msg;p.focus()}
const og=$('go').onclick;
$('go').onclick=async()=>{
 const n=$('n').value.trim(),c=$('c').value.trim();
 if(n.includes('@'))return og();
 if(!$('tc').checked){
  $('err').textContent='برای ورود باید قوانین را بخوانی و تیک پذیرش را بزنی';
  const l=$('login');l.style.animation='none';void l.offsetWidth;l.style.animation='shk .4s';return}
 localStorage.setItem('terms_ok',VER);
 window.PORT_SUFFIX='';
 if(c){
  const pw=($('pw')&&$('pw').value)||'';
  const r=await rpc('port_check',{p_code:c,p_pw:pw},5000);
  if(r==='need'||r==='bad'){askPw(r==='bad'?'رمز اشتباه است':'این پورت رمز دارد، رمز را بنویس');return}
  if(r==='ok'&&pw)window.PORT_SUFFIX=(await sha('topic|'+c.toLowerCase()+'|'+pw)).slice(0,12)}
 return og()};
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{
 o=o||{};o.config=o.config||{};o.config.broadcast={...(o.config.broadcast||{}),ack:true};
 if(window.PORT_SUFFIX)n=n+'-'+window.PORT_SUFFIX;
 const c=_c(n,o),os=c.send.bind(c),raw=Object.getPrototypeOf(c).send.bind(c);
 c.send=async(m,...r)=>{
  let res=await os(m,...r);
  if(m&&m.type==='broadcast'&&(m.event==='chat'||m.event==='file')){
   for(let i=0;i<3&&res!=='ok';i++){await new Promise(z=>setTimeout(z,700*(i+1)));res=await raw(m,...r)}
   if(res!=='ok')toast('⚠️ پیام ارسال نشد، اتصال اینترنت را بررسی کن',5000)}
  return res};
 c.on('broadcast',{event:'repw'},()=>{toast('🔒 مدیر رمز پورت را تغییر داد. دوباره وارد شو',3000);setTimeout(()=>location.reload(),3000)});
 return c};
const am=$('am');
if(am){const old=am.onclick;
 am.onclick=()=>{old();const ap=$('apop');if(ap.style.display!=='block')return;
  const b=document.createElement('button');b.textContent='🔒 رمز پورت';
  b.onclick=async()=>{
   ap.style.display='none';
   const pw=prompt('رمز جدید پورت را بنویس (خالی بگذار تا رمز حذف شود):');if(pw===null)return;
   const ok=await rpc('set_pw',{p_code:$('c').value.trim().toLowerCase(),p_name:localStorage.getItem('myname'),p_secret:localStorage.getItem('cactus_secret'),p_pw:pw});
   if(ok){ch.send({type:'broadcast',event:'repw',payload:{}});toast(pw?'🔒 رمز تنظیم شد':'🔓 رمز حذف شد',3500);setTimeout(()=>location.reload(),2500)}
   else toast('فقط مدیر پورت می‌تواند رمز بگذارد (یا کد SQL اجرا نشده است)',6000)};
  ap.appendChild(b)}}
const _o=window.offer;
function prio(to){[1800,6500].forEach(ms=>setTimeout(()=>{
 const pc=pcs['o'+to];if(!pc)return;
 pc.getSenders().forEach(s=>{if(!s.track)return;
  try{const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
   if(s.track.kind==='audio'){p.encodings[0].priority='high';p.encodings[0].networkPriority='high'}
   else{p.encodings[0].priority='low';p.encodings[0].networkPriority='low';p.degradationPreference='maintain-framerate'}
   s.setParameters(p).catch(()=>{})}catch(e){}})},ms))}
if(_o)window.offer=function(to){const r=_o.apply(this,arguments);prio(to);return r};
setInterval(()=>{Object.keys(pcs).filter(k=>k[0]==='i').forEach(k=>{try{pcs[k].getReceivers().forEach(r=>{r.jitterBufferTarget=250})}catch(e){}})},3000);
})();
