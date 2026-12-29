(()=>{
const raw=supabase.createClient('https://sndqtliabbjxjvpvmgob.supabase.co','sb_publishable_cdy57tPl9krLYw7GVstKTg_xa3UZmXm');
const code=()=>$('c').value.trim(),me=()=>localStorage.getItem('myname')||'';
const boss=()=>!!window.ADMIN&&me().toLowerCase()===window.ADMIN;
const args=()=>({p_code:code(),p_name:me(),p_secret:localStorage.getItem('cactus_secret')});
let priv=null,tok='',members=[],busy=0,first=1;
const asked=new Set();
const play0=window.play,sig0=window.sig;
let live=0;const setLive=m=>{live=m==='live';document.body.classList.toggle('live',live)};window.play=()=>{};window.sig=d=>{if(live)sig0(d)};
document.head.insertAdjacentHTML('beforeend','<style>body.noclass #p1,body.noclass #p2{opacity:.3;pointer-events:none}body.noclass.live #p2{opacity:1;pointer-events:auto}body.noclass #cam{pointer-events:none}#clsbar{margin:8px auto;max-width:420px;font-size:13px}#clsbar button{margin:4px 0}</style>');
document.body.classList.add('noclass');
const bar=document.createElement('div');bar.id='clsbar';
const info=document.createElement('div'),btn=document.createElement('button');
bar.append(info,btn);$('p1').parentNode.before(bar);
function leave(){
 if(cam)$('cam').onclick();
 Object.keys(pcs).forEach(k=>{pcs[k].close();delete pcs[k]});
 $('vids').innerHTML='';
 if(priv){raw.removeChannel(priv);priv=null}
 tok=''}
function join(t){
 leave();tok=t;
 priv=raw.channel('cls-'+t,{config:{broadcast:{self:false}}});
 priv.on('broadcast',{event:'audio'},({payload})=>play0(payload))
  .on('broadcast',{event:'sig'},({payload})=>sig0(payload)).subscribe()}
function draw(){
 document.body.classList.toggle('noclass',!tok);
 info.textContent=tok?'🟢 کلاس خصوصی: '+(members.join('، ')||'هنوز دانش‌آموزی انتخاب نشده'):'⏳ بیسیم و دوربین بعد از تأیید معلم باز می‌شود';
 btn.textContent=boss()?'👥 انتخاب دانش‌آموز'+(asked.size?' ('+asked.size+' درخواست)':''):'✋ درخواست ورود به کلاس';
 btn.style.display=!boss()&&tok?'none':''}
async function sync(){
 if(busy||$('app').style.display!=='block')return;busy=1;
 const r=await sb.rpc('class_get',args());busy=0;
 if(r.error)return;
 const d=r.data||{};members=d.members||[];
 if(!d.token){if(tok)leave()}else if(d.token!==tok)join(d.token);
 if(first){first=0;const t=$('tabs');t&&t.children[2].click()}
 draw()}
function pick(){
 const ov=document.createElement('div');ov.className='ovl';
 const s=document.createElement('div');s.className='sheet';ov.append(s);document.body.append(ov);
 const h=document.createElement('h3');h.textContent='تا ۴ دانش‌آموز انتخاب کن';s.append(h);
 const online=Object.values(ch.presenceState()).flat().map(p=>p.name);
 const sel=new Set(members);
 [...new Set([...members,...asked,...online])].filter(n=>n.toLowerCase()!==me().toLowerCase()).forEach(n=>{
  const b=document.createElement('button'),p=()=>b.textContent=(sel.has(n)?'✅ ':'⬜ ')+n+(asked.has(n)?' ✋':'');
  b.onclick=()=>{if(sel.has(n))sel.delete(n);else if(sel.size<4)sel.add(n);else toast('حداکثر ۴ نفر');p()};p();s.append(b)});
 const ok=document.createElement('button'),no=document.createElement('button');
 ok.textContent='تأیید';no.textContent='بستن';no.onclick=()=>ov.remove();
 ok.onclick=async()=>{
  const r=await sb.rpc('class_set',{...args(),p_members:[...sel]});
  if(r.error||!r.data)return toast('ثبت نشد');
  sel.forEach(n=>asked.delete(n));ov.remove();
  ch.send({type:'broadcast',event:'clschg',payload:{}});sync()};
 s.append(ok,no)}
btn.onclick=()=>{
 if(boss())return pick();
 ch.send({type:'broadcast',event:'clsreq',payload:{name:me()}});toast('درخواستت برای معلم فرستاده شد')};
const _c=sb.channel.bind(sb);
sb.channel=(n,o)=>{const c=_c(n,o),os=c.send.bind(c);
 c.send=(m,...r)=>{
  if(m.event==='mode')setLive(m.payload.m);if(m.event==='sig'&&live)return os(m,...r);if(m.event==='audio'||m.event==='sig')return priv?priv.send(m):Promise.resolve('ok');
  return os(m,...r)};
 c.on('broadcast',{event:'clschg'},()=>sync())
  .on('broadcast',{event:'clsreq'},({payload})=>{if(boss()){asked.add(String(payload.name));toast('✋ '+payload.name+' درخواست ورود دارد');draw()}});
 c.on('broadcast',{event:'mode'},({payload})=>setLive(payload.m));
 return c};
setInterval(sync,5000);
})();
