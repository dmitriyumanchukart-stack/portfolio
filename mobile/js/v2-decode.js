/* v2-decode.js — эффект «распад заголовка на цветные пиксели» от скролла.
   Собственная реализация (WebGL, gl.POINTS). Принцип:
   1) текст заголовка растеризуется в offscreen-canvas по символам (позиции берём из DOM Range, значит совпадают с вёрсткой 1:1);
   2) каждый непрозрачный пиксель — статическая «чернильная» точка; каждый N-й — «летающая» цветная частица;
   3) у каждой точки есть порядок появления (диагональ + шум). Фронт f проходит по порядку:
      впереди фронта частицы разлетаются и крутятся, позади — оседают и перекрашиваются в цвет текста, дальше остаётся чистая типографика;
   4) f привязан к scrollY: 0 → текст собран (показывается обычный DOM-текст), вниз → рассыпается, вверх → собирается обратно. */
(function(){
'use strict';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var el=document.querySelector('.hero__t');
if(!el||reduce)return;

/* ---- параметры (css-px) ---- */
var LATTICE=3,      /* шаг сетки летающих частиц */
    FLING=95,       /* на сколько разлетаются */
    LIFT=24,        /* подъём/всплеск у фронта */
    PADCSS=110,     /* запас канваса вокруг текста */
    DIRX=.7, DIRY=.3,
    BAND=.22, WAKE=.42,
    FS=-.40, FE=1.56,     /* f: всё рассыпано … всё собрано */
    RANGE_MIN=140, EASE=.28;
var PALETTE=[[255,59,59],[255,138,31],[255,212,0],[61,220,74],[34,184,255],[122,92,255],[255,79,179],[255,255,255]];

/* ---- DOM ---- */
var st=document.createElement('style');
st.textContent='.hero__t{position:relative}.hero__t .dc{position:absolute;pointer-events:none;visibility:hidden}.hero__t.dc-on{color:transparent}';
document.head.appendChild(st);
var cv=document.createElement('canvas'); cv.className='dc'; cv.setAttribute('aria-hidden','true'); el.appendChild(cv);

var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
if(!gl){ cv.remove(); return; }

/* ---- шейдеры ---- */
var FRAG='precision mediump float; varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb*vC.a,vC.a); }';
var VERT_P=[
'attribute vec2 aXY; attribute vec4 aM; attribute vec3 aC; attribute float aS;',
'uniform float uF,uBand,uWake,uFling,uLift,uPad,uDpr; uniform vec2 uRes; uniform vec3 uInk;',
'varying vec4 vC;',
'void main(){',
'  float d=aM.y-uF;',
'  if(d>uBand||d<-uWake){ gl_Position=vec4(2.,2.,0.,1.); gl_PointSize=0.; vC=vec4(0.); return; }',
'  vec2 p=aXY; float sz=1.; float al=aM.x; vec3 col=aC;',
'  if(d<=0.){',                                              /* позади фронта: оседание */
'    float u=-d/uWake; float bump=sin(u*3.14159265)*(1.-u*.5);',
'    p.y-=bump*uLift*.8; sz=1.+bump*2.; al=aM.x*(1.-u*u); col=mix(aC,uInk,min(1.,u*1.5));',
'  } else {',                                                /* впереди фронта: разлёт и вращение */
'    float s=min(1.,d/uBand*(.5+aM.w*1.5)); float near=cos(s*1.5707963);',
'    float an=aM.z+s*2.4*aS; p+=vec2(cos(an),sin(an))*(s*s*uFling);',
'    p.y-=near*uLift; sz=1.+near*2.4; al=aM.x*(.35+.65*(1.-s));',
'  }',
'  float k=max(1.,floor(sz*uDpr+.5));',
'  vec2 px=floor(p+.5)+uPad+(mod(k,2.)==1.?.5:0.);',
'  gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.); gl_PointSize=k; vC=vec4(col,al);',
'}'].join('\n');
var VERT_S=[
'attribute vec2 aXY; attribute vec2 aM;',
'uniform float uF,uPad; uniform vec2 uRes; uniform vec3 uInk; varying vec4 vC;',
'void main(){',
'  if(aM.y>uF){ gl_Position=vec4(2.,2.,0.,1.); gl_PointSize=0.; vC=vec4(0.); return; }',
'  vec2 px=aXY+uPad+.5; gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.); gl_PointSize=1.; vC=vec4(uInk,aM.x);',
'}'].join('\n');

function mk(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){ console.warn(gl.getShaderInfoLog(o)); return null; } return o; }
function prog(v,f){ var a=mk(gl.VERTEX_SHADER,v),b=mk(gl.FRAGMENT_SHADER,f); if(!a||!b)return null; var p=gl.createProgram(); gl.attachShader(p,a); gl.attachShader(p,b); gl.linkProgram(p); return gl.getProgramParameter(p,gl.LINK_STATUS)?p:null; }
var PP=prog(VERT_P,FRAG), PS=prog(VERT_S,FRAG);
if(!PP||!PS){ cv.remove(); return; }
function U(p,n){ return gl.getUniformLocation(p,n); }
function A(p,n){ return gl.getAttribLocation(p,n); }
var uP={F:U(PP,'uF'),band:U(PP,'uBand'),wake:U(PP,'uWake'),fling:U(PP,'uFling'),lift:U(PP,'uLift'),pad:U(PP,'uPad'),dpr:U(PP,'uDpr'),res:U(PP,'uRes'),ink:U(PP,'uInk')};
var uS={F:U(PS,'uF'),pad:U(PS,'uPad'),res:U(PS,'uRes'),ink:U(PS,'uInk')};
var bufP=gl.createBuffer(), bufS=gl.createBuffer();

/* ---- состояние ---- */
var built=false, nP=0, nS=0, dpr=1, padPx=0, cw=0, ch=0, ink=[.04,.04,.04], inkCss=null, range=RANGE_MIN, sig='';
var cur=FE, tgt=FE, raf=0;

function readInk(){
  if(!inkCss){ var m=/rgba?\(([^)]+)\)/.exec(getComputedStyle(el).color); var a=m?m[1].split(',').map(parseFloat):[11,11,11]; inkCss=a; }
  ink=[inkCss[0]/255,inkCss[1]/255,inkCss[2]/255];
}
function hash(x,y){ return (((x*73856093)^(y*19349663))>>>0)%1000/1000; }

function build(){
  if(!el.offsetWidth||!el.offsetHeight) return;
  readInk();
  var cs=getComputedStyle(el), r=el.getBoundingClientRect();
  dpr=Math.min(2,window.devicePixelRatio||1);
  var W=Math.ceil(r.width*dpr), H=Math.ceil(r.height*dpr);
  padPx=Math.round(PADCSS*dpr);
  var key=[cs.font,cs.letterSpacing,Math.round(r.width),Math.round(r.height),el.textContent,dpr].join('|');
  if(built&&key===sig) return; sig=key;

  /* растр текста: каждый символ ставится в позицию его DOM-Range */
  var tc=document.createElement('canvas'); tc.width=W; tc.height=H; var tx=tc.getContext('2d',{willReadFrequently:true});
  tx.font=cs.fontStyle+' '+cs.fontWeight+' '+(parseFloat(cs.fontSize)*dpr)+'px '+cs.fontFamily;
  tx.fillStyle='#000'; tx.textBaseline='alphabetic';
  var asc=tx.measureText('M'); asc=asc.fontBoundingBoxAscent||asc.actualBoundingBoxAscent||parseFloat(cs.fontSize)*dpr*.8;
  var tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), rg=document.createRange(), n;
  while((n=tw.nextNode())){
    var s=n.data;
    for(var i=0;i<s.length;i++){
      if(/\s/.test(s[i])) continue;
      rg.setStart(n,i); rg.setEnd(n,i+1);
      var q=rg.getBoundingClientRect();
      tx.fillText(s[i],(q.left-r.left)*dpr,(q.top-r.top)*dpr+asc);
    }
  }
  var img=tx.getImageData(0,0,W,H).data;

  /* точки */
  var step=Math.max(1,Math.round(LATTICE*dpr)), P=[], S=[], hs=0;
  for(var y=0;y<H;y++){
    for(var x=0;x<W;x++){
      var a=img[(y*W+x)*4+3]; if(a<8) continue;
      var cell=hash((x/step)|0,(y/step)|0);
      var ord=x/W*DIRX+y/H*DIRY+cell*.3;
      S.push(x,y,a/255,ord);
      if(a>24&&x%step===0&&y%step===0){
        var c=PALETTE[(hs++*2654435761>>>0)%PALETTE.length];
        P.push(x,y,a/255,x/W*DIRX+y/H*DIRY+(Math.random()-.5)*.2,Math.random()*6.2832,.4+Math.random()*.6,c[0]/255,c[1]/255,c[2]/255,Math.random()*2-1);
      }
    }
  }
  nP=P.length/10; nS=S.length/4;
  gl.bindBuffer(gl.ARRAY_BUFFER,bufP); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(P),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,bufS); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(S),gl.STATIC_DRAW);

  cw=W+padPx*2; ch=H+padPx*2; cv.width=cw; cv.height=ch;
  cv.style.width=(cw/dpr)+'px'; cv.style.height=(ch/dpr)+'px';
  cv.style.left=(-padPx/dpr)+'px'; cv.style.top=(-padPx/dpr)+'px';
  range=Math.max(RANGE_MIN,r.bottom+(window.scrollY||0)-30);
  built=true; target(); show();
}

function bind(p,buf,stride,defs){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  defs.forEach(function(d){ var l=A(p,d[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,d[1],gl.FLOAT,false,stride*4,d[2]*4); });
}
function draw(f){
  gl.viewport(0,0,cw,ch); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(PS); bind(PS,bufS,4,[['aXY',2,0],['aM',2,2]]);
  gl.uniform1f(uS.F,f); gl.uniform1f(uS.pad,padPx); gl.uniform2f(uS.res,cw,ch); gl.uniform3f(uS.ink,ink[0],ink[1],ink[2]);
  gl.drawArrays(gl.POINTS,0,nS);
  gl.useProgram(PP); bind(PP,bufP,10,[['aXY',2,0],['aM',4,2],['aC',3,6],['aS',1,9]]);
  gl.uniform1f(uP.F,f); gl.uniform1f(uP.band,BAND); gl.uniform1f(uP.wake,WAKE); gl.uniform1f(uP.fling,FLING*dpr); gl.uniform1f(uP.lift,LIFT*dpr);
  gl.uniform1f(uP.pad,padPx); gl.uniform1f(uP.dpr,dpr); gl.uniform2f(uP.res,cw,ch); gl.uniform3f(uP.ink,ink[0],ink[1],ink[2]);
  gl.drawArrays(gl.POINTS,0,nP);
}

function show(){
  if(!built||!el.offsetWidth) return;
  var full=cur>=FE-.0005, none=cur<=FS+.0005;
  el.classList.toggle('dc-on',!full);
  cv.style.visibility=(full||none)?'hidden':'visible';
  if(!full&&!none) draw(cur);
}
function target(){
  var y=Math.max(0,window.scrollY||0), s=Math.min(1,y/range);
  tgt=FE-(FE-FS)*s;
}
function loop(){
  raf=0; var df=tgt-cur;
  if(Math.abs(df)<.002) cur=tgt; else cur+=df*EASE;
  show();
  if(cur!==tgt) raf=requestAnimationFrame(loop);
}
function kick(){ if(!raf) raf=requestAnimationFrame(loop); }

window.addEventListener('scroll',function(){ target(); kick(); },{passive:true});
if(window.ResizeObserver){ var rt=0; new ResizeObserver(function(){ cancelAnimationFrame(rt); rt=requestAnimationFrame(build); }).observe(el); }
window.addEventListener('resize',function(){ build(); });
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(build);

/* для тестов */
window.__dc={set:function(f){ cur=tgt=f; show(); },get:function(){ return {cur:cur,tgt:tgt,nP:nP,nS:nS,built:built,range:range}; }};
})();
