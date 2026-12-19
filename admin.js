(()=>{
const adminId=()=>{const l=Object.values(ch.presenceState()).flat().sort((a,b)=>(a.t||1e15)-(b.t||1e15)||(a.id<b.id?-1:1));return l[0]?l[0].id:''};
const isAdm=()=>adminId()===id;
const S=(e,p)=>ch.send({type:'broadcast',event:e,payload:{from:id,...p}});
let mode='',lockedBy='',wbOn=false,noticed=0,hist=[],buf=[],last=null,col='#111',wid=.006,facing='user',got={},rid='';
document.head.insertAdjacentHTML('beforeend','<style>button:disabled{opacity:.4}#am{position:fixed;top:10px;left:10px;z-index:60;width:44px;height:44px;border-radius:50%;padding:0;margin:0;font-size:22px;display:none}#apop{position:fixed;top:60px;left:10px;z-index:60;display:none;background:var(--card);border-radius:14px;padding:8px;box-shadow:0 8px 30px #0005;min-width:230px}#apop button{display:block;margin:4px 0;max-width:none}</style>');
const am=document.createElement('button');am.id='am';am.textContent='⋮';
const ap=document.createElement('div');ap.id='apop';
document.body.append(am,ap);
function card(){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:120;background:#0008;display:flex;align-items:center;justify-content:center;padding:20px';const c=document.createElement('div');c.style.cssText='background:var(--card);color:var(--fg);border-radius:18px;padding:20px;max-width:340px;width:100%;text-align:center';d.appendChild(c);document.body.appendChild(d);return[d,c]}
function lock(on){['ptt','cam','ct','cs','cf'].forEach(i=>{$(i).disabled=on});if(on&&cam)$('cam').onclick()}
const wb=document.createElement('div');
wb.style.cssText='position:fixed;inset:0;z-index:100;background:var(--bg);display:none;flex-direction:column;align-items:center';
wb.innerHTML='<div id="wbt" style="display:flex;gap:6px;padding:8px;flex-wrap:wrap;justify-content:center"></div><canvas id="cv" width="800" height="1000" style="background:#fff;border-radius:10px;touch-action:none;max-width:100%;max-height:calc(100% - 70px);aspect-ratio:4/5"></canvas>';
document.body.appendChild(wb);
const cv=$('cv'),X=cv.getContext('2d'),tb=$('wbt'),tools=[];
const tbtn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='width:auto;margin:0;padding:8px 12px';b.onclick=f;tb.appendChild(b);return b};
const hideBoard=()=>{wb.style.display='none'};
tbtn('✖ بستن',hideBoard);
[['⚫','#111'],['🔴','#e03131'],['🔵','#1c7ed6'],['🟢','#2f9e44']].forEach(([t,c])=>tools.push(tbtn(t,()=>{col=c;wid=.006})));
tools.push(tbtn('🧽',()=>{col='#fff';wid=.035}));
tools.push(tbtn('🗑',()=>{hist=[];X.clearRect(0,0,cv.width,cv.height);S('wbclear',{})}));
function openBoard(a){wb.style.display='flex';tools.forEach(b=>{b.style.display=a?'':'none'});if(!a){S('wbreq',{});S('wbjoin',{})}}
function seg(s){X.strokeStyle=s[4];X.lineWidth=s[5]*cv.width;X.lineCap='round';X.beginPath();X.moveTo(s[0]*cv.width,s[1]*cv.height);X.lineTo(s[2]*cv.width,s[3]*cv.height);X.stroke()}
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
const mkseg=(a,b)=>[a[0],a[1],b[0],b[1]].map(v=>+v.toFixed(4)).concat([col,wid]);
cv.onpointerdown=e=>{if(!isAdm())return;last=pt(e);cv.setPointerCapture(e.pointerId);const s=mkseg(last,last);seg(s);hist.push(s);buf.push(s)};
cv.onpointermove=e=>{if(!last)return;const p=pt(e),s=mkseg(last,p);seg(s);hist.push(s);buf.push(s);last=p};
cv.onpointerup=cv.onpointercancel=()=>{last=null};
setInterval(()=>{if(buf.length&&typeof ch!=='undefined'&&ch){S('wb',{s:buf});buf=[]}},120);
function notice(){const d=document.createElement('div');d.className='m';const b=document.createElement('b');b.textContent='🎨 اعلان';d.appendChild(b);d.appendChild(document.createTextNode('مدیر تخته نقاشی را باز کرد'));const k=document.createElement('button');k.textContent='👁 پیوستن و نگاه کردن به تخته';k.onclick=()=>{wbOn?openBoard(false):alert('تخته بسته شده')};d.appendChild(k);$('msgs').appendChild(d);$('msgs').scrollTop=1e9}
async function startWb(){
 if(cam)$('cam').onclick();
 try{cam=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){alert('میکروفون اجازه نداد، تخته بدون صدا باز میشه')}
 mode='wb';hist=[];X.clearRect(0,0,cv.width,cv.height);S('mode',{m:'wb'});openBoard(true)}
async function startLive(){
 if(cam)$('cam').onclick();
 try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}},audio:true})}catch(e){alert('اجازه‌ی دوربین یا میکروفون داده نشد');return}
 mode='live';vid('me',cam,true);S('mode',{m:'live'});
 Object.values(ch.presenceState()).flat().forEach(p=>p.id!==id&&offer(p.id))}
async function flip(){
 const old=cam.getVideoTracks()[0];old.stop();facing=facing==='user'?'environment':'user';
 try{const nt=(await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}}})).getVideoTracks()[0];
  cam.removeTrack(old);cam.addTrack(nt);
  Object.keys(pcs).filter(k=>k[0]==='o').forEach(k=>pcs[k].getSenders().forEach(s=>{if(s.track&&s.track.kind==='video')s.replaceTrack(nt)}));
  $('vme').srcObject=cam}catch(e){alert('عوض کردن دوربین نشد، پخش رو ببند و دوباره باز کن')}}
function stopMode(){
 hideBoard();if(cam)$('cam').onclick();
 S('wbclose',{});S('mode',{m:''});mode=''}
function startRoll(){
 rid=Date.now()+'';got={[id]:name};S('roll',{r:rid});
 setTimeout(()=>{const l=Object.values(ch.presenceState()).flat(),ok=l.filter(p=>got[p.id]).map(p=>p.name),no=l.filter(p=>!got[p.id]).map(p=>p.name);S('rollres',{ok,no});showRes(ok,no)},10500)}
function showRoll(r){
 const[d,c]=card(),t=document.createElement('div'),b=document.createElement('button'),n=document.createElement('div');let s=10;
 t.style.fontSize='18px';t.textContent='🙋 حضورت رو اعلام کن';b.textContent='✋ حاضرم';n.textContent=s+' ثانیه';
 b.onclick=()=>{S('here',{r,n:name});b.disabled=true;b.textContent='ثبت شد ✓'};
 const iv=setInterval(()=>{s--;n.textContent=s+' ثانیه';if(s<=0){clearInterval(iv);d.remove()}},1000);
 c.append(t,b,n)}
function showRes(ok,no){
 const[d,c]=card(),h=document.createElement('div');h.style.fontSize='18px';h.textContent='📋 نتیجه‌ی اعلام حضور';c.appendChild(h);
 const list=(t,a)=>{const x=document.createElement('p');x.textContent=t+' ('+a.length+'): '+(a.join('، ')||'-');c.appendChild(x)};
 list('✅ حاضر',ok);list('❌ اعلام نکردند',no);
 const b=document.createElement('button');b.textContent='بستن';b.onclick=()=>d.remove();c.appendChild(b)}
am.onclick=()=>{
 ap.innerHTML='';ap.style.display=ap.style.display==='block'?'none':'block';
 const add=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{ap.style.display='none';f()};ap.appendChild(b)};
 add('🙋 اعلام حضور ناگهانی',startRoll);
 if(mode==='wb'){add('🖼 برگشت به تخته',()=>openBoard(true));add('⏹ بستن تخته نقاشی',stopMode)}
 else if(mode==='live'){add('🔄 عوض کردن دوربین جلو/عقب',flip);add('⏹ پایان پخش زنده',stopMode)}
 else{add('🎨 تخته نقاشی',startWb);add('🔴 پخش زنده',startLive)}};
const H={
 mode(p){if(p.from!==adminId()||isAdm())return;lock(!!p.m);lockedBy=p.m?p.from:'';wbOn=p.m==='wb';
  if(p.m==='wb'&&!noticed){noticed=1;notice()}
  if(!p.m){noticed=0;hideBoard()}
  if(p.m==='live'){hideBoard();$('tabs').children[1].click()}},
 wb(p){if(p.from===adminId()&&!isAdm())p.s.forEach(seg)},
 wbclear(p){if(p.from===adminId()&&!isAdm())X.clearRect(0,0,cv.width,cv.height)},
 wbclose(p){if(p.from===adminId()&&!isAdm()){X.clearRect(0,0,cv.width,cv.height);hideBoard()}},
 wbreq(){if(isAdm())for(let i=0,k=0;i<hist.length;i+=300,k++)setTimeout(()=>S('wb',{s:hist.slice(i,i+300)}),k*150)},
 wbjoin(p){if(isAdm()&&cam&&mode==='wb')offer(p.from)},
 roll(p){if(p.from!==adminId()||isAdm())return;showRoll(p.r)},
 here(p){if(isAdm()&&p.r===rid)got[p.from]=p.n},
 rollres(p){if(p.from===adminId()&&!isAdm())showRes(p.ok,p.no)}};
function sync(){
 am.style.display=isAdm()?'block':'none';
 if(lockedBy&&!Object.values(ch.presenceState()).flat().some(p=>p.id===lockedBy)){lock(false);lockedBy='';hideBoard();noticed=0;wbOn=false}}
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o);
 Object.keys(H).forEach(e=>c.on('broadcast',{event:e},({payload})=>H[e](payload)));
 c.on('presence',{event:'sync'},sync).on('presence',{event:'join'},()=>{if(mode&&isAdm())S('mode',{m:mode})});
 return c};
})();
