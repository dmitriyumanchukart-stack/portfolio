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
var menuM=Morph(menu,function(m,w,h){ var r=16; return sqPath(w,58+(h-58)*m,[r,r,r,r]); });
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
function loadPixel(){ if(pixelLoaded)return; pixelLoaded=true; pixel.src='components/3d-pixel.html'; }
pixel.addEventListener('load',function(){ post(pixel,{type:'pixel-mode',mode:'day'}); });
window.addEventListener('load',function(){ (window.requestIdleCallback||function(f){setTimeout(f,1500);})(loadPixel,{timeout:3000}); });

/* ================= СТРАНИЦЫ (новая простая обвязка: без переходов) ================= */
var page='home';
function layer(p){ return document.querySelector('.page[data-layer="'+p+'"]'); }
function setPage(p){
  if(p===page)return;
  layer(page).hidden=true; layer(p).hidden=false; page=p; app.dataset.page=p; root.dataset.page=p; window.scrollTo(0,0);
  var lb=document.getElementById('menu-label'); if(lb)lb.textContent=p==='about'?'about':'work';
  [].forEach.call(menu.querySelectorAll('.mlink[data-go]'),function(a){ a.classList.toggle('is-active',a.getAttribute('data-go')===p); });
  if(p==='about')loadPixel();
}
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href="#"]'); if(!a)return;
  e.preventDefault();
  var go=a.getAttribute('data-go'), cs=a.getAttribute('data-case');
  if(menu.contains(a))setMenu(false);
  if(go)setPage(go);
  if(cs!==null)openCase(+cs);
});
[].forEach.call(document.querySelectorAll('.card__img'),function(e){ sqWatch(e,20); });
sqWatch(document.getElementById('about-photo'),24);

/* ================= КЕЙС: анимации один в один как в референсе 6g-studio ================= */
var caseEl=document.getElementById('case'), panel=document.getElementById('case-panel'), surf=document.getElementById('case-surf'), box=document.getElementById('case-box'),
    cbg=document.getElementById('case-bg'), cs=document.getElementById('case-s'), ph=document.getElementById('case-ph'),
    bPrev=document.getElementById('case-prev'), bX=document.getElementById('case-x'), bNext=document.getElementById('case-next');
var caseOn=false, busy=false, idx=0, N=3, anims=[];
var EZ_OUT='cubic-bezier(.16,1,.3,1)', EZ_IN='cubic-bezier(.55,0,.85,.3)', EZ_SPRING='cubic-bezier(.34,1.56,.64,1)', EZ_DROP='cubic-bezier(.36,0,.66,-.3)';
function an(el,kf,opt){ if(!el||!el.animate||reduce)return null; var a=el.animate(kf,opt); anims.push(a); return a; }
function cancelAn(){ anims.forEach(function(a){ try{a.cancel();}catch(e){} }); anims=[]; }
/* описание режется на строки (каждая строка в своей маске) */
function lineUp(){
  var d=document.getElementById('case-d'); if(!d)return; if(!d.dataset.t)d.dataset.t=d.textContent.trim().replace(/\s+/g,' ');
  var words=d.dataset.t.split(' '); d.textContent='';
  var pr=words.map(function(w,i){ var s=document.createElement('span'); s.textContent=w+(i<words.length-1?' ':''); d.appendChild(s); return s; });
  var lines=[], top=-Infinity;
  pr.forEach(function(s,i){ var t=s.offsetTop; if(!lines.length||t>top+1)lines.push([]); top=Math.max(top,t); lines[lines.length-1].push(words[i]); });
  d.textContent='';
  lines.forEach(function(l){ var o=document.createElement('span'); o.className='ln'; var i=document.createElement('span'); i.textContent=l.join(' '); o.appendChild(i); d.appendChild(o); });
}
lineUp(); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(lineUp);
var luT=0; window.addEventListener('resize',function(){ clearTimeout(luT); luT=setTimeout(lineUp,80); });
function lineSpans(){ return [].slice.call(panel.querySelectorAll('.ln > span')); }
function titleSpans(){ return [].slice.call(panel.querySelectorAll('.case__t .ln > span')); }
function valSpans(){ return [].slice.call(panel.querySelectorAll('.cv > span')); }
function rise(el,from,dur,delay){ return an(el,[{transform:'translateY('+from+')'},{transform:'none'}],{duration:dur,delay:delay,easing:EZ_OUT,fill:'backwards'}); }
function pop(el,dur,delay){ return an(el,[{transform:'scale(0)'},{transform:'none'}],{duration:dur,delay:delay,easing:EZ_OUT,fill:'backwards'}); }
sqWatch(surf,24); sqWatch(box,24); [].forEach.call(caseEl.querySelectorAll('.ph,.pv'),function(e){ sqWatch(e,16); });
/* кейс №1 — FastForest: свой заголовок и видео; остальные кейсы без изменений */
var ffv=document.getElementById('ffv');
function vidSync(){ if(!ffv)return; var on=caseOn&&caseEl.getAttribute('data-k')==='ff';
  if(on&&!reduce){ try{ ffv.currentTime=0; }catch(e){} var p=ffv.play(); if(p&&p.catch)p.catch(function(){}); } else { try{ ffv.pause(); }catch(e){} } }
function setK(i){ var ff=(i===0), t=panel.querySelector('.case__t .ln > span'), name=ff?'FastForest':'PolyGate.AI';
  caseEl.setAttribute('data-k',ff?'ff':'pg'); if(t)t.textContent=name; panel.setAttribute('aria-label',name); vidSync(); } [].forEach.call(caseEl.querySelectorAll('.nb'),function(e){ sqWatch(e,12); });
function openCase(i){
  if(caseOn)return; caseOn=true; busy=false; idx=i|0; cancelAn(); setMenu(false); setK(idx);
  lineUp(); cs.scrollTop=0; caseEl.classList.add('on'); caseEl.setAttribute('aria-hidden','false'); root.classList.add('lock');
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
  var ls=lineSpans(); ls.forEach(function(s,k){ rise(s,'102%',800,420+k*70); });
  [].forEach.call(panel.querySelectorAll('.crow'),function(r,k){ [].forEach.call(r.querySelectorAll('.clbl > span, .cv > span'),function(s){ rise(s,'102%',800,420+(ls.length+k)*70); }); });
}
function closeCase(){
  if(!caseOn)return; caseOn=false; busy=false; cancelAn(); caseEl.setAttribute('aria-hidden','true');
  function fin(){ caseEl.classList.remove('on'); root.classList.remove('lock'); cancelAn(); if(ffv){ try{ ffv.pause(); }catch(e){} } }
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
    an(ph,[{opacity:0},{opacity:1}],{duration:620,easing:EZ_OUT,fill:'backwards'});
    ts.forEach(function(s,k){ rise(s,'110%',620,k*40); });
    rest.forEach(function(s,k){ rise(s,'102%',620,60+k*40); });
  }
  if(first)first.onfinish=swap; else { swap(); }
}
bX.addEventListener('click',closeCase);
bPrev.addEventListener('click',function(){ stepCase(-1); });
bNext.addEventListener('click',function(){ stepCase(1); });
cbg.addEventListener('click',closeCase);

})();
