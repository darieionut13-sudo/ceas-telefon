/* =========================================================
   Control prin gesturi – legătura dintre GestureController și ceas.
   Aici doar ascultăm evenimentele și apăsăm „butoanele” aplicației.
   Oprit implicit; camera se cere doar când pornești opțiunea.
   ========================================================= */
(function(){
'use strict';
var A=window.APP,S=A.S,$=A.$;
if(S.gest==null)S.gest=false;if(S.gPrev==null)S.gPrev=true;if(S.gSnd==null)S.gSnd=true;

var GC=null,state='off',statusTxt='',handOn=false,lastGesture='',testView=null;
// salt direct cu degete ținute 1 s
var JUMP={1:'ceas',2:'sumar',3:'timer',4:'muzica'};
var MNAME={ceas:'Ceas',sumar:'Sumar',timer:'Cronometru',muzica:'Muzică'};

/* ---------- indicatorul din colț: mână + cerc de progres + previzualizare ---------- */
var box=document.createElement('div');box.id='gst';box.hidden=true;
box.innerHTML='<canvas width="160" height="120"></canvas><div class="g-ic"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg"/></svg><span>✋</span></div>';
document.body.appendChild(box);
var cv=box.querySelector('canvas'),fg=box.querySelector('.fg'),icon=box.querySelector('.g-ic span');
var CIRC=2*Math.PI*19;fg.style.strokeDasharray=CIRC;fg.style.strokeDashoffset=CIRC;
box.querySelector('.g-ic').addEventListener('click',function(e){e.stopPropagation();A.setMode('gesturi')});
function paintBox(){
  box.hidden=state==='off'||S.mode==='gesturi';box.className=state+(handOn?' hand':'');
  cv.style.display=S.gPrev&&state==='on'?'':'none';
}

/* ---------- scheletul mâinii ---------- */
var BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function draw(c,f){
  var x=c.getContext('2d'),w=c.width,h=c.height,mir=GestureController.CFG.MIRROR;
  x.save();if(mir){x.translate(w,0);x.scale(-1,1)}
  try{if(f.video.readyState>=2)x.drawImage(f.video,0,0,w,h);else{x.fillStyle='#000';x.fillRect(0,0,w,h)}}catch(e){}
  x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,w,h);
  if(f.lm){
    var col=f.info&&f.info.pose==='pinch'?'#ffcc00':getComputedStyle(document.documentElement).getPropertyValue('--a')||'#00e5ff';
    x.strokeStyle=col;x.lineWidth=Math.max(2,w/80);x.lineCap='round';x.beginPath();
    BONES.forEach(function(b){x.moveTo(f.lm[b[0]].x*w,f.lm[b[0]].y*h);x.lineTo(f.lm[b[1]].x*w,f.lm[b[1]].y*h)});x.stroke();
    x.fillStyle='#fff';f.lm.forEach(function(p){x.beginPath();x.arc(p.x*w,p.y*h,Math.max(1.5,w/140),0,6.29);x.fill()});
  }
  x.restore();
}

/* ---------- feedback: text, sunet scurt, vibrație ---------- */
var actx=null;
function tick(){
  if(navigator.vibrate)try{navigator.vibrate(25)}catch(e){}
  if(!S.gSnd)return;
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();
    var o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;o.frequency.value=1320;
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.25,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+0.09);
    o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+0.1)}catch(e){}
}
function fb(msg){A.toast(msg);tick();lastGesture=msg;if(testView)testView()}

/* ---------- ce înseamnă fiecare gest, după ecranul deschis ---------- */
function ringing(){return A.panelOpen()&&!!document.getElementById('rstop')}
function breakOn(){var b=document.getElementById('brk');return b&&!b.hidden}
function click(id){var b=document.getElementById(id);if(b&&!b.disabled){b.click();return b}return null}
function media(){return A.music&&A.music.playing()?'music':A.radio&&A.radio.playing()?'radio':''}
function cycle(dir){
  var ids=A.modeIds().filter(function(x){return x!=='gesturi'}),i=ids.indexOf(S.mode);if(i<0)i=0;
  var id=ids[(i+dir+ids.length)%ids.length];A.setMode(id);return id;
}
function modeName(id){return (A.modeInfo(id)||{}).name||id}

var ACT={
  swipeLeft:function(){if(ringing()||breakOn()||A.panelOpen())return;fb('👈 '+modeName(cycle(1)))},
  swipeRight:function(){if(ringing()||breakOn()||A.panelOpen())return;fb('👉 '+modeName(cycle(-1)))},
  pinch:function(){
    if(ringing()){click('rstop');return fb('🔕 Alarmă oprită')}
    if(breakOn()){var b=click('bkgo')||click('bkok');return b&&fb('🤏 '+b.textContent.trim())}
    if(A.panelOpen())return;
    var m=S.mode;
    if(m==='timer'){var s=click('ss');return s&&fb('🤏 '+({Start:'▶ Pornit',Stop:'⏸ Oprit','Pauză':'⏸ Pauză'}[s.textContent]||s.textContent))}
    if(m==='radio'&&A.radio){A.radio.toggle();return fb(A.radio.playing()?'📻 Pornit':'📻 Oprit')}
    if(m==='muzica'&&A.music){A.music.toggle();return setTimeout(function(){fb(A.music.playing()?'▶ Muzică':'⏸ Pauză')},150)}
    if(m==='ceas'||A.hasSwipe()){A.go(1);return fb(m==='ceas'?'🕰️ Alt ceas':'🤏 Altă variantă')}
    fb('🤏 Aici nu e nimic de apăsat');
  },
  pinchDrag:function(k){
    var m=media(),t;
    if(S.mode==='timer'&&A.timerAdj&&A.timerAdj(k*60000))t='⏱️ '+(k>0?'+':'−')+Math.abs(k)+' min';
    else if(m==='music')t='🔊 Volum '+Math.round(A.music.vol(k*0.05)*100)+'%';
    else if(m==='radio')t='🔊 Volum '+Math.round(A.radio.vol(k*0.05)*100)+'%';
    else t='☀️ Luminozitate '+A.setBright(S.bright+k*10)+'%';
    A.toast(t);lastGesture=t;if(testView)testView();
  },
  openPalmHold:function(){
    if(ringing()){click('rstop');return fb('🔕 Alarmă oprită')}
    if(breakOn()){click('bksn');return fb('⏰ Pauza amânată 5 min')}
    var m=media();
    if(m==='music'){A.music.toggle();return fb('⏸ Muzica pe pauză')}
    if(m==='radio'){A.radio.toggle();return fb('📻 Radio oprit')}
    A.showUI();fb('✋ Te văd! Meniul e deschis');
  },
  fistHold:function(){
    if(ringing()){click('rstop');return fb('🔕 Alarmă oprită')}
    if(breakOn()){click('bksk');return fb('✊ Pauză sărită')}
    if(A.panelOpen()){A.closePanel();return fb('✊ Închis')}
    if(A.hasSide()){A.closeSide();return fb('✊ Înapoi la ceas')}
    if(S.mode!=='ceas'){A.setMode('ceas');return fb('✊ Înapoi la ceas')}
    fb('✊ Ești deja la ceas');
  },
  fingers:function(n){
    if(ringing()||breakOn()||A.panelOpen())return;
    var id=JUMP[n];if(!id)return;A.setMode(id);fb(['','☝️','✌️','🤟','🖖'][n]+' '+MNAME[id]);
  }
};
// pe ecranul de test „Gesturi” doar arătăm ce am recunoscut (pumnul te scoate de acolo)
var TEST_NAME={swipeLeft:'👈 Swipe stânga',swipeRight:'👉 Swipe dreapta',pinch:'🤏 Ciupit (click)',openPalmHold:'✋ Palmă ținută',fistHold:'✊ Pumn ținut'};
function handle(ev,a){
  if(S.mode==='gesturi'&&ev!=='fistHold'){
    var t=ev==='fingers'?a+' degete ținute':ev==='pinchDrag'?'🤏↕ Reglaj '+(a>0?'+':'')+a:TEST_NAME[ev]||ev;
    A.toast(t);if(ev!=='pinchDrag')tick();lastGesture=t;if(testView)testView();return;
  }
  ACT[ev](a);
}

/* ---------- pornire / oprire ---------- */
var MSG={
  insecure:'Camera merge doar când ceasul e deschis de pe o adresă <b>https://</b> (sau localhost). Acum e deschis ca fișier, așa că browserul blochează camera.<br><br>Deschide linkul: <b>https://darieionut13-sudo.github.io/ceas-telefon/</b>',
  denied:'Nu am primit acces la cameră, așa că gesturile rămân oprite. Ceasul merge normal, cu atingere.<br><br>Ca să le folosești: în Chrome apasă pe 🔒 de lângă adresă → <b>Permisiuni</b> → <b>Cameră</b> → <b>Permite</b>, apoi pornește iar opțiunea.',
  busy:'Camera e folosită acum de altă aplicație. Închide aplicația aceea și încearcă din nou.',
  nocam:'Nu găsesc o cameră frontală pe acest dispozitiv.',
  model:'Nu am putut încărca recunoașterea mâinii. Prima dată e nevoie de internet (se descarcă ~10 MB), apoi merge și fără.'
};
function setState(s,t){state=s;if(t!=null)statusTxt=t;paintBox();if(testView)testView();syncToggles()}
function syncToggles(){var b=document.querySelector('#pb .tg[data-k="gest"]');if(b)b.classList.toggle('on',!!S.gest)}
function ensure(){
  if(GC)return GC;GC=new GestureController();
  GC.on('status',function(t){statusTxt=t;if(testView)testView()});
  GC.on('hand',function(v){handOn=v;paintBox()});
  GC.on('progress',function(p){fg.style.strokeDashoffset=p?CIRC*(1-p.p):CIRC;icon.textContent=p?{palm:'✋',fist:'✊',f1:'☝️',f2:'✌️',f3:'🤟',f4:'🖖'}[p.pose]:'✋'});
  GC.on('frame',function(f){if(S.gPrev&&!box.hidden)draw(cv,f);if(testView&&testView.frame)testView.frame(f)});
  ['swipeLeft','swipeRight','pinch','pinchDrag','openPalmHold','fistHold','fingers'].forEach(function(ev){GC.on(ev,function(a){handle(ev,a)})});
  return GC;
}
function start(){
  if(state==='on'||state==='load')return;
  setState('load','Pornesc…');
  ensure().start().then(function(){setState('on','Activ – arată-mi mâna')}).catch(function(e){
    var c=e&&e.code||'model';console.warn('gesturi',e&&e.cause||e);
    if(c==='insecure'||c==='denied'||c==='nocam'){S.gest=false;A.save()}
    setState('off','Oprit');A.sheet('✋ Control prin gesturi','<p style="line-height:1.5">'+MSG[c]+'</p>');
  });
}
function stop(){if(GC)GC.stop();handOn=false;setState('off','Oprit')}
function set(on){S.gest=!!on;A.save();if(on)start();else stop()}

// camera se oprește când aplicația trece în fundal / se stinge ecranul și repornește la revenire
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='hidden'){if(GC&&GC.running){GC.stop();setState('off')}}
  else if(S.gest)start();
});
window.addEventListener('pagehide',function(){if(GC&&GC.running)GC.stop()});

window.GEST={set:set,start:start,stop:stop,state:function(){return state},ctl:function(){return ensure()},handle:handle};

/* ---------- ecranul „Gesturi”: pornire, test live, listă, confidențialitate ---------- */
var LIST=[
  ['👈👉','Swipe stânga / dreapta','treci mâna repede prin fața camerei: ecranul următor / anterior (Ceas → Sumar → Vreme → …)'],
  ['🤏','Ciupit scurt („click”)','degetul mare atinge arătătorul: Cronometru → Start/Pauză · Radio → pornește/oprește · Muzică → play/pauză · Ceas → alt stil · Sumar → altă variantă · alarmă → oprește · pauză → Pornește/Am băut'],
  ['🤏↕','Ciupit + sus / jos','ține ciupit și mută mâna: Temporizator → ±1 min · dacă merge muzica/radioul → volum · altfel → luminozitate'],
  ['✋','Palmă deschisă 1 s','oprește alarma · amână pauza 5 min · oprește muzica/radioul · altfel deschide meniul'],
  ['✊','Pumn 1 s','înapoi: închide fereastra / ecranul împărțit, apoi revine la Ceas'],
  ['☝️✌️🤟🖖','1–4 degete 1 s','salt direct: 1 Ceas · 2 Sumar · 3 Cronometru · 4 Muzică']
];
A.mode({id:'gesturi',name:'Gesturi',icon:'✋',desc:'comandă ceasul din aer, cu camera',init:function(root){
  root.innerHTML='<div class="mw g-mw"><div class="g-top"><div class="g-cam"><canvas width="320" height="240"></canvas><div class="g-st"></div></div>'+
    '<div class="g-side"><div class="sr"><div>Control prin gesturi<small class="g-s"></small></div><button class="tg" data-g="gest"></button></div>'+
    '<div class="sr"><div>Previzualizare în colț<small>scheletul mâinii, ca să știi că te vede</small></div><button class="tg" data-g="gPrev"></button></div>'+
    '<div class="sr"><div>Sunet și vibrație la comandă</div><button class="tg" data-g="gSnd"></button></div>'+
    '<div class="g-last"></div><div class="g-dbg"></div></div></div>'+
    '<div class="g-list">'+LIST.map(function(g){return '<div><b>'+g[0]+'</b><span><i>'+g[1]+'</i><small>'+g[2]+'</small></span></div>'}).join('')+'</div>'+
    '<p class="g-priv">🔒 Imaginile camerei nu se salvează și nu se trimit nicăieri: recunoașterea mâinii rulează doar pe telefon. Camera se oprește când ieși din aplicație sau se stinge ecranul. Funcționează de la ~0,5 până la ~2 m, cu lumină bună. Aici, pe ecranul de test, gesturile doar se afișează; ✊ pumnul te duce înapoi la ceas.</p></div>';
  var big=root.querySelector('.g-cam canvas'),dbg=root.querySelector('.g-dbg');
  root.querySelectorAll('[data-g]').forEach(function(b){b.onclick=function(e){e.stopPropagation();var k=b.dataset.g;
    if(k==='gest')set(!S.gest);else{S[k]=!S[k];A.save();paintBox()}view()}});
  function view(){
    root.querySelectorAll('[data-g]').forEach(function(b){b.classList.toggle('on',!!S[b.dataset.g])});
    root.querySelector('.g-s').textContent=state==='on'?'✓ '+statusTxt:state==='load'?'⏳ '+statusTxt:'oprit – camera nu e folosită';
    root.querySelector('.g-st').textContent=state==='on'?(handOn?'✋ te văd':'arată-mi mâna'):state==='load'?'⏳ '+statusTxt:'camera e oprită';
    root.querySelector('.g-last').innerHTML=lastGesture?'Ultimul gest: <b>'+lastGesture+'</b>':'';
    if(state!=='on'){var x=big.getContext('2d');x.fillStyle='#111';x.fillRect(0,0,big.width,big.height);dbg.textContent=''}
  }
  view.frame=function(f){draw(big,f);var i=f.info;
    dbg.textContent=i?('ciupit '+i.ratio.toFixed(2)+' · degete '+i.fingers+(i.thumb?'+👍':'')+' · '+i.pose+' · '+Math.round(i.ms||0)+' ms ('+GC.delegate+')'):'nicio mână'};
  testView=view;view();paintBox();
  return {destroy:function(){testView=null;paintBox()}};
}});

if(S.gest&&document.visibilityState!=='hidden')start();else paintBox();
})();
