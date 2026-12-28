(function(){
'use strict';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var root=document.documentElement, app=document.getElementById('app');
function U(){ return window.UI_K||1; }   // масштаб интерфейса (1 — телефон, 1.5 — вертикальный планшет)
document.addEventListener('touchstart',function(){},{passive:true});

/* ===== Corner smoothing 60% (iOS-squircle), алгоритм figma-squircle ===== */
var SQ_S=.6;
function sqCorner(R,s,B){ if(R<=0)return null; R=Math.min(R,B); var D=Math.PI/180, p=(1+s)*R; s=Math.min(s,B/R-1); p=Math.min(p,B);
  var am=90*(1-s), arc=Math.sin(am/2*D)*R*Math.SQRT2, al=(90-am)/2, p34=R*Math.tan(al/2*D), be=45*s*D, c=p34*Math.cos(be), d=c*Math.tan(be), b=(p-arc-c-d)/3;
  return {a:2*b,b:b,c:c,d:d,p:p,arc:arc,R:R}; }
function sqPath(w,h,r,s){
  s=s==null?SQ_S:s; var B=Math.min(w,h)/2, k=r.map(function(x){ return sqCorner(x,s,B); });
  function f(n){ return Math.round(n*100)/100; } function q(t,a){ return t+a.map(f).join(' '); }
  var tl=k[0],tr=k[1],br=k[2],bl=k[3], o='M'+f(w-(tr?tr.p:0))+' 0', a,b,c,d,R,A;
  if(tr){ a=tr.a;b=tr.b;c=tr.c;d=tr.d;R=tr.R;A=tr.arc; o+=q('c',[a,0,a+b,0,a+b+c,d])+q('a',[R,R,0,0,1,A,A])+q('c',[d,c,d,b+c,d,a+b+c]); } else o+='L'+w+' 0';
  o+='L'+f(w)+' '+f(h-(br?br.p:0));
  if(br){ a=br.a;b=br.b;c=br.c;d=br.d;R=br.R;A=br.arc; o+=q('c',[0,a,0,a+b,-d,a+b+c])+q('a',[R,R,0,0,1,-A,A])+q('c',[-c,d,-(b+c),d,-(a+b+c),d]); } else o+='L'+w+' '+f(h);
  o+='L'+f(bl?bl.p:0)+' '+f(h);
  if(bl){ a=bl.a;b=bl.b;c=bl.c;d=bl.d;R=bl.R;A=bl.arc; o+=q('c',[-a,0,-(a+b),0,-(a+b+c),-d])+q('a',[R,R,0,0,1,-A,-A])+q('c',[-d,-c,-d,-(b+c),-d,-(a+b+c)]); } else o+='L0 '+f(h);
  o+='L0 '+f(tl?tl.p:0);
  if(tl){ a=tl.a;b=tl.b;c=tl.c;d=tl.d;R=tl.R;A=tl.arc; o+=q('c',[0,-a,0,-(a+b),d,-(a+b+c)])+q('a',[R,R,0,0,1,A,-A])+q('c',[c,-d,b+c,-d,a+b+c,-d]); } else o+='L0 0';
  return o+'Z'; }
function sqStatic(el,r){ var w=el.offsetWidth,h=el.offsetHeight; r*=U(); if(w&&h)el.style.clipPath="path('"+sqPath(w,h,[r,r,r,r])+"')"; }
function sqWatch(el,r){ if(!el)return; sqStatic(el,r); if(window.ResizeObserver)new ResizeObserver(function(){ sqStatic(el,r); }).observe(el); }
function Morph(el,fn){
  el.classList.add('rest');
  var m=0,v=0,t=0,run=false,last=0;
  function draw(){ var w=el.offsetWidth,h=el.offsetHeight; if(w&&h)el.style.clipPath="path('"+fn(m,w,h)+"')"; }
  function step(now){ var dt=Math.min((now-last)/1000,.033); last=now; var W=13, sub=Math.max(1,Math.ceil(dt*1000/4)), hs=dt/sub;
    for(var i=0;i<sub;i++){ v+=(W*W*(t-m)-2*W*v)*hs; m+=v*hs; }
    if(Math.abs(t-m)<.0005&&Math.abs(v)<.005){ m=t; v=0; run=false; if(!m)el.classList.add('rest'); draw(); return; }
    draw(); requestAnimationFrame(step); }
  if(window.ResizeObserver)new ResizeObserver(draw).observe(el);
  draw();
  return {set:function(x){ t=x; el.classList.remove('rest'); if(!run){ run=true; last=performance.now(); requestAnimationFrame(step); } }, draw:draw};
}

/* ================= МЕНЮ ================= */
var menu=document.getElementById('menu'), head=document.getElementById('menu-btn');
var menuM=Morph(menu,function(m,w,h){ var r=(20+12*Math.max(0,Math.min(1,m)))*U(), H=58*U(); return sqPath(w,H+(h-H)*m,[r,r,r,r]); });
var stg=[].slice.call(menu.querySelectorAll('.stg'));
stg.forEach(function(el,i){ el.style.setProperty('--d',(90+i*38)+'ms'); });
var isOpen=false;
function setMenu(v){ if(v===isOpen)return; isOpen=v; menu.classList.toggle('is-open',v); head.setAttribute('aria-expanded',String(v)); menuM.set(v?1:0); }
/* «резиновая» реакция на тап по плашке */
var rb={x:1,y:1,vx:0,vy:0,tx:1,ty:1,on:false,t:0};
function rbTarget(down){ var k=isOpen?.35:1; rb.tx=down?1-.03*k:1; rb.ty=down?1-.07*k:1; rbRun(); }
function rbRun(){ if(rb.on)return; rb.on=true; rb.t=performance.now(); requestAnimationFrame(rbStep); }
function rbStep(now){
  var dt=Math.min((now-rb.t)/1000,.033); rb.t=now;
  var down=rb.tx<1, w=down?34:24, z=1, sub=Math.max(1,Math.ceil(dt*1000/4)), h=dt/sub;
  for(var i=0;i<sub;i++){ rb.vx+=(w*w*(rb.tx-rb.x)-2*z*w*rb.vx)*h; rb.x+=rb.vx*h; rb.vy+=(w*w*(rb.ty-rb.y)-2*z*w*rb.vy)*h; rb.y+=rb.vy*h; }
  if(Math.abs(rb.x-rb.tx)<.0004&&Math.abs(rb.y-rb.ty)<.0004&&Math.abs(rb.vx)<.01&&Math.abs(rb.vy)<.01&&rb.tx===1){ rb.x=rb.y=1; rb.vx=rb.vy=0; rb.on=false; menu.style.transform=''; return; }
  menu.style.transform='scale('+rb.x.toFixed(4)+','+rb.y.toFixed(4)+')'; requestAnimationFrame(rbStep);
}
var rbDown=false;
head.addEventListener('pointerdown',function(){ rbDown=true; rbTarget(true); });
['pointerup','pointercancel','pointerleave'].forEach(function(ev){ head.addEventListener(ev,function(){ if(!rbDown)return; rbDown=false; rbTarget(false); }); });
head.addEventListener('click',function(){ setMenu(!isOpen); });
document.addEventListener('pointerdown',function(e){ if(isOpen&&!menu.contains(e.target))setMenu(false); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ if(caseOn)closeCase(); else setMenu(false); } });

/* ================= СТРАНИЦЫ: Work / About, без переходов ================= */
var page='home';
function layer(p){ return document.querySelector('.page[data-layer="'+p+'"]'); }
/* название вкладки и адрес: Work / About / открытый кейс */
var BRAND=' — Dmitriy Umanchuk', SLUGS=['fastforest','polygate','norven'];
function syncAddress(){
  var hash=caseOn?'#'+SLUGS[idx]:(page==='about'?'#about':'');
  document.title=(caseOn?CASES[idx].t:(page==='about'?'About':'Work'))+BRAND;
  try{ history.replaceState(null,'',hash||location.pathname+location.search); }catch(e){}
}
/* фото About и заставки видео грузятся после первого экрана (или сразу, когда понадобились) */
function loadAbout(){ [].forEach.call(document.querySelectorAll('img[data-src]'),function(im){ im.src=im.getAttribute('data-src'); im.removeAttribute('data-src'); }); }
function loadPosters(){ [].forEach.call(document.querySelectorAll('video[data-poster]'),function(v){ v.poster=v.getAttribute('data-poster'); v.removeAttribute('data-poster'); }); }
function setPage(p){
  if(p==='about')loadAbout();
  if(p===page)return;
  layer(page).hidden=true; layer(p).hidden=false; page=p; app.dataset.page=p; root.dataset.page=p; window.scrollTo(0,0);
  var lb=document.getElementById('menu-label'); if(lb)lb.textContent=p==='about'?'about':'work';
  [].forEach.call(menu.querySelectorAll('.mlink[data-go]'),function(a){ a.classList.toggle('is-active',a.getAttribute('data-go')===p); });
  drawRings(); syncAddress();
  if(p==='home')homeStart(); else if(p==='about')aboutStart();
}
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href="#"]'); if(!a)return;
  e.preventDefault();
  var go=a.getAttribute('data-go'), cs=a.getAttribute('data-case');
  if(menu.contains(a))setMenu(false);
  if(go)setPage(go);
  if(cs!==null)openCase(+cs);
});
/* стеклянные карточки: обрезка и обводка по контуру с углами 60% */
function ringOf(el){ var w=el.offsetWidth,h=el.offsetHeight; if(!w||!h)return; var r=el.getAttribute('data-r')*U(), d=sqPath(w,h,[r,r,r,r]);
  el.style.clipPath="path('"+d+"')";
  var s=el.querySelector(':scope>.ring');
  if(!s){ s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('class','ring'); s.setAttribute('aria-hidden','true'); s.appendChild(document.createElementNS('http://www.w3.org/2000/svg','path')); el.appendChild(s); }
  s.firstChild.setAttribute('d',d); }
var glass=[].slice.call(document.querySelectorAll('.glass'));
function drawRings(){ glass.forEach(ringOf); }
if(window.ResizeObserver){ var ro=new ResizeObserver(function(es){ es.forEach(function(e){ ringOf(e.target); }); }); glass.forEach(function(e){ ro.observe(e); }); }
window.addEventListener('resize',drawRings); drawRings();
[].forEach.call(document.querySelectorAll('.card__img'),function(e){ sqWatch(e,32); });
[].forEach.call(menu.querySelectorAll('.cbt'),function(e){ sqWatch(e,16); });

/* ================= КЕЙС: анимации один в один как в референсе 6g-studio ================= */
var CASES=[
 {k:'ff',t:'FastForest',d:'The main goal was to bring asset acquisition and asset management together in one system. Investors choose the type and number of assets, review the information, make the purchase and keep working with their assets, all without intermediaries.\n\nOn the same platform, they complete tasks aimed at increasing profit and take part in the referral program. We structured these processes to make them easier to track and control.\n\nAs a result, the platform makes the investor journey clearer and reduces the workload on the sales and support teams.',r:['Mobile App','2026','Fintech, Investments']},
 {k:'pg',t:'PolyGate.AI',d:'A platform that brings together work with AI agents on the Polymarket prediction market.\nI designed the user journey, from choosing an agent and setting up its strategy and limits to tracking its actions and results.\n\nMy main goal was to make complex automation easy to understand. I worked out how to show what the agent is doing and why, and where the user can step in. I built the interface around transparency and control, structuring agent status, transaction history, open positions and risks.',r:['Web Platform','2026','Crypto, AI, Prediction markets']},
 {k:'nv',t:'norven',d:'A finance tracking app that turns daily bookkeeping into a quick conversation with an AI assistant. I built the user flow around simplicity: people tell the agent about a purchase, check the record it creates, and see their budget update, all without filling out long forms.\n\nIn the same app, I brought together account management, spending analytics, and financial goals. I structured these processes to make them easier to track and control.\n\nAs a result, my design makes personal finances clearer and takes the routine of sorting and organizing data off the user.',r:['Mobile App','2025','AI Agent, Personal Finance']}];
var caseEl=document.getElementById('case'), panel=document.getElementById('case-panel'), surf=document.getElementById('case-surf'), box=document.getElementById('case-box'),
    cbg=document.getElementById('case-bg'), cs=document.getElementById('case-s'), ph=document.getElementById('case-ph'), dEl=document.getElementById('case-d'),
    bPrev=document.getElementById('case-prev'), bX=document.getElementById('case-x'), bNext=document.getElementById('case-next');
var caseOn=false, busy=false, idx=0, N=CASES.length, anims=[], settleT=0;
var EZ_OUT='cubic-bezier(.16,1,.3,1)', EZ_IN='cubic-bezier(.55,0,.85,.3)', EZ_SPRING='cubic-bezier(.34,1.56,.64,1)', EZ_DROP='cubic-bezier(.36,0,.66,-.3)';
function an(el,kf,opt){ if(!el||!el.animate||reduce)return null; var a=el.animate(kf,opt); anims.push(a); return a; }
function cancelAn(){ anims.forEach(function(a){ try{a.cancel();}catch(e){} }); anims=[]; }
/* описание режется на строки (каждая строка в своей маске); \n — перенос, пустая строка — отступ */
function lineUp(){
  if(!dEl)return; var raw=dEl.dataset.t||''; dEl.textContent='';
  var blocks=raw.split('\n').map(function(p){
    var blk=document.createElement('span'); blk.style.display='block';
    if(!p){ blk.className='sp'; blk.innerHTML='&nbsp;'; }
    else p.split(' ').forEach(function(w,i,arr){ var sp=document.createElement('span'); sp.textContent=w+(i<arr.length-1?' ':''); blk.appendChild(sp); });
    dEl.appendChild(blk); return blk; });
  var out=[];
  blocks.forEach(function(blk){
    if(blk.className==='sp'){ out.push(null); return; }
    var lines=[], top=-1e9;
    [].forEach.call(blk.children,function(sp){ var t=sp.offsetTop; if(!lines.length||t>top+1)lines.push([]); top=Math.max(top,t); lines[lines.length-1].push(sp.textContent); });
    lines.forEach(function(l){ out.push(l.join('').replace(/\s+$/,'')); }); });
  dEl.textContent='';
  out.forEach(function(t){ var o=document.createElement('span'), i=document.createElement('span'); o.className=t===null?'ln ln--sp':'ln'; if(t===null)i.innerHTML='&nbsp;'; else i.textContent=t; o.appendChild(i); dEl.appendChild(o); });
}
var luT=0; window.addEventListener('resize',function(){ clearTimeout(luT); luT=setTimeout(lineUp,80); });
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){ if(!caseOn)lineUp(); });
function lineSpans(){ return [].slice.call(panel.querySelectorAll('.ln > span')).filter(function(e){ return !e.closest('.case__t'); }); }
function titleSpans(){ return [].slice.call(panel.querySelectorAll('.case__t .ln > span')); }
function valSpans(){ return [].slice.call(panel.querySelectorAll('.cv > span')); }
function rise(el,from,dur,delay){ return an(el,[{transform:'translateY('+from+')'},{transform:'none'}],{duration:dur,delay:delay,easing:EZ_OUT,fill:'backwards'}); }
function pop(el,dur,delay){ return an(el,[{transform:'scale(0)'},{transform:'none'}],{duration:dur,delay:delay,easing:EZ_OUT,fill:'backwards'}); }
/* скругления панели и галереи — обычный border-radius (клип по path на прокручиваемом контейнере тормозит iOS) */
[].forEach.call(caseEl.querySelectorAll('.nb'),function(e){ sqWatch(e,16); });
/* страховка: если после всех анимаций текст почему-то остался сдвинутым или скрытым — возвращаем в норму */
function settle(ms){ clearTimeout(settleT); settleT=setTimeout(function(){
  if(!caseOn)return;
  [].slice.call(panel.querySelectorAll('.ln > span,.clbl > span,.cv > span')).forEach(function(e){
    var run=e.getAnimations?e.getAnimations().some(function(a){ return a.playState==='running'; }):false;
    if(!run){ if(e.getAnimations)e.getAnimations().forEach(function(a){ try{a.cancel();}catch(_){} }); e.style.transform=''; e.style.opacity=''; e.style.visibility=''; } });
  if(!cs.scrollTop)ph.style.opacity='';
},ms); }
/* видео: играют только пока видны в окне модалки */
var vids=[].slice.call(caseEl.querySelectorAll('video'));
function vidSync(){
  var r=cs.getBoundingClientRect();
  vids.forEach(function(v){
    var show=caseOn&&v.closest('.cg').getAttribute('data-g')===caseEl.getAttribute('data-k'), on=false;
    if(show){ var b=v.getBoundingClientRect(); on=b.bottom>r.top+40&&b.top<r.bottom-40; }
    if(on&&!reduce){ if(v.paused){ var p=v.play(); if(p&&p.catch)p.catch(function(){}); } } else if(!v.paused){ try{ v.pause(); }catch(e){} } }); }
var vsT=0; cs.addEventListener('scroll',function(){ if(vsT)return; vsT=requestAnimationFrame(function(){ vsT=0; vidSync(); }); },{passive:true});
function setK(i){
  var c=CASES[i]; caseEl.setAttribute('data-k',c.k); panel.setAttribute('aria-label',c.t);
  var t=panel.querySelector('.case__t .ln > span'); if(t)t.textContent=c.t;
  var cv=valSpans(); c.r.forEach(function(x,n){ if(cv[n])cv[n].textContent=x; });
  dEl.dataset.t=c.d; lineUp(); vidSync(); }
function openCase(i){
  if(caseOn)return; caseOn=true; busy=false; idx=i|0; loadPosters(); cancelAn(); setMenu(false); setK(idx); syncAddress();
  cs.scrollTop=0; caseEl.classList.add('on'); caseEl.setAttribute('aria-hidden','false'); root.classList.add('lock');
  setK(idx);
  var w=surf.offsetWidth, h=surf.offsetHeight, B=Math.min(w,h)/2;
  var oval="path('"+sqPath(w,h,[B,B,B,B])+"')", sq="path('"+sqPath(w,h,[36*U(),36*U(),36*U(),36*U()])+"')";
  an(cbg,[{opacity:0},{opacity:1}],{duration:450,easing:'ease'});
  /* подложка: «капля» (filters-drop-in .55s) */
  an(surf,[
    {offset:0,opacity:0,filter:'blur(8px)',transform:'scale(.7,.55)',clipPath:oval,easing:EZ_SPRING},
    {offset:.35,opacity:1,easing:EZ_SPRING},
    {offset:.45,filter:'blur(4px)',transform:'scale(1.05,.95)',easing:EZ_SPRING},
    {offset:.7,filter:'blur(1px)',transform:'scale(.985,1.015)',easing:EZ_SPRING},
    {offset:1,filter:'blur(0px)',transform:'none',clipPath:sq}],{duration:550});
  /* содержимое: «пилюля» с размытием (filters-items-in .38s ease-out) */
  an(box,[{filter:'blur(10px)',clipPath:'inset(50% round '+180*U()+'px)'},{filter:'blur(0px)',clipPath:'inset(0px round '+36*U()+'px)'}],{duration:380,easing:'ease-out'});
  /* кнопки вырастают из scale(0), строки поднимаются с шагом 70мс */
  pop(bX,700,380); pop(bPrev,700,440); pop(bNext,700,440);
  var ls=lineSpans(), last=420; ls.forEach(function(s,k){ rise(s,'102%',800,420+k*70); last=420+k*70+800; });
  var rows=[].slice.call(panel.querySelectorAll('.crow'));
  rows.forEach(function(r,k){ [].forEach.call(r.querySelectorAll('.clbl > span, .cv > span'),function(s){ rise(s,'102%',800,420+(ls.length+k)*70); }); });
  last=Math.max(last,420+(ls.length+rows.length)*70+800);
  settle(last+200);
}
function closeCase(){
  if(!caseOn)return; caseOn=false; busy=false; syncAddress(); cancelAn(); clearTimeout(settleT); caseEl.setAttribute('aria-hidden','true'); vidSync();
  function fin(){ caseEl.classList.remove('on'); root.classList.remove('lock'); cancelAn(); vidSync(); }
  if(reduce||!surf.animate){ fin(); return; }
  var w=surf.offsetWidth, h=surf.offsetHeight, B=Math.min(w,h)/2;
  var sq="path('"+sqPath(w,h,[36*U(),36*U(),36*U(),36*U()])+"')", mid="path('"+sqPath(w,h,[B*.8,B*.8,B*.8,B*.8])+"')", oval="path('"+sqPath(w,h,[B,B,B,B])+"')";
  an(surf,[
    {offset:0,opacity:1,filter:'blur(0px)',transform:'none',clipPath:sq,easing:EZ_DROP},
    {offset:.65,opacity:1,filter:'blur(2px)',transform:'none',clipPath:mid,easing:EZ_DROP},
    {offset:1,opacity:0,filter:'blur(8px)',transform:'scale(.55,.3)',clipPath:oval}],{duration:300,fill:'forwards'});
  an(box,[{filter:'blur(0px)',clipPath:'inset(0px round '+36*U()+'px)'},{filter:'blur(10px)',clipPath:'inset(50% round '+180*U()+'px)'}],{duration:200,easing:'ease-in',fill:'forwards'});
  var a=an(cbg,[{opacity:1},{opacity:0}],{duration:450,easing:'ease',fill:'forwards'});
  if(a)a.onfinish=fin; else fin();
}
function stepCase(dir){
  if(!caseOn||busy)return; busy=true;
  var ts=titleSpans(), ls=lineSpans(), vs=valSpans(), rest=ls.concat(vs);
  function out(el,to){ return an(el,[{transform:'none'},{transform:'translateY('+to+')'}],{duration:260,easing:EZ_IN,fill:'forwards'}); }
  var first=an(ph,[{opacity:1},{opacity:0}],{duration:260,easing:EZ_IN,fill:'forwards'});
  ts.forEach(function(s){ out(s,'-110%'); }); rest.forEach(function(s){ out(s,'-102%'); });
  function swap(){
    cancelAn(); busy=false; idx=(idx+dir+N)%N; cs.scrollTop=0; setK(idx); syncAddress();
    var ts2=titleSpans(), rest2=lineSpans().concat(valSpans());   /* строки пересобраны — берём новые */
    an(ph,[{opacity:0},{opacity:1}],{duration:620,easing:EZ_OUT,fill:'backwards'});
    ts2.forEach(function(s,k){ rise(s,'110%',620,k*40); });
    rest2.forEach(function(s,k){ rise(s,'102%',620,60+k*40); });
    settle(620+60+rest2.length*40+250);
  }
  if(first)first.onfinish=swap; else { swap(); }
}
bX.addEventListener('click',closeCase);
bPrev.addEventListener('click',function(){ stepCase(-1); });
bNext.addEventListener('click',function(){ stepCase(1); });
cbg.addEventListener('click',closeCase);



/* ================= ТЕМА: «жидкость» стекает сверху из-под плашки меню ================= */
(function(){
  var btn=document.getElementById('theme'), meta=document.querySelector('meta[name="theme-color"]'), ring=document.getElementById('themering'), app=document.getElementById('app'), busy=false;
  var isDark=function(){ return root.getAttribute('data-theme')==='dark'; };
  /* шапка: своя тема, меняется сразу по клику и плавно */
  function head(dark){ menu.classList.toggle('th-dark',dark); menu.classList.toggle('th-light',!dark); btn.setAttribute('aria-pressed',String(dark)); }
  /* страница */
  function apply(dark){
    if(dark)root.setAttribute('data-theme','dark'); else root.removeAttribute('data-theme');
    if(window.drawBg)window.drawBg(dark);
    if(meta)meta.content=dark?'#1B1B1B':'#E4E4E5'; }
  function save(dark){ try{ localStorage.setItem('theme',dark?'dark':'light'); }catch(e){} }
  head(isDark()); if(meta&&isDark())meta.content='#1B1B1B';
  /* копия видимого экрана в новой теме */
  function makeCopy(dark){
    if(window.drawBg)window.drawBg(dark);
    var box=document.createElement('div'); box.className='themecopy '+(dark?'th-dark':'th-light'); box.setAttribute('aria-hidden','true'); box.inert=true;
    var src=document.getElementById(dark?'bg-dark':'bg-light'), cv=document.createElement('canvas');
    cv.className='bg'; cv.width=src.width; cv.height=src.height; cv.getContext('2d').drawImage(src,0,0); box.appendChild(cv);
    var copy=app.cloneNode(true); copy.removeAttribute('id');
    [].forEach.call(copy.querySelectorAll('[id]'),function(e){ e.removeAttribute('id'); });
    /* если тема меняется во время появления текста, в копии он сразу целиком */
    [].forEach.call(copy.querySelectorAll('.rv-w,span[style*="opacity"]'),function(e){ e.style.opacity='1'; });
    box.appendChild(copy); document.body.appendChild(box);
    return {box:box,app:copy}; }
  var DUR=1150, STEPS=32, N=36;
  /* языки: положение по ширине (0…1), ширина, вылет (доля высоты), задержка */
  var T=[[.08,.07,.20,.06],[.31,.055,.34,0],[.52,.08,.12,.18],[.71,.06,.28,.08],[.93,.07,.16,.14]];
  function f(n){ return Math.round(n*10)/10; }
  function clamp(v){ return v<0?0:v>1?1:v; }
  function curve(P){ var s='', i, a,b,c,e, n=P.length;
    for(i=0;i<n-1;i++){ a=P[Math.max(0,i-1)]; b=P[i]; c=P[i+1]; e=P[Math.min(n-1,i+2)];
      s+='C'+f(b[0]+(c[0]-a[0])/6)+' '+f(b[1]+(c[1]-a[1])/6)+' '+f(c[0]-(e[0]-b[0])/6)+' '+f(c[1]-(e[1]-b[1])/6)+' '+f(c[0])+' '+f(c[1]); }
    return s; }
  function liquid(){
    var W=innerWidth, H=Math.max(innerHeight,document.getElementById('bg-size').offsetHeight), top=menu.getBoundingClientRect().top+30*U(), fill=[], edge=[], s,i,j;
    for(s=0;s<=STEPS;s++){
      var p=s/STEPS, e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2, base=top+(H+24-top)*e, down=[], up=[];
      var live=Math.sin(Math.PI*clamp(p*1.1));
      for(i=0;i<=N;i++){
        var u=i/N, y=base;
        for(j=0;j<T.length;j++){ var g=T[j], dx=u-g[0]; y+=H*g[2]*Math.exp(-dx*dx/(2*g[1]*g[1]))*Math.sin(Math.PI*clamp((p-g[3])/(.94-g[3]))); }
        y+=live*U()*(9*Math.sin(u*11+p*9)+5*Math.sin(u*23-p*13));
        var w=U()*(1.4+2*Math.pow(.5+.5*Math.sin(u*9+p*5),2))*clamp(p*8)*clamp((1-p)*6);
        down.push([u*W,y]); up.push([u*W,y-w]);
      }
      var rev=down.slice().reverse();
      fill.push('path("M0 0L'+f(W)+' 0L'+f(rev[0][0])+' '+f(rev[0][1])+curve(rev)+'Z")');
      edge.push('path("M'+f(down[0][0])+' '+f(down[0][1])+curve(down)+'L'+f(W)+' '+f(up[N][1])+curve(up.slice().reverse())+'Z")');
    }
    return {fill:fill,edge:edge}; }
  /* тёмный фон рисуем заранее, уже при касании кнопки — клик срабатывает без паузы */
  btn.addEventListener('pointerdown',function(){ if(window.drawBg)window.drawBg(!isDark()); });
  btn.addEventListener('click',function(){
    if(busy)return; var dark=!isDark();
    head(dark); save(dark);
    if(reduce||!document.body.animate){ apply(dark); return; }
    var shape=liquid(), c=makeCopy(dark), anims=[]; busy=true;
    function follow(){ c.app.style.top=(-window.scrollY)+'px'; }
    /* копия повторяет появление карточек настоящей страницы: при прокрутке во время перехода не остаётся пустых мест */
    var real=[].slice.call(app.querySelectorAll('.ap')), twin=[].slice.call(c.app.querySelectorAll('.ap')), mr=0;
    function mirror(){ real.forEach(function(el,i){ var st=getComputedStyle(el); twin[i].style.opacity=st.opacity; twin[i].style.transform=st.transform; }); mr=requestAnimationFrame(mirror); }
    var W0=window.innerWidth;
    function onSize(){ if(window.innerWidth!==W0)finish(); }   /* высота меняется, когда телефон прячет адресную строку, — это не повод обрывать переход */
    function finish(){ if(!busy)return; busy=false; apply(dark); cancelAnimationFrame(mr);
      window.removeEventListener('scroll',follow); window.removeEventListener('resize',onSize); menu.removeEventListener('click',nav,true);
      anims.forEach(function(a){ a.cancel(); }); c.box.remove(); }
    function nav(e){ if(e.target.closest('a'))finish(); }   /* уходят на другую страницу — сразу завершаем */
    follow(); mirror(); window.addEventListener('scroll',follow,{passive:true}); window.addEventListener('resize',onSize); menu.addEventListener('click',nav,true);
    var o={duration:DUR,easing:'linear',fill:'both'};
    anims.push(c.box.animate({clipPath:shape.fill},o), ring.animate({clipPath:shape.edge},o));
    anims[0].onfinish=finish;
  });
})();

/* ================= SOUND: фоновая музыка + волна на кнопке (как на десктопе) ================= */
(function(){
  var snd=document.getElementById('snd'); if(!snd)return;
  var bars=[].slice.call(snd.querySelectorAll('.mwave i')), audio=new Audio('../shared/audio/track.mp3');
  audio.preload='none'; audio.setAttribute('playsinline','');
  var HA=[2.909,8.727,17.4545,8.727,11.636,5.818], HB=[5.818,5.818,11.636,14.545,5.818,11.636], PER=[.85,1,1.15,.95,1.05,.9], MIN=1.4545;
  var e=0, am=0, tE=0, tA=0, raf=0, last=0;
  function draw(now){ var t=now/1000;
    for(var i=0;i<6;i++){ var osc=.5-.5*Math.cos(t*6.2832/PER[i]+i*1.7), h=(MIN+((HA[i]+(HB[i]-HA[i])*osc*am)-MIN)*e)*U(); bars[i].style.height=h+'px'; bars[i].style.marginTop=(-h/2)+'px'; } }
  function frame(now){ var dt=Math.min((now-last)/1000,.05)||.016; last=now;
    e+=(tE-e)*(1-Math.exp(-dt*5)); am+=(tA-am)*(1-Math.exp(-dt*5));
    if(Math.abs(tE-e)<.002)e=tE; if(Math.abs(tA-am)<.002)am=tA;
    draw(now); raf=(e!==tE||am!==tA||tA>0)?requestAnimationFrame(frame):0; }
  function kick(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(frame); } }
  function paint(){
    var playing=!audio.paused&&!audio.ended;
    snd.setAttribute('aria-pressed',playing?'true':'false'); snd.setAttribute('aria-label',playing?'Sound on':'Sound off');
    tE=playing?1:0; tA=playing?1:0;
    if(reduce){ e=tE; am=0; draw(performance.now()); return; } kick(); }
  ['playing','pause','ended','error'].forEach(function(ev){ audio.addEventListener(ev,paint); });
  snd.addEventListener('click',function(){
    if(audio.paused||audio.ended){ audio.preload='auto'; var p=audio.play(); if(p&&p.catch)p.catch(function(){ paint(); }); }
    else audio.pause(); });
  draw(performance.now());
})();

/* ================= ПОЯВЛЕНИЕ ================= */
/* слова заголовка: цветное свечение со сдвигом оттенка -> чёткий текст */
function revealWords(el,opt){
  if(!el||reduce||!el.animate)return Promise.resolve();
  opt=opt||{}; var STEP=opt.step||70, DUR=opt.dur||2000, orig=el.innerHTML, words=[];
  var rgb=(getComputedStyle(el).color.match(/[\d.]+/g)||[17,12,10]).slice(0,3).join(',');
  (function walk(node){
    [].slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType===3){
        var f=document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(function(t){
          if(!t)return;
          if(/^\s+$/.test(t)){ f.appendChild(document.createTextNode(t)); return; }
          var w=document.createElement('span'); w.className='rv-w'; w.textContent=t; w.style.cssText='display:inline-block;opacity:0'; words.push(w); f.appendChild(w); });
        n.parentNode.replaceChild(f,n);
      } else if(n.nodeType===1&&n.tagName!=='BR')walk(n); });
  })(el);
  if(!words.length)return Promise.resolve();
  el.setAttribute('aria-label',el.textContent.replace(/\s+/g,' ').trim());
  function run(){
    var last=null;
    words.forEach(function(w,i){
      last=w.animate([
        {opacity:0,color:'rgba('+rgb+',0)',textShadow:'0 0 5px rgb(76,199,240)',filter:'hue-rotate(0deg)'},
        {offset:.3,opacity:1,color:'rgba('+rgb+',0)',textShadow:'0 0 5px rgb(76,199,240)',filter:'hue-rotate(60deg)'},
        {offset:.55,opacity:1,color:'rgba('+rgb+',.86)',textShadow:'0 0 7.5px rgba(230,28,34,.14)',filter:'hue-rotate(165deg)'},
        {offset:1,opacity:1,color:'rgb('+rgb+')',textShadow:'0 0 8px rgba(255,0,0,0)',filter:'hue-rotate(165deg)'}],
        {duration:DUR,delay:i*STEP,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'}); });
    return last.finished.catch(function(){});
  }
  var start=opt.wait||Promise.resolve();
  return start.then(function(){ return new Promise(function(r){ setTimeout(r,opt.delay||0); }); }).then(run).then(function(){ el.innerHTML=orig; el.removeAttribute('aria-label'); });
}
function fontsReady(){ return (document.fonts&&document.fonts.ready)||Promise.resolve(); }

/* --- меню: самое первое, сразу и плавно сверху --- */
function menuIn(){ if(!reduce&&menu.animate){ var a=menu.animate([{opacity:0,transform:'translateY('+(-30*U())+'px)'},{opacity:1,transform:'translateY(0)'}],{duration:850,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}); a.onfinish=function(){ menu.style.opacity=''; }; } menu.style.opacity=''; }

/* --- карточки и блоки: аккуратно проявляются и подтягиваются снизу; то, что ниже экрана, — когда доскроллили --- */
var gateOpen=false, gateR, gate=new Promise(function(r){ gateR=r; }), queue=[], qT=0, nextAt=0, GAP=420, holdBox=true;
if(!reduce&&document.body.animate)root.classList.add('anim');
function show(el,delay){
  el.classList.add('in'); if(reduce||!el.animate)return;
  el.animate([{opacity:0,transform:'translateY('+36*U()+'px)'},{opacity:1,transform:'translateY(0)'}],{duration:900,delay:delay,easing:'cubic-bezier(.16,.8,.24,1)',fill:'backwards'}); }
function flush(){ qT=0;
  queue.sort(function(a,b){ return a.getBoundingClientRect().top-b.getBoundingClientRect().top; });
  var wait=[];
  queue.forEach(function(el){
    if(holdBox&&el.classList.contains('box')){ wait.push(el); return; }   /* плашки About ждут, пока напечатается текст */
    var now=performance.now(), at=Math.max(now,nextAt); nextAt=at+GAP; show(el,at-now); });
  queue=wait; }
function freeBoxes(){ if(!holdBox)return; holdBox=false; flush(); }
window.addEventListener('scroll',function(){ if(page==='about'&&seen.about&&window.scrollY>60)freeBoxes(); },{passive:true});
var apEls=[].slice.call(document.querySelectorAll('.ap'));
function watch(){
  if(!('IntersectionObserver' in window)){ apEls.forEach(function(e){ show(e,0); }); return; }
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ io.unobserve(e.target); queue.push(e.target); } }); if(queue.length&&!qT)qT=setTimeout(flush,30); },{rootMargin:'0px 0px -12% 0px'});
  apEls.forEach(function(e){ io.observe(e); }); }
gate.then(fontsReady).then(watch);
var seen={};
/* печать по символам, как подпись на десктопе */
function typeIn(el,delay,step,done){
  if(!el)return; if(reduce||!el.animate){ el.classList.add('go'); if(done)done(); return; }
  var orig=el.innerHTML, chars=[], w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null), nodes=[], n;
  while((n=w.nextNode()))nodes.push(n);
  nodes.forEach(function(t){ var f=document.createDocumentFragment();
    t.nodeValue.split('').forEach(function(c){ if(c===' '){ f.appendChild(document.createTextNode(' ')); return; }
      var e=document.createElement('span'); e.textContent=c; e.style.opacity='0'; chars.push(e); f.appendChild(e); });
    t.parentNode.replaceChild(f,t); });
  el.classList.add('go');
  chars.forEach(function(e,i){ e.animate([{opacity:0},{opacity:1}],{duration:60,delay:delay+i*step,easing:'steps(1,jump-start)',fill:'both'}); });
  setTimeout(function(){ el.innerHTML=orig; if(done)done(); },delay+chars.length*step+140); }
function startPage(p){
  if(!gateOpen||seen[p])return; seen[p]=true;
  var t=document.querySelector(p==='home'?'.hero__t':'.about__title');
  if(p==='home'){ typeIn(document.querySelector('.hero__d'),150,17); revealWords(t,{delay:120}); }
  else { revealWords(t,{delay:60}); typeIn(document.querySelector('.about__info'),600,8,freeBoxes); }
  t.classList.add('go'); }
function homeStart(){ startPage('home'); }
function aboutStart(){ startPage('about'); }

/* периодический блик на фото: слева сверху вправо */
var glint=document.querySelector('.avatar__glint');
function shine(){ if(page==='about'&&!caseOn&&!document.hidden&&!reduce&&glint.animate)glint.animate([{opacity:1,transform:'translate(-55%,-25%)'},{opacity:1,transform:'translate(55%,25%)'}],{duration:1100,easing:'cubic-bezier(.45,0,.35,1)'}); }
setTimeout(function(){ shine(); setInterval(shine,5200); },4200);

/* About: тап по фото — «резина» (вдавливание и упругий отскок) и мгновенная смена картинки 1→6 по кругу, как на десктопе */
(function(){
  var av=document.getElementById('avatar'); if(!av)return;
  var imgs=[].slice.call(av.querySelectorAll('img')), cur=0, N=imgs.length;
  function show(i){ imgs[cur].classList.remove('on'); cur=(i+N)%N; imgs[cur].classList.add('on'); }
  var s={x:1,v:0,t:1,w:26,z:1,raf:0,last:0}, downAt=0, relT=0, held=false;
  function tick(now){
    var dt=Math.min((now-s.last)/1000,.033); s.last=now; var n=Math.max(1,Math.ceil(dt/.004)), h=dt/n;
    for(var i=0;i<n;i++){ s.v+=(s.w*s.w*(s.t-s.x)-2*s.z*s.w*s.v)*h; s.x+=s.v*h; }
    if(Math.abs(s.x-s.t)<.0004&&Math.abs(s.v)<.004){ s.x=s.t; av.style.transform=''; s.raf=0; return; }
    av.style.transform='scale('+s.x.toFixed(4)+')'; s.raf=requestAnimationFrame(tick); }
  function go(t,w,z){ s.t=t; s.w=w; s.z=z; if(!s.raf){ s.last=performance.now(); s.raf=requestAnimationFrame(tick); } }
  function press(){ held=true; downAt=performance.now(); clearTimeout(relT); show(cur+1); if(reduce)return; go(.9,28,1); }
  function release(){ if(!held)return; held=false; if(reduce)return; var wait=Math.max(0,90-(performance.now()-downAt)); clearTimeout(relT); relT=setTimeout(function(){ go(1,20,.3); },wait); }
  av.addEventListener('pointerdown',function(e){ if(e.pointerType==='mouse'&&e.button!==0)return; try{ av.setPointerCapture(e.pointerId); }catch(_){} press(); });
  av.addEventListener('pointerup',release); av.addEventListener('pointercancel',release); av.addEventListener('lostpointercapture',release);
  av.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&!e.repeat){ e.preventDefault(); press(); } });
  av.addEventListener('keyup',function(e){ if(e.key==='Enter'||e.key===' ')release(); });
})();


/* прямые ссылки на кейсы: #fastforest, #polygate, #norven */
var CASE_HASH={'#fastforest':0,'#polygate':1,'#norven':2}, loaderDone=false, pendingCase=null;
function openCaseAt(i){
  if(!loaderDone){ pendingCase=i; return; }
  if(page!=='home')setPage('home');
  if(caseOn){ if(idx!==i){ idx=i; cs.scrollTop=0; setK(i); syncAddress(); } return; }
  openCase(i);
}

/* ================= ЗАГРУЗОЧНЫЙ ЭКРАН (как на десктопе): ждём шрифты и картинки первой страницы, затем плавный выход и старт анимаций ================= */
(function(){
  var L=document.getElementById('loader'), n=document.getElementById('ld-n'), b=document.getElementById('ld-b');
  var first=location.hash==='#about'?'about':'home';
  var need=first==='about'?[document.getElementById('about-photo')]:[].slice.call(document.querySelectorAll('#list .card__img img'));
  need=need.filter(Boolean);
  if(first==='about')loadAbout();
  var t0=performance.now(), MIN=2000, MAX=8000, fonts=false, shown=0, last=t0, done=false;
  fontsReady().then(function(){ fonts=true; });
  function ease(t){ return 1-Math.pow(1-t,2.2); }
  function imgsOk(){ return need.every(function(i){ return i.complete&&i.naturalWidth>0; }); }
  function finish(){
    gateOpen=true; nextAt=performance.now()+650; gateR(); if(L)L.classList.add('is-done'); root.classList.remove('loading');
    setTimeout(function(){ menuIn(); startPage(page); },180);
    setTimeout(function(){ loadAbout(); loadPosters(); },900);
    loaderDone=true; if(pendingCase!==null){ var i=pendingCase; pendingCase=null; setTimeout(function(){ openCase(i); },500); }
  }
  function tick(now){
    if(done)return; var el=now-t0, dt=Math.min(now-last,50)/1000; last=now;
    var ok=(fonts&&imgsOk())||el>MAX, cap=ok?1:.9, target=Math.min(ease(Math.min(el/MIN,1)),cap);
    shown+=(target-shown)*(1-Math.exp(-dt*9)); if(target-shown<.001)shown=target;
    if(n)n.textContent=Math.round(shown*100)+'%'; if(b)b.style.transform='scaleX('+shown+')';
    if(ok&&el>=MIN&&shown>=.999){ done=true; finish(); return; }
    requestAnimationFrame(tick); }
  if(!L){ finish(); return; }
  menu.style.opacity='0';
  requestAnimationFrame(tick);
})();

/* --- старт: какая страница открыта первой, та и запускается; перезагрузка сохраняет страницу --- */
(function(){
  if(location.hash==='#about')setPage('about'); else homeStart();
  if(CASE_HASH.hasOwnProperty(location.hash))openCaseAt(CASE_HASH[location.hash]);
  root.classList.remove('start-about'); root.classList.remove('pre');
  window.addEventListener('hashchange',function(){
    if(CASE_HASH.hasOwnProperty(location.hash)){ openCaseAt(CASE_HASH[location.hash]); return; }
    if(caseOn)closeCase();
    setPage(location.hash==='#about'?'about':'home'); });
})();
})();
