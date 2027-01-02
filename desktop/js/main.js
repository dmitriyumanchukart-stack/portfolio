(function(){
'use strict';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var app=document.getElementById('app');
var left=document.getElementById('left');
var right=document.getElementById('right');
/* ===== Corner smoothing 60% как в Figma (iOS-squircle), алгоритм figma-squircle ===== */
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
sqWatch(document.querySelector('.pixel'),19); 
[].forEach.call(document.querySelectorAll('.cb'),function(e){ sqWatch(e,24); });
[].forEach.call(document.querySelectorAll('.cx'),function(e){ sqWatch(e,14); });

/* лёгкий шум поверх градиента: ломает полосы (banding) на плавных переходах */
(function(){
  var c=document.createElement('canvas'); c.width=c.height=128; var x=c.getContext('2d'), im=x.createImageData(128,128);
  for(var i=0;i<im.data.length;i+=4){ im.data[i]=im.data[i+1]=im.data[i+2]=0; im.data[i+3]=Math.floor(Math.random()*4); }
  x.putImageData(im,0,0);
  var n=document.getElementById('noise'); if(n)n.style.backgroundImage='url('+c.toDataURL()+')';
})();

/* ================= SOUND ON: фоновая музыка + волна ================= */
I18N.apply();   // сохранённый русский — до того, как анимации разберут текст на буквы
if(window.SITE_HASH==='#about')document.title=I18N.t('about')+' - Dmitry Umanchuk';
var snd=document.getElementById('snd');
var audio=new Audio('../shared/audio/track.mp3'); audio.preload='auto';
var paintSnd=(function(){
  var sT=snd.querySelector('.snd__t'), bars=[].slice.call(snd.querySelectorAll('.snd__w i'));
  var HA=[2.909,8.727,17.4545,8.727,11.636,5.818], HB=[5.818,5.818,11.636,14.545,5.818,11.636], PER=[.85,1,1.15,.95,1.05,.9], MIN=1.4545;
  var e=0, am=0, tE=0, tA=0, raf=0, last=0;
  function draw(now){ var t=now/1000;
    for(var i=0;i<6;i++){ var osc=.5-.5*Math.cos(t*6.2832/PER[i]+i*1.7), h=MIN+((HA[i]+(HB[i]-HA[i])*osc*am)-MIN)*e; bars[i].style.height=h+'px'; bars[i].style.marginTop=(-h/2)+'px'; } }
  function frame(now){ var dt=Math.min((now-last)/1000,.05)||.016; last=now;
    e+=(tE-e)*(1-Math.exp(-dt*5)); am+=(tA-am)*(1-Math.exp(-dt*5));
    if(Math.abs(tE-e)<.002)e=tE; if(Math.abs(tA-am)<.002)am=tA;
    draw(now); raf=(e!==tE||am!==tA||tA>0)?requestAnimationFrame(frame):0; }
  function kick(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(frame); } }
  draw(performance.now());
  return function(){
    var playing=!audio.paused&&!audio.ended;
    var m=playing?'play':'off';
    snd.dataset.s=m; sT.textContent=I18N.t(m==='off'?'sndOff':'sndOn'); snd.setAttribute('aria-pressed',playing?'true':'false');
    left.classList.toggle('is-playing',playing);
    tE=m==='off'?0:1; tA=m==='play'?1:0; if(reduce){ e=tE; am=0; draw(performance.now()); return; } kick();
  };
})();
['playing','pause','ended'].forEach(function(ev){ audio.addEventListener(ev,paintSnd); });
snd.querySelector('.snd__t').textContent=I18N.t('sndOff');
snd.addEventListener('click',function(){ if(audio.paused||audio.ended)audio.play().catch(function(){}); else audio.pause(); });
document.addEventListener('keydown',function(e){ if(e.code==='Space'&&e.target===document.body){ e.preventDefault(); snd.click(); } });

/* ================= СТРАНИЦЫ: кроссфейд home <-> about ================= */
var carousel=document.getElementById('carousel');
var aboutFr=document.getElementById('about-column');
var page='home', PAGES=['home','about'];
function layers(p,side){ return [].slice.call(document.querySelectorAll('#'+side+' .layer[data-layer="'+p+'"]')); }
function post(fr,msg){ try{fr.contentWindow.postMessage(msg,'*');}catch(e){} }
window.addEventListener('message',function(e){ if(e.source===aboutFr.contentWindow&&e.data&&e.data.type==='about-ready'){ window.__aboutReady=true; if(page==='about')post(aboutFr,{type:'about-visible',v:true}); } });
/* интро карусели: если первой открыта About — проигрываем при первом показе главной */
window.__carIntro=function(){ if(!window.__carIntroPending)return; if(!window.__cs||!window.__cs.ready){ setTimeout(window.__carIntro,120); return; } window.__carIntroPending=false; setTimeout(function(){ post(carousel,{type:'intro-start'}); },180); };

/* после перехода ссылка под курсором не должна снова проигрывать hover-анимацию:
   блокируем её до тех пор, пока курсор не уйдёт, затем наведение работает как обычно */
var px=-1, py=-1;
window.addEventListener('pointermove',function(e){ px=e.clientX; py=e.clientY; },{passive:true});
document.addEventListener('pointerdown',function(e){ px=e.clientX; py=e.clientY; },{capture:true,passive:true});
function lockUnderPointer(){
  if(px<0)return;
  var el=document.elementFromPoint(px,py), a=el&&el.closest&&el.closest('.tick-link'); if(!a)return;
  a.classList.add('is-locked');
  a.addEventListener('pointerleave',function(){ a.classList.remove('is-locked'); },{once:true});
}
var LEFT_OUT=200;   // левая: старый контент гаснет (мс), остаётся пустой блок, затем плавно появляется новый (.32 с, в CSS)
function show(p,side){ layers(p,side).forEach(function(l){ l.hidden=false; void l.offsetWidth; l.classList.add('is-on'); }); }
function hide(p,side){ layers(p,side).forEach(function(l){ l.classList.remove('is-on'); l.hidden=true; }); }
function swapSide(side,p,old){ hide(old,side); show(p,side); }
/* название вкладки и адрес: Work / About / открытый кейс */
var BRAND=' - Dmitry Umanchuk', HOME_TITLE='Dmitry Umanchuk - Portfolio', SLUGS=['fastforest','polygate','norven'];
/* название вкладки открытого кейса: первое предложение его описания */
/* вкладка открытого кейса: название - коротко о нём | имя; порядок как у кейсов */
var CASE_NAMES=['FastForest','PolyGate.AI','Norven'];
var CASE_TITLES={en:['Asset acquisition and management platform', 'AI agents platform for Polymarket', 'Finance tracker with an AI assistant'],
  ru:['Платформа управления активами','Платформа ИИ-агентов для Polymarket','Учёт финансов с ИИ-помощником']};
function caseTitle(i){ return CASE_NAMES[i]+' - '+CASE_TITLES[I18N.lang==='ru'?'ru':'en'][i]+' | Dmitry Umanchuk'; }
function syncAddress(){
  var hash=modalOpen?'#'+SLUGS[caseIdx]:(page==='about'?'#about':'');
  document.title=modalOpen?caseTitle(caseIdx):(page==='about'?I18N.t('about')+BRAND:HOME_TITLE);
  try{ history.replaceState(null,'',location.protocol==='file:'?(hash||location.pathname+location.search):window.SITE_ROOT+hash.slice(1)+location.search); }catch(e){}
}
/* картинки кейсов грузятся после первого экрана (или сразу, если кейс открыли раньше) */
var mediaLoaded=false;
function loadCaseMedia(){
  if(mediaLoaded)return; mediaLoaded=true;
  [].forEach.call(document.querySelectorAll('#modal-sw img[data-src]'),function(im){ im.src=im.getAttribute('data-src'); im.removeAttribute('data-src'); });
  [].forEach.call(document.querySelectorAll('#modal-sw video[data-poster]'),function(v){ v.poster=v.getAttribute('data-poster'); v.removeAttribute('data-poster'); v.preload='metadata'; });
}
function whenLoaderDone(fn){
  var L=document.getElementById('loader');
  if(!L||L.classList.contains('is-done')){ fn(); return; }
  if(!window.MutationObserver){ setTimeout(fn,9500); return; }
  new MutationObserver(function(m,o){ if(L.classList.contains('is-done')){ o.disconnect(); fn(); } }).observe(L,{attributes:true,attributeFilter:['class']});
}
whenLoaderDone(function(){ setTimeout(loadCaseMedia,600); });
window.__openCaseAt=function(i){
  whenLoaderDone(function(){ setTimeout(function(){
    if(page!=='home')setPage('home');
    if(modalOpen){ if(caseIdx!==i){ caseIdx=i; applyCase(i); syncAddress(); } return; }
    caseIdx=i; applyCase(i); openModal();
  },250); });
};
window.__closeCase=function(){ if(modalOpen)closeModal(); };
/* после смены темы в скрытом блоке карточек может остаться старый кадр (зависит от браузера):
   держим блок прозрачным, пока он не нарисует себя заново и не сообщит об этом */
function unveil(fr){ clearTimeout(fr.__veil); fr.style.opacity=''; fr.style.transition=''; fr.__stale=false; }
function veil(fr){ if(!fr.__stale)return false; clearTimeout(fr.__veil); fr.style.transition='none'; fr.style.opacity='0'; fr.__veil=setTimeout(function(){ unveil(fr); },400); return true; }
window.addEventListener('message',function(e){ if(!e.data||e.data.type!=='painted')return; [carousel,aboutFr].forEach(function(fr){ if(e.source===fr.contentWindow&&fr.style.opacity==='0')unveil(fr); }); });
function setPage(p){
  if(p===page)return;
  if(window.__introCancel)window.__introCancel();
  var old=page; page=p; app.dataset.page=p;
  syncAddress();
  try{ if(document.activeElement&&document.activeElement.blur)document.activeElement.blur(); window.focus(); }catch(e){}   // фокус — из iframe в страницу, чтобы работали Esc и стрелки
  if(p!=='home')post(carousel,{type:'carousel-visible',v:false});
  post(aboutFr,{type:'about-visible',v:p==='about',paint:p==='about'&&veil(aboutFr)});
  [].forEach.call(document.querySelectorAll('#right .nav .tick-link'),function(a){ a.classList.toggle('is-active',a.getAttribute('data-go')===p); });
  if(scrollers[p])scrollers[p].reset();
  if(p==='home')setTone(homeTone.l,homeTone.r); else if(p==='about')setTone('dark','dark');
  swapSide('right',p,old);
  if(caseTone[p])caseTone[p](0,true);                                   // правая — сразу
  lockUnderPointer();
  if(p==='home'){ post(carousel,{type:'carousel-visible',v:true,paint:veil(carousel)}); if(window.__carIntro)window.__carIntro(); }
  clearTimeout(leftT);
  PAGES.forEach(function(q){ layers(q,'left').forEach(function(l){ l.classList.remove('is-on'); }); });   // контент слева гаснет
  leftT=setTimeout(function(){
    PAGES.forEach(function(q){ if(q!==p)layers(q,'left').forEach(function(l){ l.hidden=true; }); });
    show(p,'left');                                          // голый блок → новый контент плавно появляется
  },LEFT_OUT);
}
var leftT=0;
window.__setPage=setPage; window.__getPage=function(){ return page; };
window.addEventListener('load',function(){ post(carousel,{type:'tone-request'}); });
/* цвет навигации подстраивается под фон под ним: светлый текст на тёмном, тёмный на светлом */
var homeTone={l:'dark',r:'dark'}, scrollers={}, caseTone={};
function setTone(l,r){ if(right.dataset.nl!==l)right.dataset.nl=l; if(right.dataset.nr!==r)right.dataset.nr=r; }
window.addEventListener('message',function(e){
  if(e.source!==carousel.contentWindow)return; var d=e.data; if(!d)return;
  if(d.type==='nav-tone'){ homeTone={l:d.l,r:d.r}; if(page==='home')setTone(d.l,d.r); }
  if(d.type==='open-case'&&page==='home'&&typeof d.index==='number'){ caseIdx=Math.max(0,Math.min(d.index,CASE_N-1)); applyCase(caseIdx); openModal(); }
});
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('[data-go]'); if(!a)return;
  e.preventDefault(); setPage(a.getAttribute('data-go'));
});
document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[href="#"]'); if(a)e.preventDefault(); });

document.addEventListener('visibilitychange',function(){ if(page==='home')post(carousel,{type:'carousel-visible',v:!document.hidden}); });

/* ================= ПЕРЕКЛЮЧАТЕЛЬ СВЕТА (пружина как у старого Day/Night) ================= */
var tg=document.getElementById('ptoggle');
(function(){
  var ind=tg.querySelector('.ptoggle__ind');
  var buttons=[].slice.call(tg.querySelectorAll('.ptoggle__btn'));
  function apply(mode){ app.dataset.lang=mode; if(mode!==I18N.lang)I18N.swap(mode,switched); }
  function switched(){
    paintSnd(); syncAddress();
    [carousel,aboutFr].forEach(function(f){ if(f!==(page==='about'?aboutFr:carousel))f.__stale=true; post(f,{type:'lang',lang:I18N.lang}); });
  }
  var spring=function(x,v,t,k,c,dt){ v+=((t-x)*k-v*c)*dt; return [x+v*dt,v]; };
  var S={l:0,lv:0,r:0,rv:0,sc:1,scv:0,sy:1,syv:0};
  var tgtL=0,tgtR=0,pressed=false,raf=0,lastT=0,goingRight=true,inited=false;
  var PS=.955, PQ=.9, PE=3.5;
  function draw(){
    var lo=1.6,hi=tg.offsetWidth-1.6;
    var l=Math.min(Math.max(S.l,lo),hi), r=Math.min(Math.max(S.r,lo),hi);
    ind.style.width=Math.max(r-l,0)+'px';
    ind.style.transform='translateX('+l+'px) scaleY('+S.sy+')';
    tg.style.transform='scale('+S.sc+')';
  }
  function settle(){
    S.l=tgtL-(pressed?PE:0); S.r=tgtR+(pressed?PE:0); S.lv=S.rv=S.scv=S.syv=0; S.sc=pressed?PS:1; S.sy=pressed?PQ:1; draw();
  }
  function frame(now){
    var dt=Math.min((now-(lastT||now))/1000,.032); lastT=now;
    var steps=4,h=dt/steps;
    for(var i=0;i<steps;i++){
      var kL=goingRight?150:380,cL=goingRight?20:25,kR=goingRight?380:150,cR=goingRight?25:20;
      var a=spring(S.l,S.lv,tgtL-(pressed?PE:0),kL,cL,h); S.l=a[0];S.lv=a[1];
      a=spring(S.r,S.rv,tgtR+(pressed?PE:0),kR,cR,h); S.r=a[0];S.rv=a[1];
      a=spring(S.sc,S.scv,pressed?PS:1,300,15,h); S.sc=a[0];S.scv=a[1];
      a=spring(S.sy,S.syv,pressed?PQ:1,300,15,h); S.sy=a[0];S.syv=a[1];
    }
    draw();
    var still=Math.abs(S.l-(tgtL-(pressed?PE:0)))<.05&&Math.abs(S.r-(tgtR+(pressed?PE:0)))<.05&&Math.abs(S.lv)<.5&&Math.abs(S.rv)<.5
      &&Math.abs(S.sc-(pressed?PS:1))<.0005&&Math.abs(S.scv)<.01&&Math.abs(S.sy-(pressed?PQ:1))<.0005&&Math.abs(S.syv)<.01;
    if(still){raf=0;lastT=0;settle();} else raf=requestAnimationFrame(frame);
  }
  function kick(){ if(reduce){settle();return;} if(!raf){lastT=0;raf=requestAnimationFrame(frame);} }
  function place(btn,animate){
    var nl=btn.offsetLeft, nr=btn.offsetLeft+btn.offsetWidth;
    goingRight=nl>=tgtL; tgtL=nl; tgtR=nr;
    if(!animate||!inited){inited=true;settle();} else kick();
  }
  function select(btn,animate){
    buttons.forEach(function(b){ var on=b===btn; b.classList.toggle('is-active',on); b.setAttribute('aria-pressed',String(on)); });
    place(btn,animate!==false); apply(btn.getAttribute('data-mode'));
  }
  function press(on){ if(pressed===on)return; pressed=on; kick(); }
  tg.addEventListener('pointerdown',function(){press(true);});
  ['pointerup','pointercancel','pointerleave'].forEach(function(ev){tg.addEventListener(ev,function(){press(false);});});
  window.addEventListener('blur',function(){press(false);});
  buttons.forEach(function(b){b.addEventListener('click',function(){select(b);});});
  function init(){ var b=tg.querySelector('[data-mode="'+I18N.lang+'"]')||buttons[0]; if(tg.offsetWidth)select(b,false); }
  window.__ptoggleInit=init;
  init();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(init);
  window.addEventListener('resize',init);
})();
/* ================= СКРОЛЛ правого блока (About и страницы кейсов): мягкая инерция ================= */
function Scroller(view,inner,onMove){
  var sY=0,tY=0,raf=0,last=0,maxY=0,lerpNow=.3,lastF=0;
  function measure(){ maxY=Math.max(0,inner.offsetHeight-view.clientHeight); tY=Math.min(Math.max(tY,0),maxY); sY=Math.min(sY,maxY); }
  function apply(){ var dp=window.devicePixelRatio||1; inner.style.transform='translate3d(0,'+(-Math.round(sY*dp)/dp).toFixed(3)+'px,0)'; if(onMove)onMove(sY); }
  function frame(now){
    raf=0; lastF=performance.now();
    var dt=Math.min((now-(last||now))/16.667,3); last=now;
    sY+=(tY-sY)*(1-Math.pow(1-lerpNow,dt));
    if(Math.abs(tY-sY)<.05){ sY=tY; last=0; apply(); return; }
    apply(); raf=requestAnimationFrame(frame);
  }
  return {view:view,
    by:function(d,mouse){ measure(); tY=Math.min(Math.max(tY+d,0),maxY); lerpNow=mouse?.18:.3;
      if(reduce){ sY=tY; apply(); return; } if(raf&&performance.now()-lastF>250){ cancelAnimationFrame(raf); raf=0; }
      if(!raf){ last=0; lastF=performance.now(); raf=requestAnimationFrame(frame); } },
    reset:function(){ sY=tY=0; apply(); },
    y:function(){ return sY; },
    refresh:function(){ measure(); apply(); }};
}

/* ================= МОДАЛКА КЕЙСА ================= */
var modal=document.getElementById('modal'), modalOpen=false, modalBusy=false, modalAnims=[], caseIdx=0, CASE_N=3, MODAL_CASES=[];
var EZ_OUT='cubic-bezier(.16,1,.3,1)', EZ_OUT_IN='cubic-bezier(.55,0,.85,.3)', EZ_SPRING='cubic-bezier(.34,1.56,.64,1)';
var $m=function(s){ return modal.querySelector(s); };
function manim(el,kf,opt){ if(!el||!el.animate||reduce)return null; var a=el.animate(kf,opt); modalAnims.push(a); return a; }
function cancelModalAnims(){ modalAnims.forEach(function(a){ try{ a.cancel(); }catch(e){} }); modalAnims=[]; }
/* очередь появления: название → абзацы описания по одному → значения Category/Year/Industry */
var TXT_LINE=70, TXT_VAL=40;
/* описание режется на строки по фактическим переносам; повторный вызов пересобирает их под новую ширину */
function lineUp(){
  [].forEach.call(modal.querySelectorAll('.modal__pp'),function(p){
    var lines=[];
    (p._t||(p._t=p.textContent)).split('\n').forEach(function(part){
      var top=-1e9; p.textContent='';
      var spans=part.split(/[ \t]+/).map(function(w){ var s=document.createElement('span'); s.textContent=w+' '; p.appendChild(s); return s; });
      spans.forEach(function(s){ var y=s.offsetTop; if(y>top+1){ lines.push(''); top=y; } lines[lines.length-1]+=s.textContent; }); });
    p.textContent=''; lines.forEach(function(l){ var s=document.createElement('span'); s.className='modal__ln'; s.textContent=l.replace(/\s+$/,''); p.appendChild(s); }); });
}
function txtItems(){ var l=$m('.modal__l'); return [l.querySelector('.modal__t')].concat([].slice.call(l.querySelectorAll('.modal__ln')),[].slice.call(l.querySelectorAll('.modal__v'))); }
/* очередь: заголовок, строки описания, затем значения внизу */
function txtOrder(line){ var n=$m('.modal__l').querySelectorAll('.modal__ln').length;
  return function(i){ return i<=n ? i*line : (n+1)*line+(i-n-1)*TXT_VAL; }; }
function txtTime(line){ return txtOrder(line)(txtItems().length); }
function txtIn(delay,dur,line){ var at=txtOrder(line||TXT_LINE); txtItems().forEach(function(el,i){ var h=el.offsetHeight+4;
  manim(el,[{transform:'translateY('+h+'px)',clipPath:'inset(-4px -8px '+h+'px -8px)'},{transform:'none',clipPath:'inset(-4px -8px -4px -8px)'}],{duration:dur,delay:delay+at(i),easing:EZ_OUT,fill:'backwards'}); }); }
/* step>0 — уход по очереди (переключение кейсов); возвращает общую длительность */
function txtOut(dur,step){ var total=dur;
  txtItems().forEach(function(el,i){ var h=el.offsetHeight+4, d=(step||0)*Math.min(i,6); total=Math.max(total,dur+d);
    if(el.getAnimations)el.getAnimations().forEach(function(a){ try{ a.cancel(); }catch(e){} });
    manim(el,[{transform:'none',clipPath:'inset(-4px -8px -4px -8px)'},{transform:'translateY(-'+h+'px)',clipPath:'inset('+h+'px -8px -4px -8px)'}],{duration:dur,delay:d,easing:EZ_OUT_IN,fill:'forwards'}); });
  return total; }
function imgsSoft(delay){ [].forEach.call(document.querySelectorAll('#modal-sw .cg[data-g="'+modal.getAttribute('data-case')+'"] .pgb img, #modal-sw .cg[data-g="'+modal.getAttribute('data-case')+'"] .pgb video'),function(im){ manim(im,[{filter:'blur(13px)'},{filter:'blur(0px)'}],{duration:600,delay:delay,easing:'ease-out',fill:'backwards'}); }); }
/* тексты кейсов (макеты FastForest 1475:20613, PolyGate.AI 1829:9378); абзацы разделены пустой строкой */
MODAL_CASES=[
 {t:'FastForest',
  d:'A platform for acquiring and managing assets. The main goal was to bring asset acquisition and asset management together in one system. Investors choose the type and number of assets, review the information, make the purchase and keep working with their assets, all without intermediaries\n\nOn the same platform, they complete tasks aimed at increasing profit and take part in the referral program. We structured these processes to make them easier to track and control\n\nAs a result, the platform makes the investor journey clearer and reduces the workload on the sales and support teams',
  v:['Mobile App','2026','Fintech, Investments']},
 {t:'PolyGate.AI',
  d:'A platform that brings together work with AI agents on the Polymarket prediction market\n\nI designed the user journey, from choosing an agent and setting up its strategy and limits to tracking its actions and results.\nMy main goal was to make complex automation easy to understand. I worked out how to show what the agent is doing and why, and where the user can step in. I built the interface around transparency and control, structuring agent status, transaction history, open positions and risks',
  v:['Web platform','2026','Crypto,AI, Prediction markets']},
 {t:'norven',
  d:'A finance tracking app that turns daily bookkeeping into a quick conversation with an AI assistant. I built the user flow around simplicity: people tell the agent about a purchase, check the record it creates, and see their budget update, all without filling out long forms\n\nIn the same app, I brought together account management, spending analytics, and financial goals. I structured these processes to make them easier to track and control\n\nAs a result, my design makes personal finances clearer and takes the routine of sorting and organizing data off the user',
  v:['Mobile App','2025','AI Agent, Personal Finance']}];
function applyCase(i){ i=((i%CASE_N)+CASE_N)%CASE_N; var c=MODAL_CASES[i], l=$m('.modal__l'), v=l.querySelectorAll('.modal__v');
  l.querySelector('.modal__t').textContent=c.t; var d=l.querySelector('.modal__d'); d.textContent=''; (I18N.lang==='ru'?I18N.cases[i]:c.d).split(/\n\s*\n/).forEach(function(t){ var sp=document.createElement('span'); sp.className='modal__pp'; sp.textContent=t; d.appendChild(sp); });
  [].forEach.call(v,function(e,k){ e.textContent=c.v[k]; }); $m('.modal__panel').setAttribute('aria-label',c.t);
  modal.setAttribute('data-case',String(i));
  vids.forEach(function(x){ try{ x.currentTime=0; }catch(e){} });
  vidSync(); }
/* видео в галереях: играют только пока модалка открыта, кейс активен и ролик виден в окне прокрутки */
var vids=[].slice.call(document.querySelectorAll('#modal-sw video'));
function vidSync(){
  var cur=modal.getAttribute('data-case');
  vids.forEach(function(v){ var g=v.closest('.cg'), mine=g&&g.getAttribute('data-g')===cur;
    var want=modalOpen&&mine&&v._vis!==false&&!reduce;
    if(want){ if(v.paused){ var p=v.play(); if(p&&p.catch)p.catch(function(){}); } } else if(!v.paused){ try{ v.pause(); }catch(e){} } }); }
/* страховка: после анимаций убираем всё, что могло «зависнуть» (текст и картинки всегда в конечном состоянии) */
var settleT=0;
function modalSettle(ms){ clearTimeout(settleT); settleT=setTimeout(function(){
  if(!modalOpen||modalBusy)return;
  txtItems().forEach(function(el){ el.getAnimations().forEach(function(a){ try{ a.cancel(); }catch(e){} }); el.style.visibility='visible'; void el.offsetHeight; el.style.visibility=''; });
  [].forEach.call(modal.querySelectorAll('.pgb img,.pgb video'),function(el){ el.getAnimations().forEach(function(a){ try{ a.cancel(); }catch(e){} }); });
},ms); }

/* ---------- искажение картинок при скролле (WebGL2): пока идёт скролл, DOM-картинки заменяются на canvas ---------- */
var fx={tried:false,ok:false,shown:false,items:[],V:0,last:0,raf:0,prevY:0}, modalR=null;
function fxInit(){
  if(fx.broken)return false; if(fx.tried)return fx.ok; fx.tried=true;
  try{
    var cv=document.getElementById('modal-fx'), gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true}); if(!gl)return false;
    function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)); return o; }
    var VS='#version 300 es\nin vec2 aP;uniform vec4 uR;uniform vec2 uView;uniform float uK;uniform float uS;out vec2 vUv;out vec2 vPx;'+
      'void main(){vec2 p=uR.xy+aP*uR.zw;float yn=p.y/uView.y;float b=1.-pow(2.*yn-1.-.25*uS,2.);float sc=1.+uK*b;float cx=uView.x*.5;p.x=cx+(p.x-cx)*sc;'+
      'gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);vUv=aP;vPx=aP*uR.zw;}';
    var FS='#version 300 es\nprecision highp float;in vec2 vUv;in vec2 vPx;uniform sampler2D uT;uniform vec4 uUV;uniform vec2 uSz;uniform float uRad;out vec4 o;'+
      'void main(){vec2 q=abs(vPx-uSz*.5)-(uSz*.5-uRad);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uRad;float a=clamp(.5-d,0.,1.);o=texture(uT,uUV.xy+vUv*uUV.zw)*a;}';
    var pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    var N=24, vs=[], ix=[], j, i0;
    for(j=0;j<=N;j++){ vs.push(0,j/N,1,j/N); }
    for(j=0;j<N;j++){ i0=j*2; ix.push(i0,i0+1,i0+2,i0+1,i0+3,i0+2); }
    var vao=gl.createVertexArray(); gl.bindVertexArray(vao);
    var vb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vs),gl.STATIC_DRAW);
    var loc=gl.getAttribLocation(pr,'aP'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    var ib=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
    var U={}; ['uR','uView','uK','uS','uT','uUV','uSz','uRad'].forEach(function(n){ U[n]=gl.getUniformLocation(pr,n); });
    gl.uniform1i(U.uT,0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    fx.gl=gl; fx.U=U; fx.cv=cv; fx.nIdx=ix.length;
    fx.items=[].map.call(document.querySelectorAll('#modal-sw .pgb img, #modal-sw .pgb video'),function(el){
      var vid=el.tagName==='VIDEO', it={im:el,box:el.parentElement,tex:null,vid:vid};
      function up(){ if(it.tex||vid||!el.naturalWidth)return; var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); it.tex=t; }
      it.up=up; if(!vid){ if(el.complete)up(); else el.addEventListener('load',up); } return it; });
    cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); fxOff(); });
    fx.ok=true;
  }catch(e){ fx.ok=false; if(window.console)console.warn('modal fx off',e); }
  return fx.ok;
}
function fxOff(){ fx.ok=false; fx.broken=true; fxSet(false); }
function fxDraw(v){
  var gl=fx.gl, cv=fx.cv, W=modalR.clientWidth, H=modalR.clientHeight, s=uiS(), dpr=Math.min((window.devicePixelRatio||1)*s,2.5);
  if(gl.isContextLost())throw new Error('context lost');
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  gl.viewport(0,0,cv.width,cv.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
  var rr=modalR.getBoundingClientRect(), A=.045;
  gl.uniform2f(fx.U.uView,W,H); gl.uniform1f(fx.U.uK,Math.abs(v)*A); gl.uniform1f(fx.U.uS,v<0?-1:1); gl.uniform1f(fx.U.uRad,32);
  fx.items.forEach(function(it){
    var rc=it.box.getBoundingClientRect(), x=(rc.left-rr.left)/s, y=(rc.top-rr.top)/s, w=rc.width/s, h=rc.height/s, drawn=false;
    if(w>1&&h>1&&y<=H+4&&y+h>=-4){
      var el=it.im, nw=it.vid?el.videoWidth:el.naturalWidth, nh=it.vid?el.videoHeight:el.naturalHeight;
      if(it.vid){
        if(el.readyState>=2&&nw){ if(!it.tex){ it.tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,it.tex);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); }
          gl.bindTexture(gl.TEXTURE_2D,it.tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el); }
        else it.tex=it.tex&&nw?it.tex:null; // нет кадра — оставляем настоящее видео в DOM
        if(!(el.readyState>=2&&nw))nw=0;
      } else if(!it.tex)it.up();
      if(it.tex&&nw&&nh){
        var ar=(w/h)/(nw/nh), uw=Math.min(1,ar), uh=Math.min(1,1/ar);
        gl.bindTexture(gl.TEXTURE_2D,it.tex);
        gl.uniform4f(fx.U.uR,x,y,w,h); gl.uniform4f(fx.U.uUV,(1-uw)/2,(1-uh)/2,uw,uh); gl.uniform2f(fx.U.uSz,w,h);
        gl.drawElements(gl.TRIANGLES,fx.nIdx,gl.UNSIGNED_SHORT,0); drawn=true; }
    }
    it.box.style.visibility=drawn?'hidden':'';   // скрываем DOM-блок только если он реально нарисован на canvas
  });
}
function fxSet(on){ if(fx.shown===on&&on)return; fx.shown=on; if(modalR)modalR.classList.toggle('fx',on);
  if(!on&&fx.items)fx.items.forEach(function(it){ if(it.box.style.visibility)it.box.style.visibility=''; }); }
function fxReset(){ fx.V=0; fx.last=0; fx.prevY=scrollers.modal?scrollers.modal.y():0; fxSet(false); }
function fxTick(now){
  fx.raf=0; if(!modalOpen||modalBusy){ fxSet(false); return; }
  var y=scrollers.modal.y(), dy=y-fx.prevY; fx.prevY=y;
  var dt=Math.min(Math.max((now-(fx.last||now))/16.667,.5),3); fx.last=now;
  fx.V+=(Math.max(-1,Math.min(1,dy/dt/36))-fx.V)*.22;
  var av=Math.abs(fx.V);
  if(av>.004&&!reduce&&!fx.broken&&fxInit()){ try{ fxDraw(fx.V); fxSet(true); }catch(e){ fxOff(); if(window.console)console.warn('modal fx off',e); } } else fxSet(false);
  if(av>.004||Math.abs(dy)>.01)fx.raf=requestAnimationFrame(fxTick); else fx.last=0;
}
function uiS(){ return parseFloat(document.documentElement.style.getPropertyValue('--s'))||1; }   // масштаб окна кейса
function fxKick(){ if(!fx.raf&&modalOpen&&!modalBusy)fx.raf=requestAnimationFrame(fxTick); }

/* ---------- курсорные плашки в модалке: PREVIOUS / NEXT / CLOSE ---------- */
var MC={prev:{l:'Previous work',i:"<svg width=\"11\" height=\"9\" viewBox=\"0 0 11 9\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M4.01562 7.58203L0.444972 4.01138L4.01563 0.440724\" stroke-width=\"0.882369\" stroke-miterlimit=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> <path d=\"M6.03125 4.00977L0.548796 4.00977\" stroke-miterlimit=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> <path d=\"M10.4453 4.00977L8.4041 4.00977\" stroke-miterlimit=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> </svg>"},next:{l:'Next work',i:"<svg width=\"11\" height=\"9\" viewBox=\"0 0 11 9\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M6.92969 0.441406L10.5003 4.01206L6.92969 7.58271\" stroke-width=\"0.882369\" stroke-miterlimit=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> <path d=\"M4.91406 4.01172H10.3965\" stroke-miterlimit=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> <path d=\"M0.5 4.01172H2.54121\" stroke-miterlimit=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> </svg>"},close:{l:'Close',i:"<svg width=\"11\" height=\"11\" viewBox=\"0 0 11 11\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M3.73177 1.5115V3.73372H1.50955M3.73177 3.73372L0.398438 0.400391M3.73177 9.28928V7.06706H1.50955M3.73177 7.06706L0.398438 10.4004M7.0651 1.5115V3.73372H9.28733M7.0651 3.73372L10.3984 0.400391M7.0651 9.28928V7.06706H9.28733M7.0651 7.06706L10.3984 10.4004\" stroke-width=\"0.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#0C0B0D\"/> </svg>"}}, mcur=null, mcMode='';
function mcSet(m){ if(m===mcMode)return; mcMode=m; mcur.querySelector('i').innerHTML=MC[m].i; mcur.querySelector('b').textContent=I18N.t(m); }
function mcZone(e){
  var p=document.getElementById('modal-panel').getBoundingClientRect();
  if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)return 'close';
  return e.clientX<p.left+p.width/2?'prev':'next';
}
function mcReplay(){ mcur.classList.add('nt'); mcur.classList.remove('on'); void mcur.offsetWidth; mcur.classList.remove('nt'); mcur.classList.add('on'); }
/* кнопка закрытия: плашки над ней нет, сама кнопка магнитом тянется за курсором (пружина, 0.41 смещения от центра) */
var xm={x:0,y:0,vx:0,vy:0,tx:0,ty:0,raf:0,last:0,el:null};
function xmStep(now){
  xm.raf=0; var dt=Math.min((now-(xm.last||now))/1000,.032); xm.last=now;
  var n=Math.max(1,Math.ceil(dt/.004)), h=dt/n, k=272, c=10, i;
  for(i=0;i<n;i++){ xm.vx+=(-k*(xm.x-xm.tx)-c*xm.vx)*h; xm.x+=xm.vx*h; xm.vy+=(-k*(xm.y-xm.ty)-c*xm.vy)*h; xm.y+=xm.vy*h; }
  var rest=Math.abs(xm.x-xm.tx)<.02&&Math.abs(xm.y-xm.ty)<.02&&Math.abs(xm.vx)<.1&&Math.abs(xm.vy)<.1;
  if(rest){ xm.x=xm.tx; xm.y=xm.ty; xm.vx=xm.vy=0; xm.last=0; } else xm.raf=requestAnimationFrame(xmStep);
  xm.el.style.transform=(xm.x||xm.y)?'translate3d('+xm.x.toFixed(2)+'px,'+xm.y.toFixed(2)+'px,0)':'';
}
function xmSet(tx,ty){ if(reduce||!xm.el)return; xm.tx=tx; xm.ty=ty; if(!xm.raf){ xm.last=0; xm.raf=requestAnimationFrame(xmStep); } }
function xmReset(){ xm.x=xm.y=xm.vx=xm.vy=xm.tx=xm.ty=0; if(xm.el)xm.el.style.transform=''; }
function mcMove(e){
  if(!modalOpen)return;
  var xr=document.getElementById('modal-x').getBoundingClientRect();
  if(e.clientX>=xr.left&&e.clientX<=xr.right&&e.clientY>=xr.top&&e.clientY<=xr.bottom){
    xmSet((e.clientX-(xr.left+xr.width/2))*.41/uiS(),(e.clientY-(xr.top+xr.height/2))*.41/uiS()); mcHide(); return; }
  xmSet(0,0);
  var m=mcZone(e), vis=mcur.classList.contains('on'), ch=m!==mcMode; mcSet(m);
  var w=mcur.firstElementChild.offsetWidth, flip=e.clientX+4+w>window.innerWidth-6;
  mcur.classList.toggle('mflip',flip);
  mcur.style.transform='translate('+Math.round(flip?e.clientX-4-w:e.clientX+4)+'px,'+Math.round(e.clientY-10)+'px)';
  if(vis&&ch)mcReplay(); else mcur.classList.add('on');
}
function mcHide(){ if(mcur)mcur.classList.remove('on'); }
function mcLeave(){ mcHide(); xmSet(0,0); }

/* ---------- открытие / закрытие / смена кейса ---------- */
function openModal(){
  if(modalOpen)return; modalOpen=true; modalBusy=false; cancelModalAnims(); loadCaseMedia(); syncAddress();
  modal.classList.remove('closing'); modal.classList.add('on'); modal.setAttribute('aria-hidden','false'); xmReset();
  scrollers.modal.reset(); scrollers.modal.refresh(); fxReset();
  post(carousel,{type:'modal',v:true});
  try{ if(document.activeElement&&document.activeElement.blur)document.activeElement.blur(); window.focus(); }catch(e){}
  var panel=document.getElementById('modal-panel'), w=panel.offsetWidth, h=panel.offsetHeight, B=Math.min(w,h)/2;
  var oval="path('"+sqPath(w,h,[B,B,B,B])+"')", sq="path('"+sqPath(w,h,[36,36,36,36])+"')";
  manim(document.getElementById('modal-bg'),[{opacity:0},{opacity:1}],{duration:450,easing:'ease'});
  manim(panel,[
    {offset:0,opacity:0,filter:'blur(8px)',transform:'scale(.7,.55)',clipPath:oval,easing:EZ_SPRING},
    {offset:.35,opacity:1,easing:EZ_SPRING},
    {offset:.45,filter:'blur(4px)',transform:'scale(1.05,.95)',easing:EZ_SPRING},
    {offset:.7,filter:'blur(1px)',transform:'scale(.985,1.015)',easing:EZ_SPRING},
    {offset:1,filter:'blur(0px)',transform:'none',clipPath:sq}],{duration:550});
  manim(document.getElementById('modal-in'),[{filter:'blur(10px)',clipPath:'inset(50% round 180px)'},{filter:'blur(0px)',clipPath:'inset(0% round 27px)'}],{duration:380,easing:'ease-out'});
  manim(document.getElementById('modal-x'),[{transform:'scale(0)'},{transform:'none'}],{duration:700,delay:380,easing:EZ_OUT,fill:'backwards'});
  imgsSoft(300);
  lineUp(); txtIn(420,800);
  txtItems().forEach(function(el){ el.style.visibility='visible'; void el.offsetHeight; el.style.visibility=''; });
  vidSync(); modalSettle(420+txtTime(TXT_LINE)+800+400);
}
function closeModal(){
  if(!modalOpen)return; modalOpen=false; modalBusy=false; mcHide(); xmSet(0,0); fxSet(false); syncAddress();
  cancelModalAnims();
  modal.classList.add('closing'); modal.setAttribute('aria-hidden','true'); clearTimeout(settleT); vidSync();
  post(carousel,{type:'modal',v:false});
  try{ window.focus(); }catch(e){}
  function fin(){ modal.classList.remove('on','closing'); cancelModalAnims(); vidSync(); }
  var panel=document.getElementById('modal-panel'), bg=document.getElementById('modal-bg');
  if(reduce||!panel.animate){ fin(); return; }
  var w=panel.offsetWidth, h=panel.offsetHeight, B=Math.min(w,h)/2;
  manim(panel,[{opacity:1,filter:'blur(0px)',transform:'none',clipPath:"path('"+sqPath(w,h,[36,36,36,36])+"')",easing:'cubic-bezier(.36,0,.66,-.3)'},
    {opacity:0,filter:'blur(8px)',transform:'scale(.55,.3)',clipPath:"path('"+sqPath(w,h,[B,B,B,B])+"')"}],{duration:300,fill:'forwards'});
  manim(document.getElementById('modal-in'),[{filter:'blur(0px)',clipPath:'inset(0% round 27px)'},{filter:'blur(10px)',clipPath:'inset(50% round 180px)'}],{duration:200,easing:'ease-in',fill:'forwards'});
  txtOut(220);
  var a=manim(bg,[{opacity:1},{opacity:0}],{duration:450,easing:'ease',fill:'forwards'});
  if(a)a.onfinish=fin; else fin();
}
var pendingDir=0;   // направление, пока старый кейс ещё уезжает
function stepCase(dir){
  if(!modalOpen)return; fxSet(false); fx.V=0;
  var sw=document.getElementById('modal-sw'), H=modalR.clientHeight+40;
  function swap(d){
    cancelModalAnims(); pendingDir=0;
    caseIdx=((caseIdx+d)%CASE_N+CASE_N)%CASE_N; applyCase(caseIdx); lineUp(); syncAddress();
    scrollers.modal.reset(); scrollers.modal.refresh(); fxReset();
    if(mcur.classList.contains('on'))mcReplay();
    var a=manim(sw,[{transform:'translateY('+H+'px)'},{transform:'none'}],{duration:500,easing:EZ_OUT});
    txtIn(0,620,40); imgsSoft(60); vidSync(); modalSettle(txtTime(40)+620+500);
    if(a)a.onfinish=function(){ modalBusy=false; }; else modalBusy=false;
  }
  if(modalBusy){ swap(pendingDir+dir); return; }   // нажали ещё раз во время перехода — сразу показываем следующий
  modalBusy=true; pendingDir=dir;
  var total=txtOut(180,12);
  var o=manim(sw,[{transform:'none'},{transform:'translateY('+(-H)+'px)'}],{duration:200,delay:Math.max(0,total-200),easing:EZ_OUT_IN,fill:'forwards'});
  if(o)o.onfinish=function(){ swap(pendingDir); }; else swap(dir);
}
(function(){
  var panel=document.getElementById('modal-panel'); modalR=document.getElementById('modal-r'); mcur=document.getElementById('mcur');
  scrollers.modal=Scroller(modalR,document.getElementById('modal-rin'),function(){ fxKick(); });
  applyCase(caseIdx);
  sqWatch(panel,36); xm.el=document.querySelector('#modal-x .modal__xi'); sqWatch(xm.el,5.6);
  [].forEach.call(modal.querySelectorAll('.pgb'),function(e){ sqWatch(e,32); });
  if('IntersectionObserver' in window){ var vio=new IntersectionObserver(function(en){ en.forEach(function(e){ e.target._vis=e.isIntersecting; }); vidSync(); },{root:modalR,rootMargin:'80px 0px'}); vids.forEach(function(v){ vio.observe(v); }); }
  document.getElementById('modal-x').addEventListener('click',closeModal);
  document.getElementById('modal-bg').addEventListener('click',closeModal);
  /* планшет горизонтально: колонку с картинками листаем пальцем; после протягивания клик не переключает кейс */
  var ty=null, lastY=0, lastT=0, vy=0, moved=0;
  modalR.addEventListener('pointerdown',function(e){ moved=0; if(e.pointerType!=='touch')return; ty=lastY=e.clientY; lastT=e.timeStamp; vy=0; });
  modalR.addEventListener('pointermove',function(e){
    if(ty===null)return; var d=(lastY-e.clientY)/uiS(); moved=Math.max(moved,Math.abs(e.clientY-ty));
    vy=d/Math.max(e.timeStamp-lastT,8); lastY=e.clientY; lastT=e.timeStamp; scrollers.modal.by(d); });
  function touchEnd(e){ if(ty===null)return; ty=null; if(e.type==='pointerup'&&e.timeStamp-lastT<80&&Math.abs(vy)>.2)scrollers.modal.by(vy*220,true); }
  modalR.addEventListener('pointerup',touchEnd); modalR.addEventListener('pointercancel',touchEnd);
  panel.addEventListener('click',function(e){
    if(e.target.closest('#modal-x')||moved>8){ moved=0; return; }
    var p=panel.getBoundingClientRect(); stepCase(e.clientX<p.left+p.width/2?-1:1); });
  modal.addEventListener('pointermove',mcMove); modal.addEventListener('pointerdown',mcMove);
  modal.addEventListener('pointerleave',mcLeave); document.documentElement.addEventListener('mouseleave',mcLeave);
  window.addEventListener('resize',function(){ lineUp(); scrollers.modal.refresh(); });
})();

/* страницы кейсов: тон навигации по яркости картинки под ней (карта яркости считается один раз по загруженным изображениям) */
[].forEach.call(document.querySelectorAll('.cscroll'),function(view){
  var key='case'+view.getAttribute('data-case'), inner=view.firstElementChild, st={l:0,r:0}, blocks=null;
  function build(){
    blocks=[].map.call(inner.querySelectorAll('.cb'),function(b){
      var im=b.querySelector('img'), w=b.offsetWidth||734, h=b.offsetHeight, cols=46, rows=Math.max(1,Math.round(cols*h/w)), m=null;
      try{ if(im&&im.complete&&im.naturalWidth){
        var c=document.createElement('canvas'); c.width=cols; c.height=rows; var x=c.getContext('2d',{willReadFrequently:true});
        var ar=w/h, iw=im.naturalWidth, ih=im.naturalHeight, sw=iw, sh=ih; if(iw/ih>ar)sw=ih*ar; else sh=iw/ar;
        x.drawImage(im,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,cols,rows);
        var d=x.getImageData(0,0,cols,rows).data; m=new Float32Array(cols*rows); for(var i=0;i<cols*rows;i++)m[i]=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2])/255; } }catch(e){ m=null; }
      return {top:b.offsetTop,h:h,cols:cols,rows:rows,m:m};
    });
  }
  function tone(y,force){
    if(page!==key||!inner.offsetHeight)return; if(!blocks)build();
    var ay=y+41, L=1, R=1;
    for(var i=0;i<blocks.length;i++){ var b=blocks[i];
      if(ay>=b.top&&ay<b.top+b.h&&b.m){ var row=Math.min(b.rows-1,Math.floor((ay-b.top)/b.h*b.rows)), s1=0,n1=0,s2=0,n2=0,c;
        for(c=2;c<=16;c++){ s1+=b.m[row*b.cols+c]; n1++; } for(c=38;c<=44;c++){ s2+=b.m[row*b.cols+c]; n2++; }
        L=s1/n1; R=s2/n2; break; } }
    st.l=st.l?(L>.6?0:1):(L<.42?1:0); st.r=st.r?(R>.6?0:1):(R<.42?1:0);
    setTone(st.l?'light':'dark',st.r?'light':'dark');
  }
  caseTone[key]=tone;
  [].forEach.call(inner.querySelectorAll('img'),function(im){ im.addEventListener('load',function(){ blocks=null; tone(sc.y(),true); }); });
  var sc=scrollers[key]=Scroller(view,inner,function(y){ tone(y); });
});
document.addEventListener('wheel',function(e){
  if(window.__lbOpen)return;
  if(!modalOpen&&(page==='home'||page==='about')){ e.preventDefault(); post(page==='home'?carousel:aboutFr,{type:'wheel',d:(Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)}); return; }
  var sc=modalOpen?scrollers.modal:scrollers[page]; if(!sc)return;
  e.preventDefault();
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  var d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?sc.view.clientHeight:1);
  var mouse=e.deltaMode!==0||(Math.abs(e.deltaY)>=50&&e.deltaY%1===0);   // колесо мыши (шаги) или трекпад
  sc.by(modalOpen?d/uiS():d,mouse);
},{passive:false});
document.addEventListener('keydown',function(e){
  if(window.__lbOpen)return;
  if(e.key==='Escape'&&modalOpen){ closeModal(); return; }
  if(!modalOpen&&(page==='home'||page==='about')){ if(/^(Arrow|Page)(Up|Down)$/.test(e.key)){ e.preventDefault(); post(page==='home'?carousel:aboutFr,{type:'key',k:e.key}); } return; }
  var sc=modalOpen?scrollers.modal:scrollers[page]; if(!sc)return;
  var h=sc.view.clientHeight, m={ArrowDown:60,ArrowUp:-60,PageDown:h*.85,PageUp:-h*.85,End:1e5,Home:-1e5};
  if(e.code==='Space'&&e.target===document.body)return;
  if(m[e.key]!==undefined){ e.preventDefault(); sc.by(m[e.key],true); }
});
window.addEventListener('resize',function(){ for(var k in scrollers)scrollers[k].refresh(); });
})();


/* ================= ОКНО ПРОСМОТРА КАРТИНОК: клик по картинке кейса, колесо / трекпад / протягивание, соседи по бокам ================= */
(function(){
  var lb=document.getElementById('lb'); if(!lb)return;
  var stage=document.getElementById('lb-stage'), nEl=document.getElementById('lb-n'), tEl=document.getElementById('lb-t'), xBtn=document.getElementById('lb-x');
  var S=[], N=0, pos=0, vel=0, tgt=0, isOpen=false, raf=0, last=0, lastWheel=0, wheelPend=false, lastStep=0, drag=false, sx=0, st=0, moved=0, p0=0, lx=0, vD=0, lt=0;
  var BW=600, BH=668, GAP=100, NS=.633, DY=24, WS=10;
  var sc=1, VW=1280, VH=832, CX=640, CY=392;
  var clamp=function(x,a,b){ return Math.max(a,Math.min(b,x)); };
  function metrics(){ VW=window.innerWidth; VH=window.innerHeight; var zt=Math.max(1,VW/1440); sc=clamp(Math.min(zt,(VH-164)/BH,(VW-160)/BW),.3,zt); CX=VW/2; CY=VH*.4712;
    S.forEach(function(s){ var w=BW/s.r<=BH?BW:BH*s.r; s.w0=w*sc; s.h0=s.w0/s.r; s.el.style.width=s.w0.toFixed(2)+'px'; s.el.style.height=s.h0.toFixed(2)+'px'; }); }
  function build(view){
    stage.innerHTML=''; S=[];
    [].forEach.call(view.querySelectorAll('.cb'),function(cb){
      var im=cb.querySelector('img'); if(!im)return;
      var el=document.createElement('div'), pic=new Image(); el.className='lb__s'; pic.src=im.currentSrc||im.src; pic.alt=''; pic.draggable=false; el.appendChild(pic); stage.appendChild(el);
      S.push({el:el,cb:cb,r:(cb.offsetWidth||734)/(cb.offsetHeight||545),w0:0,h0:0,rx:0,ry:0,rw:0,rh:0});
    });
    N=S.length; tEl.textContent='/ '+N;
  }
  function layout(){
    if(!N)return;
    var k=clamp(Math.floor(pos),0,N-1), f=k>=N-1?0:clamp(pos-k,0,1), raw=[], ws=[], sk=[], acc=0, i;
    for(i=0;i<N;i++){ var s=S[i], ad=Math.min(Math.abs(i-pos),1), q=1+(NS-1)*ad; sk[i]=q; ws[i]=s.w0*q; raw[i]=acc+ws[i]/2; acc+=ws[i]+GAP*sc; }
    var F=raw[k]*(1-f)+raw[Math.min(k+1,N-1)]*f;
    for(i=0;i<N;i++){ var s2=S[i], d=i-pos, ad2=Math.min(Math.abs(d),1), x=CX+raw[i]-F, yc=CY+DY*sc*ad2, hh=s2.h0*sk[i];
      s2.rx=x-ws[i]/2; s2.ry=yc-hh/2; s2.rw=ws[i]; s2.rh=hh;
      s2.el.style.transform='translate3d('+s2.rx.toFixed(2)+'px,'+s2.ry.toFixed(2)+'px,0) scale('+sk[i].toFixed(4)+')';
      s2.el.style.visibility=Math.abs(d)>2.3?'hidden':'visible'; }
    nEl.textContent=String(clamp(Math.round(pos),0,N-1)+1);
  }
  function frame(now){
    var dt=Math.min((now-(last||now))/1000,.05); last=now;
    var sub=Math.max(1,Math.ceil(dt*1000/8)), hs=dt/sub;
    for(var n=0;n<sub;n++){ vel+=(WS*WS*(tgt-pos)-2*WS*vel)*hs; pos+=vel*hs; }
    layout();
    if(wheelPend&&!drag&&now-lastWheel>120){ wheelPend=false; tgt=clamp(Math.round(tgt),0,N-1); }
    if(isOpen&&(drag||wheelPend||Math.abs(tgt-pos)>.0004||Math.abs(vel)>.001)) raf=requestAnimationFrame(frame); else { raf=0; last=0; }
  }
  function kick(){ if(!raf){ last=0; raf=requestAnimationFrame(frame); } }
  function go(i){ tgt=clamp(i,0,N-1); kick(); }
  function openLb(view,cb){
    build(view); if(!N)return; var idx=Math.max(0,S.map(function(s){return s.cb;}).indexOf(cb));
    metrics(); pos=tgt=idx; vel=0; layout();
    isOpen=true; window.__lbOpen=true; lb.setAttribute('aria-hidden','false'); lb.classList.add('on'); kick();
  }
  function closeLb(){ if(!isOpen)return; isOpen=false; window.__lbOpen=false; drag=false; stage.classList.remove('drag'); lb.classList.remove('on'); lb.setAttribute('aria-hidden','true'); }
  document.addEventListener('click',function(e){
    if(isOpen)return; var cb=e.target.closest&&e.target.closest('.cb'); if(!cb||e.target.closest('.cx'))return;
    var view=cb.closest('.cscroll'); if(view)openLb(view,cb);
  });
  xBtn.addEventListener('click',closeLb);
  function hit(x,y){ for(var i=0;i<N;i++){ var s=S[i]; if(x>=s.rx&&x<=s.rx+s.rw&&y>=s.ry&&y<=s.ry+s.rh&&Math.abs(i-pos)<2.3)return i; } return -1; }
  stage.addEventListener('pointerdown',function(e){ drag=true; sx=e.clientX; st=performance.now(); moved=0; p0=clamp(Math.round(tgt),0,N-1); lx=e.clientX; vD=0; lt=st; try{stage.setPointerCapture(e.pointerId);}catch(_){} kick(); });
  stage.addEventListener('pointermove',function(e){ if(!drag)return; moved=Math.max(moved,Math.abs(e.clientX-sx)); return;
    var n=performance.now(), dx=e.clientX-lx; lx=e.clientX; var dtm=Math.max(n-lt,1); lt=n; if(moved<=6)return;
    var u=-dx/(700*sc); tgt=clamp(tgt+u,0,N-1); vD+=((u/dtm*1000)-vD)*.35; });
  function up(e){ if(!drag)return; drag=false; stage.classList.remove('drag'); var now=performance.now();
    if(moved<=7&&now-st<400&&e&&e.type==='pointerup'){ var h=hit(e.clientX,e.clientY); if(h<0)closeLb(); else if(h!==clamp(Math.round(tgt),0,N-1))go(h); return; }
    return;
    if(now-lt>90)vD=0; var dx=tgt-p0, dir=0; if(Math.abs(vD)>.6)dir=vD>0?1:-1; else if(Math.abs(dx)>.2)dir=dx>0?1:-1;
    go(p0+dir); }
  stage.addEventListener('pointerup',up); stage.addEventListener('pointercancel',up);
  lb.addEventListener('wheel',function(e){ e.preventDefault(); if(!isOpen)return;
    var d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY, now=performance.now();
    var mouse=e.deltaMode!==0||(Math.abs(d)>=50&&d%1===0);
    if(mouse){ if(now-lastStep>260){ lastStep=now; go(Math.round(tgt)+(d>0?1:-1)); } return; }
    tgt=clamp(tgt+clamp(d,-120,120)/520,0,N-1); lastWheel=now; wheelPend=true; kick(); },{passive:false});
  document.addEventListener('keydown',function(e){
    if(!isOpen)return; var k=e.key;
    if(k==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeLb(); return; }
    var dir=(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown')?1:(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp')?-1:0;
    if(dir){ e.preventDefault(); e.stopImmediatePropagation(); go(Math.round(tgt)+dir); }
  },true);
  window.addEventListener('resize',function(){ if(isOpen){ metrics(); layout(); } });
})();


/* ================= ПОЯВЛЕНИЕ ЗАГОЛОВКОВ (референс butter.video): слова по очереди, цветное свечение со сдвигом оттенка -> резкий тёмный текст ================= */
function revealWords(el,opt){
  if(!el||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)||!el.animate)return Promise.resolve();
  opt=opt||{}; var STEP=opt.step||70, DUR=opt.dur||2000, orig=el.innerHTML, words=[];
  var rgb=(getComputedStyle(el).color.match(/[\d.]+/g)||[17,12,10]).slice(0,3).join(',');
  (function walk(node){
    [].slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType===3){
        var f=document.createDocumentFragment();
        n.nodeValue.split(/([ \t\r\n]+)/).forEach(function(t){
          if(!t)return;
          if(/^\s+$/.test(t)){ f.appendChild(document.createTextNode(t)); return; }
          var w=document.createElement('span'); w.className='rv-w'; w.textContent=t; w.style.cssText='display:inline-block;opacity:0'; words.push(w); f.appendChild(w); });
        n.parentNode.replaceChild(f,n);
      } else if(n.nodeType===1&&n.tagName!=='BR')walk(n); });
  })(el);
  if(!words.length)return Promise.resolve();
  var lbl=el.textContent; el.setAttribute('aria-label',lbl.replace(/\s+/g,' ').trim());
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
  return start.then(function(){ return new Promise(function(r){ setTimeout(r,opt.delay||0); }); }).then(run).then(function(){
    if(words[0].isConnected)el.innerHTML=orig; el.removeAttribute('aria-label'); });
}
(function(){
  /* ждём конец загрузочного экрана (index.html вызывает __loadedRes), затем слова проявляются по очереди */
  var loaded=new Promise(function(r){ window.__loadedRes=r; setTimeout(r,12000); });
  /* «главная показана»: сразу, если открыли с неё; иначе — при первом переходе на неё. Анимации главной ждут именно этого */
  var appEl=document.getElementById('app'), firstAbout=window.SITE_HASH==='#about';
  var homeGo=new Promise(function(r){
    if(!firstAbout){ r(); return; }
    if(window.MutationObserver)new MutationObserver(function(m,o){ if(appEl.dataset.page==='home'){ o.disconnect(); r(); } }).observe(appEl,{attributes:true,attributeFilter:['data-page']});
  });
  var homeLoaded=loaded.then(function(){ return homeGo; });
  var ready=Promise.all([(document.fonts&&document.fonts.ready)||Promise.resolve(),homeLoaded]);
  window.__titleRevealP=revealWords(document.querySelector('.left__title'),{wait:ready,delay:150});
  /* кнопки Work / About / Get in touch: «печатаются» по символам в такт появлению заголовка (чуть быстрее) */
  function navTypeIn(scope,waitP){
    if(!scope||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return;
    var links=[].slice.call(scope.querySelectorAll('.nav .tick-link'));
    var seen=[]; links=links.filter(function(a){ var k=a.getAttribute('data-go'); if(seen.indexOf(k)>=0)return false; seen.push(k); return true; });
    var items=[];
    links.forEach(function(a,li){
      var first=a.querySelector('.tick-roll > span'); if(!first||!first.animate)return;
      var orig=first.textContent, f=document.createDocumentFragment(), chars=[];
      orig.split('').forEach(function(c){ if(c===' '){ f.appendChild(document.createTextNode(' ')); return; } var e=document.createElement('span'); e.textContent=c; e.style.opacity='0'; chars.push(e); f.appendChild(e); });
      first.textContent=''; first.appendChild(f);
      var ico=a.querySelector('svg'); if(ico)ico.style.opacity='0';
      items.push({first:first,orig:orig,chars:chars,ico:ico,li:li});
    });
    if(!items.length)return;
    var CH=26, LINK=70;
    waitP.then(function(){
      var lastEnd=0;
      items.forEach(function(it){
        it.chars.forEach(function(e,i){ var d=it.li*LINK+i*CH; e.animate([{opacity:0},{opacity:1}],{duration:60,delay:d,easing:'steps(1,jump-start)',fill:'both'}); lastEnd=Math.max(lastEnd,d+60); });
        if(it.ico){ var d2=it.li*LINK+it.chars.length*CH; it.ico.animate([{opacity:0},{opacity:1}],{duration:260,delay:d2,easing:'ease-out',fill:'both'}); lastEnd=Math.max(lastEnd,d2+260); }
      });
      setTimeout(function(){ items.forEach(function(it){ if(it.chars[0]&&it.chars[0].isConnected)it.first.textContent=it.orig; if(it.ico){ it.ico.getAnimations().forEach(function(a){ a.cancel(); }); it.ico.style.opacity=''; } }); },lastEnd+80);
    });
  }
  function after150(p){ return Promise.all([(document.fonts&&document.fonts.ready)||Promise.resolve(),p]).then(function(){ return new Promise(function(r){ setTimeout(r,150); }); }); }
  navTypeIn(document.querySelector('#right'),after150(loaded));
  /* Get in touch появляется как кнопка на экране загрузки: кружок выскакивает и резко выкатывается в кнопку */
  (function(){
    var a=document.querySelector('#right .touch'); if(!a||!a.animate)return;
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var ic=a.querySelector('.touch__ic'), labels=a.querySelectorAll('.tick-roll > span');
    function frame(ms,step,done){ var t0=performance.now(); requestAnimationFrame(function next(now){ var t=Math.min(1,Math.max(0,(now-t0)/ms)); step(t); if(t<1)requestAnimationFrame(next); else if(done)done(); }); }
    a.style.setProperty('--p','0');
    after150(loaded).then(function(){
      var to=a.offsetWidth, text=labels[0].textContent;
      a.classList.add('is-grow'); a.style.width='28px'; labels[0].textContent=labels[1].textContent='';
      frame(400,function(t){ var k=t-1, c=2.6; a.style.setProperty('--p',(1+(c+1)*k*k*k+c*k*k).toFixed(3)); },function(){
        frame(560,function(t){
          var k=t<.5?8*t*t*t*t:1-Math.pow(-2*t+2,4)/2;
          a.style.width=(28+(to-28)*k)+'px'; ic.style.transform='rotate('+720*k+'deg)';
          labels[0].textContent=labels[1].textContent=text.slice(0,Math.round(text.length*k));
        },function(){
          a.classList.remove('is-grow'); a.style.width=''; ic.style.transform=''; a.style.removeProperty('--p');
          var ru=document.documentElement.lang==='ru';
          labels[0].textContent=labels[1].textContent=(ru!==/[а-яё]/i.test(text))?(ru?'Связаться':'Get in touch'):text;   /* язык могли переключить, пока кнопка ехала */
        });
      });
    });
  })();
  /* подпись над заголовком: печатается по символам, быстрее кнопок, стартует вместе с ними */
  (function(){
    var cap=document.querySelector('.left__desc'); if(!cap||!cap.animate)return;
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var orig=cap.textContent, f=document.createDocumentFragment(), chars=[];
    orig.split('').forEach(function(c){ if(c===' '){ f.appendChild(document.createTextNode(' ')); return; } var e=document.createElement('span'); e.textContent=c; e.style.opacity='0'; chars.push(e); f.appendChild(e); });
    cap.textContent=''; cap.appendChild(f);
    var CH=17;
    Promise.all([(document.fonts&&document.fonts.ready)||Promise.resolve(),homeLoaded]).then(function(){ return new Promise(function(r){ setTimeout(r,150); }); }).then(function(){
      chars.forEach(function(e,i){ e.animate([{opacity:0},{opacity:1}],{duration:60,delay:i*CH,easing:'steps(1,jump-start)',fill:'both'}); });
      setTimeout(function(){ if(chars[0]&&chars[0].isConnected)cap.textContent=orig; },chars.length*CH+140);
    });
  })();
  /* Sound off, затем переключатель языка: плавно проявляются из ниоткуда, по очереди */
  (function(){
    var els=[document.getElementById('lsun'),document.getElementById('snd'),document.getElementById('ptoggle')].filter(Boolean);
    if(!els.length||!els[0].animate)return;
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    els.forEach(function(e){ e.style.opacity='0'; });
    Promise.all([(document.fonts&&document.fonts.ready)||Promise.resolve(),loaded]).then(function(){ return new Promise(function(r){ setTimeout(r,150); }); }).then(function(){
      els.forEach(function(e,i){
        var a=e.animate([{opacity:0,filter:'blur(8px)'},{opacity:1,filter:'blur(0px)'}],{duration:520,delay:i*140,easing:'cubic-bezier(.22,.7,.2,1)',fill:'both'});
        a.onfinish=function(){ e.style.opacity=''; a.cancel(); };
      });
    });
  })();
  var done=false, app0=document.getElementById('app');
  /* About, первый заход: заголовок из свечения, фото поднимается снизу, текст под ним печатается, карточки — в своём iframe */
  /* печать по символам, как на мобильной: буквы прячутся сразу, печать — после загрузчика */
  function aboutType(el,go){
    if(!el||!el.animate)return Promise.resolve();
    var orig=el.innerHTML, chars=[], w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null), nodes=[], n;
    while((n=w.nextNode()))nodes.push(n);
    nodes.forEach(function(t){ var f=document.createDocumentFragment();
      t.nodeValue.split('').forEach(function(c){ if(c===' '){ f.appendChild(document.createTextNode(' ')); return; }
        var e=document.createElement('span'); e.textContent=c; e.style.opacity='0'; chars.push(e); f.appendChild(e); });
      t.parentNode.replaceChild(f,t); });
    var DELAY=600, CH=8;
    return go.then(function(){ return new Promise(function(r){
      chars.forEach(function(e,i){ e.animate([{opacity:0},{opacity:1}],{duration:60,delay:DELAY+i*CH,easing:'steps(1,jump-start)',fill:'both'}); });
      setTimeout(function(){ if(chars[0]&&chars[0].isConnected)el.innerHTML=orig; r(); },DELAY+chars.length*CH+140);
    }); });
  }
  var ldDone=false; loaded.then(function(){ ldDone=true; });
  function cardsIntro(){ if(!window.__aboutReady){ setTimeout(cardsIntro,100); return; } try{ document.getElementById('about-column').contentWindow.postMessage({type:'intro-start'},'*'); }catch(e){} }
  function aboutRun(wait){
    var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var title=revealWords(document.querySelector('.about__title'),{delay:60,wait:wait});
    var anims=[];
    if(!rm)[[document.getElementById('avatar'),260]].forEach(function(x){
      if(!x[0]||!x[0].animate)return;
      var a=x[0].animate([{opacity:0,transform:'translateY(56px)'},{opacity:1,transform:'translateY(0)'}],{duration:1100,delay:x[1],easing:'cubic-bezier(.16,.8,.24,1)',fill:'both'});
      a.onfinish=function(){ a.cancel(); }; anims.push(a); });
    var go=wait||Promise.resolve();
    if(wait){ anims.forEach(function(a){ a.pause(); }); wait.then(function(){ anims.forEach(function(a){ a.play(); }); }); }
    var typed=rm?Promise.resolve():aboutType(document.querySelector('.abx .info-p'),go);
    go.then(cardsIntro);
    Promise.all([title,typed,go.then(function(){ return new Promise(function(r){ setTimeout(r,1800); }); })]).then(function(){ introEnd=true; glintPlan(); });
  }
  /* блик по фото: через 1,5 с после всех анимаций, дальше каждые 6 с; только пока открыта About */
  var introEnd=false, glintT=0;
  function glint(){
    var g=document.querySelector('.avatar__glint');
    if(g&&g.animate&&!document.hidden)g.animate([{opacity:1,transform:'translate(-38%,-18%)'},{opacity:1,transform:'translate(38%,18%)'}],{duration:1200,easing:'cubic-bezier(.45,.05,.55,.95)'});
    glintT=setTimeout(glint,6000);
  }
  function glintPlan(){ clearTimeout(glintT);
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(introEnd&&app0.dataset.page==='about')glintT=setTimeout(glint,1500); }
  function aboutIn(){ glintPlan(); if(done||app0.dataset.page!=='about')return; done=true;
    if(ldDone)aboutRun(); else aboutRun(loaded.then(function(){ return new Promise(function(r){ setTimeout(r,150); }); })); }   /* скрываем сразу, играем после загрузчика */
  if(app0&&window.MutationObserver)new MutationObserver(aboutIn).observe(app0,{attributes:true,attributeFilter:['data-page']});
})();



/* ---------- About: аватар — клик = «резина» + мгновенная смена картинки (1→6 по кругу); плашка customize ездит за курсором, пока он над аватаром ---------- */
(function(){
  var av=document.getElementById('avatar'), chip=document.getElementById('acur'); if(!av)return;
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches, imgs=[].slice.call(av.querySelectorAll('img')), cur=0, N=imgs.length;
  function show(i){ imgs[cur].classList.remove('on'); cur=(i+N)%N; imgs[cur].classList.add('on'); }
  /* пружина масштаба: нажатие — быстрое вдавливание (без колебаний), отпускание — упругий отскок с одним-двумя затухающими колебаниями */
  var s={x:1,v:0,t:1,w:26,z:1,raf:0,last:0}, downAt=0, relT=0, held=false;
  function tick(now){
    var dt=Math.min((now-s.last)/1000,.033); s.last=now; var n=Math.max(1,Math.ceil(dt/.004)), h=dt/n;
    for(var i=0;i<n;i++){ s.v+=(s.w*s.w*(s.t-s.x)-2*s.z*s.w*s.v)*h; s.x+=s.v*h; }
    if(Math.abs(s.x-s.t)<.0004&&Math.abs(s.v)<.004){ s.x=s.t; av.style.transform=s.t===1?'':'scale(1)'; s.raf=0; return; }
    av.style.transform='scale('+s.x.toFixed(4)+')'; s.raf=requestAnimationFrame(tick);
  }
  function go(t,w,z){ s.t=t; s.w=w; s.z=z; if(!s.raf){ s.last=performance.now(); s.raf=requestAnimationFrame(tick); } }
  function press(){ held=true; downAt=performance.now(); clearTimeout(relT); show(cur+1); if(rm)return; go(.9,28,1); }
  function release(){ if(!held)return; held=false; if(rm)return; var wait=Math.max(0,90-(performance.now()-downAt)); clearTimeout(relT); relT=setTimeout(function(){ go(1,20,.3); },wait); }
  av.addEventListener('pointerdown',function(e){ if(e.button!==0)return; try{ av.setPointerCapture(e.pointerId); }catch(_){} press(); });
  av.addEventListener('pointerup',release); av.addEventListener('pointercancel',release); av.addEventListener('lostpointercapture',release);
  av.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&!e.repeat){ e.preventDefault(); press(); } });
  av.addEventListener('keyup',function(e){ if(e.key==='Enter'||e.key===' ')release(); });
  /* плашка: как у остальных — появляется, пока курсор над изображением */
  function place(e){ var w=chip.firstElementChild.offsetWidth, flip=e.clientX+4+w>window.innerWidth-6;
    chip.classList.toggle('mflip',flip);
    chip.style.transform='translate('+Math.round(flip?e.clientX-4-w:e.clientX+4)+'px,'+Math.round(e.clientY-10)+'px)'; }
  av.addEventListener('pointerenter',function(e){ place(e); chip.classList.add('on'); });
  av.addEventListener('pointermove',function(e){ place(e); chip.classList.add('on'); });
  av.addEventListener('pointerleave',function(){ chip.classList.remove('on'); });
})();

/* ---------- тема: из-под кнопки с солнцем/месяцем растекается пятно, выбор запоминается ---------- */
(function(){
  var btn=document.getElementById('lsun'), d=document.documentElement; if(!btn)return;
  var busy=false, isDark=function(){ return d.getAttribute('data-theme')==='dark'; };
  btn.setAttribute('aria-pressed',String(isDark()));
  function apply(dark){
    if(dark)d.setAttribute('data-theme','dark'); else d.removeAttribute('data-theme');
    btn.setAttribute('aria-pressed',String(dark));
    if(dark&&window.darkBg)window.darkBg();
    ['carousel','about-column'].forEach(function(id){ var f=document.getElementById(id); if(!f||!f.contentWindow)return; if(id!==(document.getElementById('app').dataset.page==='about'?'about-column':'carousel'))f.__stale=true; f.contentWindow.postMessage({type:'theme',dark:dark},'*'); });
    try{ localStorage.setItem('theme',dark?'dark':'light'); }catch(e){}
  }
  /* тёмный фон готовим заранее, пока курсор только подходит к кнопке: клик срабатывает без паузы */
  ['pointerenter','focus'].forEach(function(t){ btn.addEventListener(t,function(){ if(window.darkBg)window.darkBg(true); }); });

  /* контур «жидкости»: 64 точки вокруг кнопки, у каждого языка своя длина и задержка.
     Считается один раз на клик, дальше браузер только переходит между готовыми контурами. */
  var DUR=1200, STEPS=36, N=80;
  /* угол (0° — вправо, −90° — вверх), ширина, вылет, задержка */
  var TONGUES=[[-7,8,.62,.04],[-29,9,.14,.18],[-49,7,.72,.02],[-70,8,.16,.14],[-90,8,.55,.10],[22,14,.30,.08]];
  function f(n){ return Math.round(n*10)/10; }
  function clamp(v){ return v<0?0:v>1?1:v; }
  function io(t){ return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
  function smooth(P){ var s='M'+f(P[0][0])+' '+f(P[0][1]), n=P.length, i, a,b,c,e;
    for(i=0;i<n;i++){ a=P[(i+n-1)%n]; b=P[i]; c=P[(i+1)%n]; e=P[(i+2)%n];
      s+='C'+f(b[0]+(c[0]-a[0])/6)+' '+f(b[1]+(c[1]-a[1])/6)+' '+f(c[0]-(e[0]-b[0])/6)+' '+f(c[1]-(e[1]-b[1])/6)+' '+f(c[0])+' '+f(c[1]); }
    return s+'Z'; }
  function liquid(x,y,r0){
    var far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)), end=far+16, fill=[], edge=[], s,i,j;
    for(s=0;s<=STEPS;s++){
      var p=s/STEPS;
      /* сначала набухает вокруг кнопки, потом разливается */
      var base=r0+54*(1-Math.pow(1-clamp(p/.24),3))+(end-r0-54)*io(clamp((p-.14)/.86));
      var alive=Math.sin(Math.PI*clamp(p*1.15));
      var out=[], inner=[];
      for(i=0;i<N;i++){
        var th=i/N*Math.PI*2-Math.PI, deg=th*180/Math.PI, k=1;
        for(j=0;j<TONGUES.length;j++){ var g=TONGUES[j], dd=deg-g[0], e=clamp((p-g[3])/(.92-g[3]));
          k+=g[2]*Math.exp(-dd*dd/(2*g[1]*g[1]))*Math.sin(Math.PI*e); }
        k+=alive*(.055*Math.sin(5*th+p*9)+.035*Math.sin(9*th-p*13+1.7));
        var R=base*k, w=(1.6+2.2*Math.pow(.5+.5*Math.sin(3*th+p*4),2))*clamp(p*8)*clamp((1-p)*6);
        out.push([x+Math.cos(th)*R,y+Math.sin(th)*R]); inner.push([x+Math.cos(th)*(R-w),y+Math.sin(th)*(R-w)]);
      }
      var main=smooth(out);
      fill.push('path("'+main+'")');
      edge.push('path(evenodd,"'+main+smooth(inner)+'")');
    }
    return {fill:fill,edge:edge};
  }

  btn.addEventListener('click',function(){
    if(busy)return; var L=document.getElementById('loader'); if(L&&!L.classList.contains('is-done'))return;   /* пока идёт загрузка */
    var dark=!isDark();
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){ apply(dark); return; }
    if(!document.startViewTransition){ d.classList.add('theme-fade'); void d.offsetWidth; apply(dark); setTimeout(function(){ d.classList.remove('theme-fade'); },700); return; }
    var r=btn.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
    d.style.setProperty('--tx',x+'px'); d.style.setProperty('--ty',y+'px');
    var shape=liquid(x,y,r.width/2);
    busy=true; d.classList.add('theming');
    var vt=document.startViewTransition(function(){ apply(dark); });
    vt.ready.then(function(){
      var o={duration:DUR,easing:'linear',fill:'both'};
      d.animate({clipPath:shape.fill},Object.assign({pseudoElement:'::view-transition-new(root)'},o));
      d.animate({clipPath:shape.edge},Object.assign({pseudoElement:'::view-transition-group(themering)'},o));
    }).catch(function(){});
    var done=function(){ busy=false; d.classList.remove('theming'); };
    vt.finished.then(done,done);
  });
})();

/* ---------- Перезагрузка сохраняет страницу: #about открывается сразу, без главной ---------- */
(function(){
  var CASE_HASH={'#fastforest':0,'#polygate':1,'#norven':2};
  function fromHash(h){
    if(typeof h!=='string')h=location.hash;
    if(CASE_HASH.hasOwnProperty(h)){ window.__openCaseAt(CASE_HASH[h]); return; }
    window.__closeCase();
    var p=h==='#about'?'about':'home'; if(p!==window.__getPage())window.__setPage(p);
  }
  fromHash(window.SITE_HASH||'');
  window.addEventListener('hashchange',fromHash);
})();
