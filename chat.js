(()=>{
const T0=Date.now();let adm='',tr=0;
document.head.insertAdjacentHTML('beforeend','<style>#chat{max-width:420px;margin:16px auto;text-align:right}#msgs{height:260px;overflow:auto;background:var(--card);border-radius:10px;padding:8px;border:1px solid #8886}.m{margin:6px 0;padding:6px 10px;border-radius:10px;background:#8882;word-break:break-word}.m.me{background:#d9480f33}.m b{font-size:12px;display:block;opacity:.7}.m img{max-width:100%;border-radius:8px}.m a{color:inherit}#mem span{display:inline-block;margin:2px;padding:4px 8px;border-radius:12px;background:#8882;font-size:13px}#row{display:flex;gap:6px}#row input{margin:6px 0}#row button{width:auto}</style>');
$('app').insertAdjacentHTML('beforeend','<div id="chat"><h3>💬 گروه کانال</h3><div id="mem"></div><div id="msgs"></div><div id="row"><input id="ct" placeholder="پیام..." maxlength="1000"><button id="cs">➤</button><button id="cf">📎</button></div><input id="fi" type="file" hidden><div id="adm"></div></div>');
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o);
 c.on('broadcast',{event:'chat'},({payload})=>add(payload))
  .on('broadcast',{event:'file'},({payload})=>add(payload))
  .on('broadcast',{event:'kick'},({payload})=>{if(payload.to===id&&payload.from===adm){alert('مدیر تو رو از کانال بیرون کرد');location.reload()}})
  .on('broadcast',{event:'clear'},({payload})=>{if(payload.from===adm)$('msgs').innerHTML=''})
  .on('presence',{event:'sync'},members);
 return c};
function members(){
 const l=Object.values(ch.presenceState()).flat();
 if(!tr){tr=1;ch.track({id,name,t:T0})}
 l.sort((a,b)=>(a.t||1e15)-(b.t||1e15)||(a.id<b.id?-1:1));adm=l[0]?l[0].id:'';
 const m=$('mem');m.innerHTML='';
 l.forEach(p=>{const s=document.createElement('span');s.textContent=(p.id===adm?'👑 ':'')+p.name;
  if(id===adm&&p.id!==id){const k=document.createElement('a');k.textContent=' ✖';k.style.cursor='pointer';
   k.onclick=()=>ch.send({type:'broadcast',event:'kick',payload:{to:p.id,from:id}});s.appendChild(k)}
  m.appendChild(s)});
 const a=$('adm');a.innerHTML='';
 if(id===adm){const b=document.createElement('button');b.textContent='🧹 پاک کردن چت برای همه (مدیر)';
  b.onclick=()=>{ch.send({type:'broadcast',event:'clear',payload:{from:id}});$('msgs').innerHTML=''};a.appendChild(b)}}
function add(p,me){
 const d=document.createElement('div');d.className='m'+(me?' me':'');
 const b=document.createElement('b');b.textContent=p.name;d.appendChild(b);
 if(p.data){const bin=atob(p.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([u],{type:p.mime}));
  if(p.mime.startsWith('image/')){const i=document.createElement('img');i.src=url;d.appendChild(i)}
  const a=document.createElement('a');a.href=url;a.download=p.fname;a.textContent='📎 '+p.fname;a.style.display='block';d.appendChild(a)}
 else d.appendChild(document.createTextNode(p.text));
 const m=$('msgs');m.appendChild(d);m.scrollTop=m.scrollHeight}
function sendT(){const t=$('ct').value.trim();if(!t)return;
 const p={name,text:t,from:id};ch.send({type:'broadcast',event:'chat',payload:p});add(p,1);$('ct').value=''}
$('cs').onclick=sendT;$('ct').onkeydown=e=>{if(e.key==='Enter')sendT()};
$('cf').onclick=()=>$('fi').click();
function shrink(f){return new Promise(res=>{const i=new Image();i.onload=()=>{const s=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);c.toBlob(res,'image/jpeg',.6)};i.src=URL.createObjectURL(f)})}
$('fi').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 let blob=f,fname=f.name;
 if(f.type.startsWith('image/')){blob=await shrink(f);fname=fname.replace(/\.\w+$/,'')+'.jpg'}
 if(blob.size>150000){st('فایل بزرگه (حداکثر ۱۵۰ کیلوبایت)');return}
 const r=new FileReader();
 r.onload=()=>{const p={name,fname,mime:blob.type||'application/octet-stream',data:r.result.split(',')[1],from:id};ch.send({type:'broadcast',event:'file',payload:p});add(p,1)};
 r.readAsDataURL(blob)};
})();
