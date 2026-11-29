/* Pauze sănătoase la birou: mișcare, apă, ochi (regula 20-20-20) */
(function(){
'use strict';
var A=window.APP;if(!A)return;
var S=A.S,$=A.$,$$=A.$$,pad=A.pad;

var DEFB={on:true,from:9,to:18,wk:true,snd:true,pomo:true,bar:true,
  st:{on:true,min:45},wa:{on:true,min:60},ey:{on:true,min:20},
  stats:{d:'',st:0,wa:0,ey:0}};
S.br=Object.assign({},DEFB,S.br||{});
['st','wa','ey'].forEach(function(k){S.br[k]=Object.assign({},DEFB[k],S.br[k]||{})});
S.br.stats=Object.assign({},DEFB.stats,S.br.stats||{});

var TYPES={
  st:{ic:'🧘',name:'Mișcare',title:'Ridică-te puțin',sec:30,ivs:[30,45,60,90],
    tips:['Ridică-te și întinde brațele sus, deasupra capului.','Rotește umerii înapoi de 10 ori, apoi înainte.','Înclină capul ușor spre stânga, apoi spre dreapta, câte 5 secunde.',
      'Fă câțiva pași: mergi până la geam sau la bucătărie.','Întinde încheieturile: palma în față, trage ușor degetele spre tine.','Îndreaptă spatele, lasă umerii jos și respiră adânc de 5 ori.',
      'Rotește gleznele și încheieturile, câte 10 ture.','Împreunează mâinile la spate și deschide pieptul.']},
  wa:{ic:'💧',name:'Apă',title:'Bea un pahar de apă',sec:0,ivs:[30,45,60,90],
    tips:['Un pahar de apă acum te ține concentrat mai mult.','Hidratarea ajută împotriva durerilor de cap.','Dacă tot te ridici, umple și sticla.']},
  ey:{ic:'👀',name:'Ochi',title:'Odihnește-ți ochii',sec:20,ivs:[20,30,45],
    tips:['Privește ceva aflat la cel puțin 6 metri, timp de 20 de secunde.','Uită-te pe geam, cât mai departe. Clipește des.']}
};
var ORDER=['st','wa','ey'];
var next={},showing=null,snoozed={};
function now(){return Date.now()}
function today(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function stats(){if(S.br.stats.d!==today())S.br.stats={d:today(),st:0,wa:0,ey:0};return S.br.stats}
function resched(k,ms){next[k]=now()+(ms!=null?ms:S.br[k].min*60000)}
ORDER.forEach(function(k){resched(k)});
A.BR={next:next}; // pentru verificare
function workTime(d){
  d=d||new Date();var day=d.getDay(),h=d.getHours()+d.getMinutes()/60;
  if(S.br.wk&&(day===0||day===6))return false;
  return h>=S.br.from&&h<S.br.to;
}
function pomoBusy(){var T=A.T;return S.br.pomo&&T&&T.po&&T.po.run&&T.po.ph==='work'}

/* ---------- sunet blând ---------- */
var actx=null;
function unlock(){try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
document.addEventListener('pointerdown',unlock,{passive:true});
function chime(){
  if(navigator.vibrate)try{navigator.vibrate([150,100,150])}catch(e){}
  if(!S.br.snd||!actx)return;
  var t=actx.currentTime;[[660,0],[880,.18],[1320,.36]].forEach(function(n){
    var o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=n[0];
    g.gain.setValueAtTime(.0001,t+n[1]);g.gain.exponentialRampToValueAtTime(.3,t+n[1]+.03);g.gain.exponentialRampToValueAtTime(.0001,t+n[1]+.9);
    o.connect(g);g.connect(actx.destination);o.start(t+n[1]);o.stop(t+n[1]+1)});
}

/* ---------- fereastra de reamintire ---------- */
var ov=document.createElement('div');ov.id='brk';ov.hidden=true;document.body.appendChild(ov);
var tipI={st:Math.floor(Math.random()*8),wa:0,ey:0};
function show(k,manual){
  var t=TYPES[k];showing={k:k,t0:now(),left:t.sec,run:false};
  var tip=t.tips[tipI[k]++%t.tips.length];
  ov.className='b-'+k;
  ov.innerHTML='<div class="bk-card"><div class="bk-ic">'+t.ic+'</div><h2>'+t.title+'</h2><p>'+tip+'</p>'+
    (t.sec?'<div class="bk-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg"/></svg><b>'+t.sec+'</b></div>':'')+
    '<div class="bk-btns">'+(t.sec?'<button class="mb pri" id="bkgo">▶ Pornește '+t.sec+' s</button>':'<button class="mb pri" id="bkok">✓ Am băut</button>')+
    '<button class="mb" id="bksn">⏰ Peste 5 min</button><button class="mb" id="bksk">Sari peste</button></div></div>';
  ov.hidden=false;A.updateWidgets();if(!manual)chime();
  var go=$('#bkgo',ov);
  if(go)go.onclick=function(){showing.run=true;showing.end=now()+t.sec*1000;go.disabled=true;go.textContent='… '+(k==='ey'?'privește departe':'mișcă-te')};
  if($('#bkok',ov))$('#bkok',ov).onclick=function(){done(true)};
  $('#bksn',ov).onclick=function(){hide();resched(k,5*60000);A.toast('Îți amintesc peste 5 minute')};
  $('#bksk',ov).onclick=function(){hide();resched(k)};
}
function hide(){ov.hidden=true;ov.innerHTML='';showing=null;A.updateWidgets();if(view)view()}
function done(ok){
  var k=showing.k;if(ok){stats()[k]++;A.save()}
  if(ok&&TYPES[k].sec){chime()}
  hide();resched(k);
  if(ok)A.toast({st:'Bravo! 💪',wa:'Bravo! 💧 '+stats().wa+' pahare azi',ey:'Ochii îți mulțumesc 👀'}[k]);
}

/* ---------- verificare în fiecare secundă ---------- */
setInterval(function(){
  var t=now();
  if(showing){
    if(showing.run){var left=Math.max(0,Math.ceil((showing.end-t)/1000)),b=$('.bk-ring b',ov),fg=$('.bk-ring .fg',ov);
      if(b)b.textContent=left;if(fg)fg.style.strokeDashoffset=(276.5*(1-left/TYPES[showing.k].sec)).toFixed(1);
      if(t>=showing.end)done(true)}
    else if(t-showing.t0>3*60000){var k0=showing.k;hide();resched(k0)} /* ignorat 3 minute: se închide singur */
    return;
  }
  if(!S.br.on||!workTime()){ORDER.forEach(function(k){if(next[k]<t+S.br[k].min*60000-1000)resched(k)});return}
  if(pomoBusy())return;
  for(var i=0;i<ORDER.length;i++){var k=ORDER[i];if(S.br[k].on&&t>=next[k]){show(k);ORDER.forEach(function(o){if(o!==k&&next[o]-t<60000)next[o]=t+60000});break}}
},1000);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&!showing){var t=now();ORDER.forEach(function(k){if(next[k]<t-10*60000)resched(k)})}});

/* ---------- setări + statistici (mod și panou) ---------- */
var view=null;
function nextIn(k){var m=Math.max(0,Math.round((next[k]-now())/60000));return m<1?'acum':m+' min'}
function chips(list,cur,attr){return '<div class="seg">'+list.map(function(o){return '<button data-'+attr+'="'+o[0]+'" class="'+(String(cur)===String(o[0])?'on':'')+'">'+o[1]+'</button>'}).join('')+'</div>'}
function tg(id,on,t,s){return '<div class="sr"><div>'+t+(s?'<small>'+s+'</small>':'')+'</div><button class="tg'+(on?' on':'')+'" data-tg="'+id+'"></button></div>'}
function render(root){
  function draw(){
    var st=stats(),wt=workTime(),h='';
    h+='<div class="bk-stats"><div><b>'+st.st+'</b><small>🧘 pauze</small></div><div><b>'+st.wa+'</b><small>💧 pahare</small></div><div><b>'+st.ey+'</b><small>👀 ochi</small></div></div>';
    h+='<div class="bk-now">'+(!S.br.on?'Reamintirile sunt oprite.':!wt?'În afara programului: reamintirile pornesc la '+pad(S.br.from)+':00.':pomoBusy()?'🍅 Pomodoro în lucru – aștept să se termine.':'Următoarele: '+ORDER.filter(function(k){return S.br[k].on}).map(function(k){return TYPES[k].ic+' '+nextIn(k)}).join(' · '))+'</div>';
    h+=tg('on',S.br.on,'Reamintiri active');
    ORDER.forEach(function(k){var t=TYPES[k];
      h+='<div class="bk-t"><div class="sr"><div>'+t.ic+' '+t.name+'<small>'+({st:'întinderi și câțiva pași',wa:'un pahar de apă',ey:'privește departe 20 de secunde'})[k]+'</small></div><button class="tg'+(S.br[k].on?' on':'')+'" data-tk="'+k+'"></button></div>'+
        '<div class="bk-row"><span>la fiecare</span>'+chips(t.ivs.map(function(m){return [m,m===90?'1h30':m===60?'1 h':m+' min']}),S.br[k].min,'iv-'+k)+'<button class="mb bk-try" data-try="'+k+'">Acum</button></div></div>'});
    h+='<div class="cat">Program</div>';
    h+='<div class="sr"><div>Încep la</div>'+chips([[7,'7'],[8,'8'],[9,'9'],[10,'10']],S.br.from,'fr')+'</div>';
    h+='<div class="sr"><div>Termin la</div>'+chips([[16,'16'],[17,'17'],[18,'18'],[19,'19'],[20,'20']],S.br.to,'to')+'</div>';
    h+=tg('wk',S.br.wk,'Doar luni–vineri');
    h+=tg('pomo',S.br.pomo,'Nu întrerupe Pomodoro','aștept să se termine sesiunea de lucru');
    h+=tg('snd',S.br.snd,'Sunet','un clopoțel discret; vibrează oricum');
    h+=tg('bar',S.br.bar,'Arată în bara ceasului','cât mai e până la următoarea pauză');
    root.innerHTML='<div class="bk-set">'+h+'</div>';
    $$('[data-tg]',root).forEach(function(b){b.onclick=function(){var k=b.dataset.tg;S.br[k]=!S.br[k];A.save();if(k==='on'&&S.br.on)ORDER.forEach(function(x){resched(x)});A.updateWidgets();draw()}});
    $$('[data-tk]',root).forEach(function(b){b.onclick=function(){var k=b.dataset.tk;S.br[k].on=!S.br[k].on;resched(k);A.save();draw()}});
    ORDER.forEach(function(k){$$('[data-iv-'+k+']',root).forEach(function(b){b.onclick=function(){S.br[k].min=+b.getAttribute('data-iv-'+k);resched(k);A.save();draw()}})});
    $$('[data-fr]',root).forEach(function(b){b.onclick=function(){S.br.from=+b.dataset.fr;A.save();draw()}});
    $$('[data-to]',root).forEach(function(b){b.onclick=function(){S.br.to=+b.dataset.to;A.save();draw()}});
    $$('[data-try]',root).forEach(function(b){b.onclick=function(){show(b.dataset.try,true)}});
  }
  draw();view=draw;
  var last=-1;
  return {tick:function(d,p){if(p.s===0&&p.m!==last){last=p.m;draw()}},destroy:function(){if(view===draw)view=null}};
}

A.mode({id:'pauze',name:'Pauze sănătoase',icon:'🧘',desc:'mișcare, apă, ochi',init:function(root){
  root.innerHTML='<div class="mw bk-mw"><h2 class="bk-h">🧘 Pauze sănătoase</h2><div class="bk-in"></div></div>';
  return render($('.bk-in',root));
}});
A.widget(function(){
  if(!S.br.on||!S.br.bar||!workTime()||showing)return '';
  var best=null;ORDER.forEach(function(k){if(S.br[k].on&&(best===null||next[k]<next[best]))best=k});
  if(!best)return '';var n=nextIn(best);return TYPES[best].ic+(n==='acum'?' acum':' în '+n);
},{title:'🧘 Pauze sănătoase',render:render});
})();
