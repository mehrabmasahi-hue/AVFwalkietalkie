(()=>{
const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
navigator.mediaDevices.getUserMedia=c=>g(c&&c.video&&!c.audio?{...c,audio:{echoCancellation:true,noiseSuppression:true}}:c);
document.head.insertAdjacentHTML('beforeend','<style>#tabs{display:flex;gap:6px;justify-content:center;margin:10px 0}#tabs button{width:auto;flex:1;max-width:130px;margin:0;padding:10px 4px;font-size:14px;position:relative}#tabs button.on{background:var(--ac);color:#fff;border-color:var(--ac)}.dot{position:absolute;top:2px;left:6px;font-size:10px}</style>');
const P=['p1','p2','p3'],L=['🎙 بیسیم','💬 پیام','📹 تماس تصویری'];
let cur=0;
const bar=document.createElement('div');bar.id='tabs';
const box=document.createElement('div');
P.forEach(p=>{const d=document.createElement('div');d.id=p;box.appendChild(d)});
document.querySelectorAll('#app>br').forEach(b=>b.remove());
$('p1')||0;
$('st').after(box);$('peers').after(bar);
$('p1').append($('ptt'));$('p2').append($('chat'));$('p3').append($('cam'),$('vids'));
$('cam').textContent='📞 شروع / پایان تماس تصویری با همه';
function show(n){
 cur=n;P.forEach((p,i)=>{$(p).style.display=i===n?'block':'none'});
 [...bar.children].forEach((b,i)=>b.classList.toggle('on',i===n));
 if(n===1){const d=bar.children[1].querySelector('.dot');d&&d.remove()}}
L.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>show(i);bar.appendChild(b)});
new MutationObserver(r=>{
 if(cur!==1&&r.some(x=>x.addedNodes.length)&&!bar.children[1].querySelector('.dot')){
  const s=document.createElement('span');s.className='dot';s.textContent='🔴';bar.children[1].appendChild(s)}
}).observe($('msgs'),{childList:true});
show(0);
})();
