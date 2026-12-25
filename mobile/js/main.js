(function(){
'use strict';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var root=document.documentElement, app=document.getElementById('app');
function post(fr,msg){ try{fr.contentWindow.postMessage(msg,'*');}catch(e){} }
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
function sqStatic(el,r){ var w=el.offsetWidth,h=el.offsetHeight; if(w&&h)el.style.clipPath="path('"+sqPath(w,h,[r,r,r,r])+"')"; }
function sqWatch(el,r){ if(!el)return; sqStatic(el,r); if(window.ResizeObserver)new ResizeObserver(function(){ sqStatic(el,r); }).observe(el); }
function Morph(el,fn){
  var m=0,v=0,t=0,run=false,last=0;
  function draw(){ var w=el.offsetWidth,h=el.offsetHeight; if(w&&h)el.style.clipPath="path('"+fn(m,w,h)+"')"; }
  function step(now){ var dt=Math.min((now-last)/1000,.033); last=now; var W=13, sub=Math.max(1,Math.ceil(dt*1000/4)), hs=dt/sub;
    for(var i=0;i<sub;i++){ v+=(W*W*(t-m)-2*W*v)*hs; m+=v*hs; }
    if(Math.abs(t-m)<.0005&&Math.abs(v)<.005){ m=t; v=0; run=false; draw(); return; }
    draw(); requestAnimationFrame(step); }
  if(window.ResizeObserver)new ResizeObserver(draw).observe(el);
  draw();
  return {set:function(x){ t=x; if(!run){ run=true; last=performance.now(); requestAnimationFrame(step); } }, draw:draw};
}

/* ================= МЕНЮ ================= */
var menu=document.getElementById('menu'), head=document.getElementById('menu-btn');
var menuM=Morph(menu,function(m,w,h){ var r=32; return sqPath(w,58+(h-58)*m,[r,r,r,r]); });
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

/* ================= 3D-ДОМИК (логика загрузки) ================= */
var pixel=document.getElementById('pixel-scene'), pixelLoaded=false;
var pendPixel=false;
function loadPixel(){ if(pixelLoaded)return; if(!gateOpen){ pendPixel=true; return; } pixelLoaded=true; pixel.src='components/room-3d.html?v=20261225b'; }
pixel.addEventListener('load',function(){ post(pixel,{type:'pixel-mode',mode:'day'}); });

/* ================= СТРАНИЦЫ (новая простая обвязка: без переходов) ================= */
var page='home';
function layer(p){ return document.querySelector('.page[data-layer="'+p+'"]'); }
function setPage(p){
  if(p===page)return;
  layer(page).hidden=true; layer(p).hidden=false; page=p; app.dataset.page=p; root.dataset.page=p; window.scrollTo(0,0);
  var lb=document.getElementById('menu-label'); if(lb)lb.textContent=p==='about'?'about':'work';
  [].forEach.call(menu.querySelectorAll('.mlink[data-go]'),function(a){ a.classList.toggle('is-active',a.getAttribute('data-go')===p); });
  if(p==='about')loadPixel();
  try{ history.replaceState(null,'',p==='about'?'#about':location.pathname+location.search); }catch(e){}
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
sqWatch(document.getElementById('avatar-in'),21.82); [].forEach.call(document.querySelectorAll('.about__photo'),function(e){ sqWatch(e,20); });

/* ================= КЕЙС: анимации один в один как в референсе 6g-studio ================= */
var CASES=[
 {k:'ff',t:'FastForest',d:'The main goal was to bring asset acquisition and asset management together in one system. Investors choose the type and number of assets, review the information, make the purchase and keep working with their assets, all without intermediaries.\n\nOn the same platform, they complete tasks aimed at increasing profit and take part in the referral program. We structured these processes to make them easier to track and control.\n\nAs a result, the platform makes the investor journey clearer and reduces the workload on the sales and support teams.',r:['Mobile App','2025','Fintech, Investments']},
 {k:'pg',t:'PolyGate.AI',d:'A platform that brings together work with AI agents on the Polymarket prediction market.\nI designed the user journey, from choosing an agent and setting up its strategy and limits to tracking its actions and results.\n\nMy main goal was to make complex automation easy to understand. I worked out how to show what the agent is doing and why, and where the user can step in. I built the interface around transparency and control, structuring agent status, transaction history, open positions and risks.',r:['Web Platform','2025','Crypto, AI, Prediction markets']}];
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
[].forEach.call(caseEl.querySelectorAll('.nb'),function(e){ sqWatch(e,12); });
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
  if(caseOn)return; caseOn=true; busy=false; idx=i|0; cancelAn(); setMenu(false); setK(idx);
  cs.scrollTop=0; caseEl.classList.add('on'); caseEl.setAttribute('aria-hidden','false'); root.classList.add('lock');
  setK(idx);
  var w=surf.offsetWidth, h=surf.offsetHeight, B=Math.min(w,h)/2;
  var oval="path('"+sqPath(w,h,[B,B,B,B])+"')", sq="path('"+sqPath(w,h,[24,24,24,24])+"')";
  an(cbg,[{opacity:0},{opacity:1}],{duration:450,easing:'ease'});
  /* подложка: «капля» (filters-drop-in .55s) */
  an(surf,[
    {offset:0,opacity:0,filter:'blur(8px)',transform:'scale(.7,.55)',clipPath:oval,easing:EZ_SPRING},
    {offset:.35,opacity:1,easing:EZ_SPRING},
    {offset:.45,filter:'blur(4px)',transform:'scale(1.05,.95)',easing:EZ_SPRING},
    {offset:.7,filter:'blur(1px)',transform:'scale(.985,1.015)',easing:EZ_SPRING},
    {offset:1,filter:'blur(0px)',transform:'none',clipPath:sq}],{duration:550});
  /* содержимое: «пилюля» с размытием (filters-items-in .38s ease-out) */
  an(box,[{filter:'blur(10px)',clipPath:'inset(50% round 180px)'},{filter:'blur(0px)',clipPath:'inset(0px round 18px)'}],{duration:380,easing:'ease-out'});
  /* кнопки вырастают из scale(0), строки поднимаются с шагом 70мс */
  pop(bX,700,380); pop(bPrev,700,440); pop(bNext,700,440);
  var ls=lineSpans(), last=420; ls.forEach(function(s,k){ rise(s,'102%',800,420+k*70); last=420+k*70+800; });
  var rows=[].slice.call(panel.querySelectorAll('.crow'));
  rows.forEach(function(r,k){ [].forEach.call(r.querySelectorAll('.clbl > span, .cv > span'),function(s){ rise(s,'102%',800,420+(ls.length+k)*70); }); });
  last=Math.max(last,420+(ls.length+rows.length)*70+800);
  settle(last+200);
}
function closeCase(){
  if(!caseOn)return; caseOn=false; busy=false; cancelAn(); clearTimeout(settleT); caseEl.setAttribute('aria-hidden','true'); vidSync();
  function fin(){ caseEl.classList.remove('on'); root.classList.remove('lock'); cancelAn(); vidSync(); }
  if(reduce||!surf.animate){ fin(); return; }
  var w=surf.offsetWidth, h=surf.offsetHeight, B=Math.min(w,h)/2;
  var sq="path('"+sqPath(w,h,[24,24,24,24])+"')", mid="path('"+sqPath(w,h,[B*.8,B*.8,B*.8,B*.8])+"')", oval="path('"+sqPath(w,h,[B,B,B,B])+"')";
  an(surf,[
    {offset:0,opacity:1,filter:'blur(0px)',transform:'none',clipPath:sq,easing:EZ_DROP},
    {offset:.65,opacity:1,filter:'blur(2px)',transform:'none',clipPath:mid,easing:EZ_DROP},
    {offset:1,opacity:0,filter:'blur(8px)',transform:'scale(.55,.3)',clipPath:oval}],{duration:300,fill:'forwards'});
  an(box,[{filter:'blur(0px)',clipPath:'inset(0px round 18px)'},{filter:'blur(10px)',clipPath:'inset(50% round 180px)'}],{duration:200,easing:'ease-in',fill:'forwards'});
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
    cancelAn(); busy=false; idx=(idx+dir+N)%N; cs.scrollTop=0; setK(idx);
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



/* ================= SOUND: фоновая музыка + волна на кнопке (как на десктопе) ================= */
(function(){
  var snd=document.getElementById('snd'); if(!snd)return;
  var bars=[].slice.call(snd.querySelectorAll('.mwave i')), audio=new Audio('../shared/audio/track.mp3');
  audio.preload='none'; audio.setAttribute('playsinline','');
  var HA=[2.909,8.727,17.4545,8.727,11.636,5.818], HB=[5.818,5.818,11.636,14.545,5.818,11.636], PER=[.85,1,1.15,.95,1.05,.9], MIN=1.4545;
  var e=0, am=0, tE=0, tA=0, raf=0, last=0;
  function draw(now){ var t=now/1000;
    for(var i=0;i<6;i++){ var osc=.5-.5*Math.cos(t*6.2832/PER[i]+i*1.7), h=MIN+((HA[i]+(HB[i]-HA[i])*osc*am)-MIN)*e; bars[i].style.height=h+'px'; bars[i].style.marginTop=(-h/2)+'px'; } }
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

/* ================= ПОЯВЛЕНИЕ (как на десктопе) ================= */
/* слова заголовка: цветное свечение со сдвигом оттенка -> чёткий текст (референс butter.video) */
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
/* «печать» по символам: сначала скрываем (без вспышки), играем позже; после — возвращаем исходную разметку */
function typeSetup(blocks,o){
  o=o||{}; var items=[], played=false;
  if(reduce)return {play:function(){}};
  blocks.forEach(function(b,bi){
    if(!b)return;
    var w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT,null), nodes=[], n;
    while((n=w.nextNode()))if(n.nodeValue.trim())nodes.push(n);
    var total=nodes.reduce(function(a,t){ return a+t.nodeValue.length; },0), step=o.step?o.step(total):17;
    nodes.forEach(function(t){
      var f=document.createDocumentFragment(), made=[], spans=[];
      t.nodeValue.split('').forEach(function(c){
        var e; if(c===' ')e=document.createTextNode(' '); else { e=document.createElement('span'); e.textContent=c; e.style.opacity='0'; spans.push(e); }
        made.push(e); f.appendChild(e); });
      t.parentNode.replaceChild(f,t); items.push({t:t,made:made,spans:spans,blk:bi,step:step}); }); });
  return {play:function(delay){
    if(played)return; played=true; var base=delay||0, last=0, cnt={};
    items.forEach(function(it){
      var c=cnt[it.blk]||0;
      it.spans.forEach(function(e){ var d=base+it.blk*(o.blk||0)+(c++)*it.step; e.animate([{opacity:0},{opacity:1}],{duration:60,delay:d,easing:'steps(1,jump-start)',fill:'both'}); last=Math.max(last,d+60); });
      cnt[it.blk]=c; });
    setTimeout(function(){ items.forEach(function(it){ var first=it.made[0]; if(!first||!first.parentNode)return; var par=first.parentNode; par.insertBefore(it.t,first); it.made.forEach(function(m){ if(m.parentNode===par)par.removeChild(m); }); }); },last+140); }};
}
function fontsReady(){ return (document.fonts&&document.fonts.ready)||Promise.resolve(); }

/* --- меню: самое первое, сразу и плавно сверху --- */
function menuIn(){ if(!reduce&&menu.animate){ var a=menu.animate([{opacity:0,transform:'translateY(-30px)'},{opacity:1,transform:'translateY(0)'}],{duration:850,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}); a.onfinish=function(){ menu.style.opacity=''; }; } menu.style.opacity=''; }

/* --- Work: заголовок, подпись, карточки --- */
var heroT=document.querySelector('.hero__t'), heroD=document.querySelector('.hero__d');
var homeGateR, homeGate=new Promise(function(r){ homeGateR=r; }), homeBegan=false, homeT0=0;
var heroTyper=typeSetup([heroD],{step:function(){ return 17; }});
revealWords(heroT,{wait:homeGate.then(fontsReady),delay:120});
var cardEls=[].slice.call(document.querySelectorAll('#list .card')), cardState=[];
cardEls.forEach(function(c){
  var im=c.querySelector('.card__img'), caps=[].slice.call(c.querySelectorAll('.cap > span'));
  if(!reduce)im.style.opacity='0';
  cardState.push({el:c,img:im,typer:typeSetup(caps,{step:function(){ return 15; }}),seen:false,played:false}); });
function playCard(st,delay){
  if(st.played)return; st.played=true;
  if(!reduce&&st.img.animate){ var a=st.img.animate([{opacity:0,transform:'translateY(72px)'},{opacity:1,transform:'translateY(0)'}],{duration:1050,delay:delay,easing:'cubic-bezier(.16,.8,.24,1)',fill:'both'}); a.onfinish=function(){ st.img.style.opacity=''; a.cancel(); }; }
  else st.img.style.opacity='';
  st.typer.play(delay+300); }
function flushCards(){
  if(!homeBegan)return; var first=(performance.now()-homeT0)<900, k=0;
  cardState.forEach(function(st){ if(st.seen&&!st.played){ playCard(st,first?520+(k++)*170:0); } }); }
if('IntersectionObserver' in window){
  var cio=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ cardState.forEach(function(st){ if(st.el===e.target)st.seen=true; }); } }); flushCards(); },{threshold:.2});
  cardEls.forEach(function(c){ cio.observe(c); });
} else cardState.forEach(function(st){ st.seen=true; });
var gateOpen=false, pendHome=false, pendAbout=false;
function homeStart(){ if(!gateOpen){ pendHome=true; return; } homeStartNow(); }
function aboutStart(){ if(!gateOpen){ pendAbout=true; return; } aboutStartNow(); }
function homeStartNow(){
  if(homeBegan)return; homeBegan=true; homeT0=performance.now(); homeGateR();
  fontsReady().then(function(){ heroTyper.play(120); flushCards(); setTimeout(flushCards,60); }); }

/* --- About: всё как на десктопе --- */
var aboutBlocks=[].slice.call(document.querySelectorAll('.about .lbl,.about .info,.about .val--stack p,.about .val--cols p,.about .val--links a'));
var aboutTyper=typeSetup(aboutBlocks,{blk:55,step:function(total){ return Math.min(14,Math.max(3,1100/Math.max(total,1))); }});
var aboutGateR, aboutGate=new Promise(function(r){ aboutGateR=r; }), aboutBegan=false;
var aboutTitle=document.querySelector('.about__title'), avatarEl=document.getElementById('avatar');
if(!reduce&&avatarEl)avatarEl.style.opacity='0';
revealWords(aboutTitle,{wait:aboutGate.then(fontsReady),delay:60});
function aboutStartNow(){
  if(aboutBegan)return; aboutBegan=true; aboutGateR();
  fontsReady().then(function(){
    aboutTyper.play(140);
    if(avatarEl){
      if(!reduce&&avatarEl.animate){ var a=avatarEl.animate([{opacity:0,transform:'translateY(56px)'},{opacity:1,transform:'translateY(0)'}],{duration:1100,delay:260,easing:'cubic-bezier(.16,.8,.24,1)',fill:'both'}); a.onfinish=function(){ avatarEl.style.opacity=''; a.cancel(); }; }
      else avatarEl.style.opacity=''; } }); }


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


/* ================= ЗАГРУЗОЧНЫЙ ЭКРАН (как на десктопе): ждём шрифты и картинки первой страницы, затем плавный выход и старт анимаций ================= */
(function(){
  var L=document.getElementById('loader'), n=document.getElementById('ld-n'), b=document.getElementById('ld-b');
  var first=location.hash==='#about'?'about':'home';
  var need=first==='about'?[document.getElementById('about-photo'),document.querySelector('.page--about .bgl')]:[].slice.call(document.querySelectorAll('#list .card__img img')).concat([document.querySelector('.page--home .bgl')]);
  need=need.filter(Boolean);
  var t0=performance.now(), MIN=2000, MAX=8000, fonts=false, shown=0, last=t0, done=false;
  fontsReady().then(function(){ fonts=true; });
  function ease(t){ return 1-Math.pow(1-t,2.2); }
  function imgsOk(){ return need.every(function(i){ return i.complete&&i.naturalWidth>0; }); }
  function finish(){
    gateOpen=true; if(L)L.classList.add('is-done'); root.classList.remove('loading');
    setTimeout(function(){ menuIn(); if(pendHome)homeStartNow(); if(pendAbout)aboutStartNow(); },180);
    /* 3D-комната тяжёлая: грузится только когда открыта страница About (при появлении на экране) */
    if(pendPixel)loadPixel();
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
  root.classList.remove('start-about'); root.classList.remove('pre');
  window.addEventListener('hashchange',function(){ setPage(location.hash==='#about'?'about':'home'); });
})();
})();
