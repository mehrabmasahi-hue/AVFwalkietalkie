(()=>{
const T='سامانه یکپارچه ارتباطات کاکتوس';
['icon','apple-touch-icon'].forEach(r=>{const l=document.createElement('link');l.rel=r;l.href='logo.png';document.head.appendChild(l)});
const mk=(w,r)=>{const i=new Image();i.src='logo.png';i.alt='';i.style.cssText='width:'+w+'px;height:'+w+'px;border-radius:'+r+'px;flex:none';return i};
const h=document.querySelector('#login h2');
h.textContent='';h.style.cssText='display:flex;align-items:center;justify-content:center;gap:12px;line-height:1.4';
const s=document.createElement('span');s.textContent=T;h.append(mk(64,16),s);
const b=document.createElement('div');
b.style.cssText='display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:8px';
const t=document.createElement('b');t.textContent=T;b.append(mk(40,10),t);
$('app').prepend(b);
})();
