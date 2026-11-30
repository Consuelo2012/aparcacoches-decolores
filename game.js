(function(){
var NS="http://www.w3.org/2000/svg",SAMPLES=240,POINTS_PER_CAR=10,LEVEL_BONUS=20;
var PALETTE=["azul","rojo","verde","amarillo","naranja","morado","rosa"];
var LEVELS=[{colors:2,ends:[0,1],waves:0,amp:0},{colors:3,ends:[0,1,2],waves:1,amp:40},{colors:4,ends:[2,0,3,1],waves:1,amp:30},
{colors:5,ends:[3,0,4,1,2],waves:2,amp:35},{colors:6,ends:[5,2,0,4,1,3],waves:3,amp:30},{colors:7,ends:[4,6,1,0,5,3,2],waves:3,amp:28}];
function col(id){return "var(--"+id+")"}
function rowY(i,n){return n===1?350:80+i*540/(n-1)}
function buildCars(level){var L=LEVELS[level],n=L.colors;return PALETTE.slice(0,n).map(function(id,i){
 var y0=rowY(i,n),y1=rowY(L.ends[i],n),steps=2+L.waves*2,pts=[];
 for(var k=0;k<=steps;k++){var t=k/steps,ease=t*t*(3-2*t),wob=(k===0||k===steps)?0:L.amp*Math.sin(t*Math.PI*(L.waves+1))*(i%2?-1:1);pts.push([90+t*770,y0+(y1-y0)*ease+wob])}
 var d="M"+pts[0][0]+" "+pts[0][1];
 for(k=0;k<pts.length-1;k++){var p0=pts[k-1]||pts[k],p1=pts[k],p2=pts[k+1],p3=pts[k+2]||p2;
  var c1y=k===0?p1[1]:p1[1]+(p2[1]-p0[1])/6,c2y=k===pts.length-2?p2[1]:p2[1]-(p3[1]-p1[1])/6;
  d+=" C "+(p1[0]+(p2[0]-p0[0])/6)+" "+c1y+", "+(p2[0]-(p3[0]-p1[0])/6)+" "+c2y+", "+p2[0]+" "+p2[1]}
 return {id:id,d:d,endY:y1}})}
// sonido
var ctx=null;function audio(){if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume();return ctx}
function speak(w){if(!("speechSynthesis" in window))return;speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(w);u.lang="es-ES";u.rate=.85;u.pitch=1.3;
 var v=speechSynthesis.getVoices().filter(function(x){return x.lang.indexOf("es")===0})[0];if(v)u.voice=v;speechSynthesis.speak(u)}
function fanfare(){var a=audio(),notes=[523,659,784,1047,784,1047],durs=[.15,.15,.15,.3,.15,.5],t=a.currentTime+.05;
 notes.forEach(function(f,i){var o=a.createOscillator(),g=a.createGain(),d=durs[i];o.type="triangle";o.frequency.value=f;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.05);t+=d*.9})}
function startEngine(){var a=audio(),osc=a.createOscillator(),f=a.createBiquadFilter(),lfo=a.createOscillator(),lg=a.createGain(),g=a.createGain();
 osc.type="sawtooth";osc.frequency.value=55;f.type="lowpass";f.frequency.value=400;lfo.frequency.value=18;lg.gain.value=12;lfo.connect(lg).connect(osc.frequency);
 g.gain.value=.0001;g.gain.exponentialRampToValueAtTime(.12,a.currentTime+.1);osc.connect(f).connect(g).connect(a.destination);osc.start();lfo.start();return {osc:osc,lfo:lfo,gain:g}}
function stopEngine(e){if(!e||!ctx)return;var t=ctx.currentTime;e.gain.gain.cancelScheduledValues(t);e.gain.gain.setValueAtTime(e.gain.gain.value,t);e.gain.gain.exponentialRampToValueAtTime(.0001,t+.15);e.osc.stop(t+.2);e.lfo.stop(t+.2)}
// dibujo
function el(tag,attrs,parent){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
function carShape(g,c){el("circle",{r:60,fill:"transparent"},g);el("rect",{x:-38,y:-22,width:76,height:44,rx:14,fill:c,stroke:"var(--ink)","stroke-width":4},g);
 el("rect",{x:-8,y:-16,width:26,height:32,rx:6,fill:"var(--sky)",stroke:"var(--ink)","stroke-width":3},g);
 [[-30,-29],[14,-29],[-30,20],[14,20]].forEach(function(p){el("rect",{x:p[0],y:p[1],width:18,height:9,rx:3,fill:"var(--ink)"},g)});
 el("circle",{cx:33,cy:-12,r:4,fill:"var(--edge)"},g);el("circle",{cx:33,cy:12,r:4,fill:"var(--edge)"},g)}
var svg=document.getElementById("board"),level=0,score=0,cars,samples,progress,parked,carEls,garageEls,scale,dragging=null,engine=null;
function load(l){level=l;cars=buildCars(l);samples={};progress={};parked={};carEls={};garageEls={};dragging=null;svg.innerHTML="";
 var n=cars.length;scale=Math.min(1,4/n+.15);var roadW=70*scale,gScale=Math.min(1,n===1?1:540/(n-1)/175);
 cars.forEach(function(c){el("path",{d:c.d,fill:"none",stroke:"var(--edge)","stroke-width":roadW+16,"stroke-linecap":"round"},svg);
  var p=el("path",{d:c.d,fill:"none",stroke:col(c.id),"stroke-width":roadW,"stroke-linecap":"round",opacity:.85},svg);
  el("path",{d:c.d,fill:"none",stroke:"var(--edge)","stroke-width":4,"stroke-dasharray":"20 22",opacity:.8},svg);
  var len=p.getTotalLength(),s=[];for(var i=0;i<=SAMPLES;i++){var q=p.getPointAtLength(len*i/SAMPLES);s.push({x:q.x,y:q.y})}samples[c.id]=s});
 cars.forEach(function(c){var g=el("g",{transform:"translate(915 "+(c.endY+15*gScale)+") scale("+gScale+")"},svg);
  el("rect",{x:-55,y:-62,width:110,height:124,rx:10,fill:col(c.id),stroke:"var(--ink)","stroke-width":5},g);
  el("polygon",{points:"-70,-60 0,-100 70,-60",fill:col(c.id),stroke:"var(--ink)","stroke-width":5,"stroke-linejoin":"round"},g);
  el("rect",{x:-38,y:-40,width:76,height:86,rx:6,fill:"var(--ink)",opacity:.35},g);garageEls[c.id]=g});
 cars.forEach(function(c){var g=el("g",{},svg);g.style.cursor="grab";carShape(g,col(c.id));carEls[c.id]=g;progress[c.id]=0;place(c.id);
  g.addEventListener("pointerdown",function(e){if(parked[c.id])return;try{g.setPointerCapture(e.pointerId)}catch(_){}dragging=c.id;speak(c.id);stopEngine(engine);engine=startEngine();place(c.id)})});
 document.getElementById("level").textContent="Nivel "+(l+1);document.getElementById("panel").hidden=true;updateScore()}
function place(id){var pts=samples[id],i=progress[id],a=pts[i],b=pts[Math.min(SAMPLES,i+2)],p=pts[Math.max(0,i-2)];
 var ang=Math.atan2(b.y-p.y,b.x-p.x)*180/Math.PI;carEls[id].setAttribute("transform","translate("+a.x+" "+a.y+") rotate("+ang+") scale("+scale*(dragging===id?1.15:1)+")")}
function updateScore(){document.getElementById("score").textContent="⭐ "+score}
function showPop(t){var p=document.getElementById("pop");p.textContent=t;p.classList.remove("show");void p.offsetWidth;p.classList.add("show")}
function toSvg(e){var pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse())}
svg.addEventListener("pointermove",function(e){var id=dragging;if(!id)return;var pts=samples[id],p=toSvg(e),cur=progress[id],best=cur,bestD=Infinity;
 for(var i=Math.max(0,cur-20);i<=Math.min(SAMPLES,cur+20);i++){var s=pts[i],d=(s.x-p.x)*(s.x-p.x)+(s.y-p.y)*(s.y-p.y);if(d<bestD){bestD=d;best=i}}
 if(bestD>110*110||best===cur)return;
 if(engine)engine.osc.frequency.setTargetAtTime(70+Math.abs(best-cur)*6,ctx.currentTime,.05);
 if(best>=SAMPLES-4){progress[id]=SAMPLES;parked[id]=true;dragging=null;place(id);carEls[id].style.cursor="default";stopEngine(engine);engine=null;
  var star=el("text",{x:0,y:-62,"text-anchor":"middle","font-size":40},garageEls[id]);star.textContent="⭐";
  var done=cars.every(function(c){return parked[c.id]}),gained=POINTS_PER_CAR+(done?LEVEL_BONUS:0);score+=gained;updateScore();showPop("+"+gained);
  speak("¡"+id+"!");setTimeout(fanfare,700);if(done)setTimeout(finish,400);return}
 progress[id]=best;place(id)});
function up(){var id=dragging;dragging=null;if(id)place(id);stopEngine(engine);engine=null}
svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
function finish(){var isLast=level===LEVELS.length-1;document.getElementById("stars").textContent="⭐⭐⭐";
 document.getElementById("title").textContent=isLast?"¡Campeón!":"¡Nivel superado!";document.getElementById("points").textContent="⭐ "+score+" puntos";
 var nc=document.getElementById("newcolor");nc.innerHTML="";if(!isLast){var id=PALETTE[LEVELS[level+1].colors-1];nc.innerHTML='Nuevo color: <span class="dot" style="background:'+col(id)+'"></span> '+id}
 var b=document.getElementById("next");b.textContent=isLast?"🎉 ¡Otra vez!":"▶ Siguiente nivel";
 b.onclick=function(){if(isLast){score=0;load(0)}else{load(level+1);var id=PALETTE[LEVELS[level].colors-1];setTimeout(function(){speak("¡Nuevo color: "+id+"!")},300)}};
 document.getElementById("panel").hidden=false}
if("speechSynthesis" in window)speechSynthesis.getVoices();
load(0);
})();
