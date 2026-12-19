(()=>{
const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
navigator.mediaDevices.getUserMedia=c=>g(c&&c.video&&!c.audio?{...c,audio:{echoCancellation:true,noiseSuppression:true}}:c);
document.head.insertAdjacentHTML('beforeend','<style>body{padding-bottom:130px}#tabs{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:6px;border-radius:28px;background:rgba(255,255,255,.38);-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);border:1px solid rgba(255,255,255,.55);box-shadow:0 8px 30px rgba(0,0,0,.25);z-index:50}@media(prefers-color-scheme:dark){#tabs{background:rgba(40,40,40,.45);border-color:rgba(255,255,255,.18)}}#tabs button{width:88px;max-width:none;margin:0;padding:8px 4px;border:0;border-radius:22px;background:transparent;color:var(--fg);font-size:12px;position:relative;transition:background .2s}#tabs button.on{background:var(--ac);color:#fff;box-shadow:0 2px 10px rgba(217,72,15,.5)}#tabs button span.ic{display:block;font-size:22px;line-height:1.2}.dot{position:absolute;top:4px;right:18px;font-size:10px}</style>');
const P=['p1','p2','p3'],L=[['🎙','بیسیم'],['📹','دوربین'],['💬','پیام']];
let cur=0;
const bar=document.createElement('div');bar.id='tabs';
const box=document.createElement('div');
P.forEach(p=>{const d=document.createElement('div');d.id=p;box.appendChild(d)});
document.querySelectorAll('#app>br').forEach(b=>b.remove());
$('st').after(box);
$('p1').append($('ptt'));$('p2').append($('cam'),$('vids'));$('p3').append($('chat'));
$('cam').textContent='📞 شروع / پایان تماس تصویری با همه';
function show(n){
 cur=n;P.forEach((p,i)=>{$(p).style.display=i===n?'block':'none'});
 [...bar.children].forEach((b,i)=>b.classList.toggle('on',i===n));
 if(n===2){const d=bar.children[2].querySelector('.dot');d&&d.remove()}}
L.forEach(([ic,t],i)=>{const b=document.createElement('button');
 b.innerHTML='<span class="ic">'+ic+'</span>'+t;b.onclick=()=>show(i);bar.appendChild(b)});
$('app').append(bar);
new MutationObserver(r=>{
 if(cur!==2&&r.some(x=>x.addedNodes.length)&&!bar.children[2].querySelector('.dot')){
  const s=document.createElement('span');s.className='dot';s.textContent='🔴';bar.children[2].appendChild(s)}
}).observe($('msgs'),{childList:true});
show(0);
})();
