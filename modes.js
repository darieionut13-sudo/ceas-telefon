/* Moduri suplimentare: Vreme, Azi, Evenimente, Cronometru, Radio, Ramă foto, Lumină de veghe */
(function(){
'use strict';
const A=window.APP,S=A.S,RO=window.RO,$=A.$,$$=A.$$,pad=A.pad;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const def=(k,v)=>{if(S[k]===undefined||S[k]===null&&v!==null)S[k]=v;return S[k]};
const sod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const daysTo=(a,b)=>Math.round((sod(b)-sod(a))/864e5);
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
let view=null; // modul activ care vrea refresh la date noi
const hooks=new Set();
const refresh=()=>{if(view&&view.refresh)view.refresh();hooks.forEach(f=>f());A.updateWidgets()};
const PAN=[{title:'🌤️ Vremea',render:pWx},{title:'📅 Azi',render:pToday},{title:'🎂 Evenimente',render:pEv},{title:'⏱️ Cronometru',render:pTimer},{title:'📻 Radio',render:pRadio}];let wn=0;
const W=f=>A.widget(f,PAN[wn++]);
function chips(list,cur,attr){return '<div class="seg">'+list.map(o=>'<button data-'+attr+'="'+o[0]+'" class="'+(String(cur)===String(o[0])?'on':'')+'">'+o[1]+'</button>').join('')+'</div>'}
function tgl(id,on,t,s){return '<div class="sr"><div>'+t+(s?'<small>'+s+'</small>':'')+'</div><button class="tg'+(on?' on':'')+'" id="'+id+'"></button></div>'}

/* =========================================================
   SUNET (alarme)
   ========================================================= */
let actx=null,ringT=null;
function ensureAudio(){try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
function beep(f,dur,when){const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=f;
  g.gain.setValueAtTime(0.0001,when);g.gain.exponentialRampToValueAtTime(0.5,when+0.02);g.gain.exponentialRampToValueAtTime(0.0001,when+dur);
  o.connect(g);g.connect(actx.destination);o.start(when);o.stop(when+dur+0.05)}
function stopRing(){clearInterval(ringT);ringT=null}
function ring(msg,times){
  ensureAudio();stopRing();let n=0;
  const once=()=>{if(actx){const t=actx.currentTime;[0,.22,.44].forEach(o=>beep(988,.16,t+o))}
    if(navigator.vibrate)navigator.vibrate([300,120,300]);if(++n>=times)stopRing()};
  once();ringT=setInterval(once,1600);
  A.sheet('⏰ '+msg,'<div class="ring"><div class="ring-ic">⏰</div><p>'+esc(msg)+'</p><button class="mb pri big" id="rstop">Oprește</button></div>',b=>{
    $('#rstop',b).onclick=()=>{stopRing();A.closePanel()}});
}
document.getElementById('pc').addEventListener('click',stopRing);

/* =========================================================
   1. VREME  (Open-Meteo, fără cont)
   ========================================================= */
const WMO={0:['☀️','Senin'],1:['🌤️','Predominant senin'],2:['⛅','Parțial noros'],3:['☁️','Înnorat'],45:['🌫️','Ceață'],48:['🌫️','Ceață cu chiciură'],
51:['🌦️','Burniță slabă'],53:['🌦️','Burniță'],55:['🌧️','Burniță deasă'],56:['🌧️','Burniță înghețată'],57:['🌧️','Burniță înghețată'],
61:['🌧️','Ploaie slabă'],63:['🌧️','Ploaie'],65:['🌧️','Ploaie puternică'],66:['🌧️','Ploaie înghețată'],67:['🌧️','Ploaie înghețată'],
71:['🌨️','Ninsoare slabă'],73:['🌨️','Ninsoare'],75:['❄️','Ninsoare abundentă'],77:['🌨️','Grăunțe de zăpadă'],
80:['🌦️','Averse slabe'],81:['🌧️','Averse'],82:['⛈️','Averse puternice'],85:['🌨️','Averse de ninsoare'],86:['❄️','Averse de ninsoare'],
95:['⛈️','Furtună'],96:['⛈️','Furtună cu grindină'],99:['⛈️','Furtună cu grindină']};
const wmo=(c,day)=>{const w=WMO[c]||['🌡️','—'];return (day===0&&c<=2)?[c===2?'☁️':'🌙',w[1]]:w};
def('city',null);def('wx',null);
let wxBusy=false,wxErr='';
function fetchWx(force){
  if(!S.city||wxBusy)return;
  const k=S.city.lat+','+S.city.lon;
  if(!force&&S.wx&&S.wx.k===k&&Date.now()-S.wx.t<20*60000)return;
  wxBusy=true;
  const u='https://api.open-meteo.com/v1/forecast?latitude='+S.city.lat+'&longitude='+S.city.lon+
    '&current=temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m'+
    '&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'+
    '&forecast_days=6&timezone=auto';
  fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{
    S.wx={t:Date.now(),k:k,d:j};wxErr='';A.save();refresh();
  }).catch(()=>{wxErr='Nu am putut actualiza vremea (fără internet?)';if(view&&view.refresh)view.refresh()}).finally(()=>{wxBusy=false});
}
setInterval(()=>fetchWx(false),60000);
setTimeout(()=>fetchWx(false),1500);

function citySheet(){
  A.sheet('Alege orașul','<input class="inp" id="cq" placeholder="Scrie orașul (ex. Iași, Cluj-Napoca)" autocomplete="off"><div id="cres" class="lst"></div><div class="sr"><div>Sau folosește locația telefonului</div><button class="mb" id="cgeo">📍 Locația mea</button></div>',b=>{
    const q=$('#cq',b),res=$('#cres',b);let t;
    q.oninput=()=>{clearTimeout(t);const v=q.value.trim();if(v.length<2){res.innerHTML='';return}
      t=setTimeout(()=>{res.innerHTML='<div class="muted">Caut…</div>';
        fetch('https://geocoding-api.open-meteo.com/v1/search?count=8&language=ro&name='+encodeURIComponent(v)).then(r=>r.json()).then(j=>{
          const L=j.results||[];if(!L.length){res.innerHTML='<div class="muted">Niciun rezultat</div>';return}
          res.innerHTML=L.map((c,i)=>'<button class="li" data-i="'+i+'"><b>'+esc(c.name)+'</b><small>'+esc([c.admin1,c.country].filter(Boolean).join(', '))+'</small></button>').join('');
          $$('button',res).forEach(bt=>bt.onclick=()=>{const c=L[+bt.dataset.i];S.city={name:c.name,lat:+c.latitude.toFixed(3),lon:+c.longitude.toFixed(3)};A.save();A.closePanel();fetchWx(true);refresh()});
        }).catch(()=>{res.innerHTML='<div class="muted">Fără conexiune la internet</div>'})},400)};
    setTimeout(()=>q.focus(),300);
    $('#cgeo',b).onclick=()=>{if(!navigator.geolocation){A.toast('Locația nu e disponibilă');return}
      A.toast('Caut locația…');
      navigator.geolocation.getCurrentPosition(p=>{S.city={name:'Locația mea',lat:+p.coords.latitude.toFixed(3),lon:+p.coords.longitude.toFixed(3)};A.save();A.closePanel();fetchWx(true);refresh()},
        ()=>A.toast('Nu am primit acces la locație – caută orașul'),{timeout:15000,maximumAge:3600000})};
  });
}
W(()=>{
  if(!S.wWeather||!S.wx||!S.city)return '';const c=S.wx.d.current;
  return wmo(c.weather_code,c.is_day)[0]+' '+Math.round(c.temperature_2m)+'° '+esc(S.city.name);
});
const ZS=A.ZS;
A.mode({id:'vreme',name:'Vreme',icon:'🌤️',desc:'acum și 5 zile',init(root){
  root.innerHTML='<div class="mw vr"></div>';const w=$('.mw',root);
  function draw(){
    if(!S.city){w.innerHTML='<div class="empty"><div class="em">🌤️</div><p>Alege orașul ca să vezi vremea</p><button class="mb pri" id="vcity">Alege orașul</button></div>';$('#vcity',w).onclick=citySheet;return}
    if(!S.wx||S.wx.k!==S.city.lat+','+S.city.lon){w.innerHTML='<div class="empty"><div class="em">⏳</div><p>'+(wxErr||'Se încarcă vremea pentru '+esc(S.city.name)+'…')+'</p><button class="mb" id="vcity">Schimbă orașul</button></div>';$('#vcity',w).onclick=citySheet;fetchWx(false);return}
    const d=S.wx.d,c=d.current,dl=d.daily,ic=wmo(c.weather_code,c.is_day);
    const nowIso=c.time.slice(0,13);let hi=d.hourly.time.findIndex(t=>t.slice(0,13)>=nowIso);if(hi<0)hi=0;
    let hours='';for(let i=hi+1;i<Math.min(hi+13,d.hourly.time.length);i++){hours+='<div class="vh"><small>'+d.hourly.time[i].slice(11,16)+'</small><span>'+wmo(d.hourly.weather_code[i],d.hourly.is_day[i])[0]+'</span><b>'+Math.round(d.hourly.temperature_2m[i])+'°</b></div>'}
    let days='';for(let i=0;i<Math.min(6,dl.time.length);i++){const dt=new Date(dl.time[i]+'T12:00');
      days+='<div class="vd"><b>'+(i===0?'Azi':i===1?'Mâine':ZS[dt.getDay()].charAt(0)+ZS[dt.getDay()].slice(1).toLowerCase())+'</b><span>'+wmo(dl.weather_code[i],1)[0]+'</span><div><b>'+Math.round(dl.temperature_2m_max[i])+'°</b> <small>'+Math.round(dl.temperature_2m_min[i])+'°</small></div><small class="rain">☔ '+(dl.precipitation_probability_max[i]==null?'–':dl.precipitation_probability_max[i])+'%</small></div>'}
    const upd=new Date(S.wx.t);
    w.innerHTML='<div class="vr-top"><div class="vr-now"><div class="vr-ic">'+ic[0]+'</div><div><div class="vr-t">'+Math.round(c.temperature_2m)+'°</div><div class="vr-d">'+ic[1]+'</div></div></div>'+
      '<div class="vr-meta"><button class="vr-city noui" id="vcity">📍 '+esc(S.city.name)+' ✎</button><div>Se simte ca '+Math.round(c.apparent_temperature)+'°</div><div>💧 '+c.relative_humidity_2m+'% · 💨 '+Math.round(c.wind_speed_10m)+' km/h</div>'+
      '<div>🌅 '+dl.sunrise[0].slice(11,16)+' · 🌇 '+dl.sunset[0].slice(11,16)+'</div><div class="muted sm">'+(wxErr?'⚠ '+wxErr:'actualizat la '+hm(upd))+'</div></div></div>'+
      '<div class="vr-hours">'+hours+'</div><div class="vr-days">'+days+'</div>';
    $('#vcity',w).onclick=citySheet;
  }
  view={refresh:draw};draw();fetchWx(false);
  return {destroy(){view=null}};
}});

/* =========================================================
   9. AZI  (sărbători, onomastici, luna, proverb)
   ========================================================= */
W(()=>{
  if(!S.wToday)return '';const r=RO.day(new Date());
  if(r.hol.length)return r.hol[0].ic+' '+esc(r.hol[0].n);
  if(r.names.length)return '🎂 La mulți ani: '+esc(r.names.slice(0,4).join(', '))+(r.names.length>4?'…':'');
  return '';
});
A.mode({id:'azi',name:'Azi',icon:'📅',desc:'sărbători, onomastici, luna',init(root){
  root.innerHTML='<div class="mw az"></div>';const w=$('.mw',root);let lastKey='';
  function draw(){
    const d=new Date(),r=RO.day(d),y=d.getFullYear(),nl=RO.nextLegal(d),mo=RO.moon(d);lastKey=d.toDateString();
    const dy=RO.dayOfYear(d),tot=((y%4===0&&y%100!==0)||y%400===0)?366:365;
    const up=RO.holidays(y).concat(RO.holidays(y+1)).filter(h=>sod(h.d)>sod(d)).slice(0,4);
    let sun='';if(S.wx&&S.wx.d&&S.wx.d.daily)sun='<div>🌅 Răsărit '+S.wx.d.daily.sunrise[0].slice(11,16)+' · 🌇 Apus '+S.wx.d.daily.sunset[0].slice(11,16)+'</div>';
    let h='<div class="az-head"><div class="az-dn">'+A.ZILE[d.getDay()]+'</div><div class="az-big">'+d.getDate()+' '+A.LUNI[d.getMonth()]+' '+y+'</div>'+
      '<div class="muted">Ziua '+dy+' din '+tot+' · Săptămâna '+RO.week(d)+' · au mai rămas '+RO.zile(tot-dy)+'</div></div><div class="az-grid">';
    r.hol.forEach(x=>{h+='<div class="card2 hl"><div class="ci">'+x.ic+'</div><div><b>'+esc(x.n)+'</b><small>'+(x.legal?'Zi liberă legală':'Sărbătoare')+'</small></div></div>'});
    if(r.saint||r.names.length)h+='<div class="card2"><div class="ci">🕯️</div><div><b>'+esc(r.saint||'Floriile')+'</b>'+(r.names.length?'<small>La mulți ani: '+esc(r.names.join(', '))+'</small>':'')+'</div></div>';
    else h+='<div class="card2"><div class="ci">🕯️</div><div><b>Nicio sărbătoare mare azi</b><small>Onomastici importante: '+(()=>{for(let i=1;i<60;i++){const n=new Date(y,d.getMonth(),d.getDate()+i),q=RO.day(n);if(q.names.length)return esc(q.names.slice(0,3).join(', '))+' – '+n.getDate()+' '+A.LUNI[n.getMonth()]+' ('+RO.zile(i)+')'}return '—'})()+'</small></div></div>';
    if(nl){const n=daysTo(d,nl.d);h+='<div class="card2"><div class="ci">'+nl.ic+'</div><div><b>Următoarea zi liberă: '+esc(nl.n)+'</b><small>'+A.ZILE[nl.d.getDay()].toLowerCase()+', '+nl.d.getDate()+' '+A.LUNI[nl.d.getMonth()]+' · '+(n===1?'mâine':'în '+RO.zile(n))+'</small></div></div>'}
    h+='<div class="card2"><div class="ci">'+mo.icon+'</div><div><b>'+mo.name+'</b><small>luminată '+mo.ill+'%</small>'+sun.replace('<div>','<small>').replace('</div>','</small>')+'</div></div>';
    h+='<div class="card2 pv"><div class="ci">💬</div><div><b>„'+esc(RO.proverb(d))+'”</b><small>Proverbul zilei</small></div></div>';
    h+='<div class="card2"><div class="ci">🗓️</div><div><b>Urmează</b>'+up.map(x=>'<small>'+x.ic+' '+x.d.getDate()+' '+A.LS[x.d.getMonth()].toLowerCase()+' – '+esc(x.n)+(x.legal?' (liber)':'')+'</small>').join('')+'</div></div>';
    w.innerHTML=h+'</div>';
  }
  view={refresh:draw};draw();
  return {tick(d,p,sc){if(sc&&d.toDateString()!==lastKey)draw()},destroy(){view=null}};
}});

/* =========================================================
   7. EVENIMENTE  (numărătoare inversă, setate de utilizator)
   ========================================================= */
(function seed(){
  if(S.events)return;const y=new Date().getFullYear();
  S.events=[{id:1,name:'Crăciunul',date:y+'-12-25',time:'',yearly:true,ic:'🎄'},{id:2,name:'Anul Nou',date:(y+1)+'-01-01',time:'',yearly:true,ic:'🎆'}];A.save();
})();
function nextOcc(ev,now){
  const p=ev.date.split('-').map(Number),t=(ev.time||'').split(':').map(Number),hasT=!!ev.time;
  const mk=y=>new Date(y,p[1]-1,p[2],hasT?t[0]:0,hasT?t[1]:0);
  let o=ev.yearly?mk(now.getFullYear()):mk(p[0]);
  if(ev.yearly&&(hasT?o<now:sod(o)<sod(now)))o=mk(now.getFullYear()+1);
  return o;
}
function evSorted(now){
  return S.events.map(e=>{const o=nextOcc(e,now),past=e.time?o<now:sod(o)<sod(now);return {e:e,o:o,past:past,dd:daysTo(now,o)}})
    .sort((a,b)=>(a.past-b.past)||(a.past?b.o-a.o:a.o-b.o));
}
W(()=>{
  if(!S.wEvent||!S.events.length)return '';const L=evSorted(new Date()).filter(x=>!x.past);if(!L.length)return '';
  const x=L[0];return x.e.ic+' '+esc(x.e.name)+' '+(x.dd===0?'azi!':x.dd===1?'mâine':'în '+RO.zile(x.dd));
});
const EMO=['🎂','🎄','🎆','🎉','❤️','💍','✈️','🏖️','🎓','⚽','🎁','⭐','👶','🐣','🏥','📅','🎵','🚗'];
function evSheet(ev,done){
  const isNew=!ev;ev=ev||{id:Date.now(),name:'',date:'',time:'',yearly:true,ic:'🎂'};let ic=ev.ic,yearly=ev.yearly;
  A.sheet(isNew?'Eveniment nou':'Editează evenimentul',
    '<label class="fl2">Nume<input class="inp" id="en" maxlength="40" placeholder="ex. Ziua Mariei" value="'+esc(ev.name)+'"></label>'+
    '<div class="fr"><label class="fl2">Data<input class="inp" type="date" id="ed" value="'+esc(ev.date)+'"></label><label class="fl2">Ora (opțional)<input class="inp" type="time" id="et" value="'+esc(ev.time)+'"></label></div>'+
    tgl('ey',yearly,'Se repetă în fiecare an','zile de naștere, aniversări, sărbători')+
    '<div class="fl2">Simbol</div><div class="emo">'+EMO.map(e=>'<button data-e="'+e+'" class="'+(e===ic?'on':'')+'">'+e+'</button>').join('')+'</div>'+
    '<div class="btns"><button class="mb pri" id="esave">Salvează</button>'+(isNew?'':'<button class="mb danger" id="edel">Șterge</button>')+'</div>',b=>{
    $$('.emo button',b).forEach(x=>x.onclick=()=>{ic=x.dataset.e;$$('.emo button',b).forEach(y=>y.classList.toggle('on',y===x))});
    $('#ey',b).onclick=function(){yearly=!yearly;this.classList.toggle('on',yearly)};
    $('#esave',b).onclick=()=>{const n=$('#en',b).value.trim(),dt=$('#ed',b).value;
      if(!n){A.toast('Scrie un nume');return}if(!/^\d{4}-\d{2}-\d{2}$/.test(dt)){A.toast('Alege data');return}
      Object.assign(ev,{name:n,date:dt,time:$('#et',b).value||'',yearly:yearly,ic:ic});
      if(isNew)S.events.push(ev);A.save();A.closePanel();done()};
    if(!isNew){let sure=false;$('#edel',b).onclick=function(){if(!sure){sure=true;this.textContent='Sigur? Apasă din nou';return}
      S.events=S.events.filter(x=>x!==ev);A.save();A.closePanel();done()}}
  });
}
A.mode({id:'evenimente',name:'Evenimente',icon:'🎂',desc:'numărătoare inversă',init(root){
  root.innerHTML='<div class="mw ev"><div class="ev-hero"></div><div class="ev-side"><div class="ev-list"></div><button class="mb pri" id="evadd">+ Adaugă eveniment</button></div></div>';
  const hero=$('.ev-hero',root),list=$('.ev-list',root);let L=[];
  function draw(){
    const now=new Date();L=evSorted(now);
    list.innerHTML=L.length?L.map((x,i)=>'<button class="ev-it'+(x.past?' past':'')+'" data-i="'+i+'"><span class="ei">'+x.e.ic+'</span><span class="en"><b>'+esc(x.e.name)+'</b><small>'+x.o.getDate()+' '+A.LUNI[x.o.getMonth()]+(x.e.yearly?'':' '+x.o.getFullYear())+(x.e.time?' · '+x.e.time:'')+(x.e.yearly?' · anual':'')+'</small></span><span class="ed">'+(x.past?'a trecut':x.dd===0?'azi':x.dd===1?'mâine':'în '+RO.zile(x.dd))+'</span></button>').join('')
      :'<div class="muted">Niciun eveniment. Adaugă unul!</div>';
    $$('.ev-it',list).forEach(b=>b.onclick=()=>evSheet(L[+b.dataset.i].e,draw));
    tick(now);
  }
  function tick(now){
    const x=L.filter(z=>!z.past)[0];
    if(!x){hero.innerHTML='<div class="ev-ic">📅</div><div class="ev-name">Niciun eveniment viitor</div>';return}
    let ms=x.o-now,body;
    if(!x.e.time&&x.dd===0)body='<div class="ev-today">Este azi! 🎉</div>';
    else if(x.e.time&&ms<=0)body='<div class="ev-today">Acum! 🎉</div>';
    else{if(!x.e.time)ms=sod(x.o)-now;const s=Math.floor(ms/1000),D=Math.floor(s/86400),H=Math.floor(s/3600)%24,M=Math.floor(s/60)%60,Sx=s%60;
      body='<div class="ev-cd">'+(D?'<div><b>'+D+'</b><small>'+(D===1?'zi':'zile')+'</small></div>':'')+'<div><b>'+pad(H)+'</b><small>ore</small></div><div><b>'+pad(M)+'</b><small>min</small></div><div><b>'+pad(Sx)+'</b><small>sec</small></div></div>'}
    hero.innerHTML='<div class="ev-ic">'+x.e.ic+'</div><div class="ev-name">'+esc(x.e.name)+'</div>'+body+'<div class="muted">'+A.ZILE[x.o.getDay()].toLowerCase()+', '+x.o.getDate()+' '+A.LUNI[x.o.getMonth()]+' '+x.o.getFullYear()+(x.e.time?' · '+x.e.time:'')+'</div>';
  }
  $('#evadd',root).onclick=()=>evSheet(null,draw);
  draw();let lk=new Date().toDateString();
  return {tick(d,p,sc){if(!sc)return;if(d.toDateString()!==lk){lk=d.toDateString();draw()}else tick(d)}};
}});

/* =========================================================
   5. CRONOMETRU / TEMPORIZATOR / POMODORO
   ========================================================= */
const T={tab:'tm',sw:{run:false,t0:0,acc:0,laps:[]},tm:{run:false,end:0,dur:300000,rem:300000},po:{run:false,end:0,ph:'work',rem:25*60000,n:0}};
A.T=T; // folosit de pauze.js ca să nu întrerupă Pomodoro
const PO={work:25,short:5,long:15};
const fmt=(ms,cs)=>{ms=Math.max(0,ms);const t=cs?Math.floor(ms/10):Math.ceil(ms/1000)*100,h=Math.floor(t/360000),m=Math.floor(t/6000)%60,s=Math.floor(t/100)%60;
  return (h?h+':'+pad(m):pad(m))+':'+pad(s)+(cs?'<small>.'+pad(t%100)+'</small>':'')};
const swNow=()=>T.sw.acc+(T.sw.run?Date.now()-T.sw.t0:0);
const tmRem=()=>T.tm.run?T.tm.end-Date.now():T.tm.rem;
const poRem=()=>T.po.run?T.po.end-Date.now():T.po.rem;
function poNext(){
  if(T.po.ph==='work'){T.po.n++;T.po.ph=T.po.n%4===0?'long':'short'}else T.po.ph='work';
  T.po.rem=PO[T.po.ph]*60000;
}
setInterval(()=>{
  const now=Date.now();
  if(T.tm.run&&now>=T.tm.end){T.tm.run=false;T.tm.rem=0;ring('Timpul a expirat!',20);if(tmView)tmView()}
  if(T.po.run&&now>=T.po.end){const was=T.po.ph;poNext();T.po.end=now+T.po.rem;ring(was==='work'?'Gata! Ia o pauză ☕':'Pauza s-a terminat – înapoi la lucru 💪',4);if(tmView)tmView()}
},250);
W(()=>{
  if(T.tm.run)return '⏳ '+fmt(tmRem()).replace(/<[^>]+>/g,'');
  if(T.po.run)return '🍅 '+fmt(poRem()).replace(/<[^>]+>/g,'');
  if(T.sw.run)return '⏱️ cronometru pornit';return '';
});
let tmView=null;
A.mode({id:'timer',name:'Cronometru',icon:'⏱️',desc:'temporizator și Pomodoro',smooth:true,init(root){
  root.innerHTML='<div class="mw tmw"><div class="tabs"><button data-t="sw">Cronometru</button><button data-t="tm">Temporizator</button><button data-t="po">Pomodoro</button></div><div class="tb"></div></div>';
  const tb=$('.tb',root);let disp=null;
  $$('.tabs button',root).forEach(b=>b.onclick=()=>{T.tab=b.dataset.t;draw()});
  function draw(){
    $$('.tabs button',root).forEach(b=>b.classList.toggle('on',b.dataset.t===T.tab));
    if(T.tab==='sw'){
      tb.innerHTML='<div class="big" id="d"></div><div class="row"><button class="mb pri" id="ss">'+(T.sw.run?'Stop':'Start')+'</button><button class="mb" id="lap"'+(T.sw.run?'':' disabled')+'>Tur</button><button class="mb" id="rs">Reset</button></div><div class="laps">'+
        T.sw.laps.map((l,i)=>'<div><span>Tur '+(i+1)+'</span><span>+'+fmt(l-(T.sw.laps[i-1]||0),true).replace(/<[^>]+>/g,'')+'</span><b>'+fmt(l,true).replace(/<[^>]+>/g,'')+'</b></div>').reverse().join('')+'</div>';
      $('#ss',tb).onclick=()=>{if(T.sw.run){T.sw.acc=swNow();T.sw.run=false}else{T.sw.t0=Date.now();T.sw.run=true}draw()};
      $('#lap',tb).onclick=()=>{T.sw.laps.push(swNow());draw()};
      $('#rs',tb).onclick=()=>{T.sw={run:false,t0:0,acc:0,laps:[]};draw()};
    }else if(T.tab==='tm'){
      const P=[[1,'1 min'],[3,'3'],[5,'5'],[10,'10'],[15,'15'],[20,'20'],[30,'30'],[45,'45'],[60,'60']];
      tb.innerHTML='<div class="big" id="d"></div><div class="row chipsr">'+P.map(p=>'<button class="mb sm" data-m="'+p[0]+'">'+p[1]+'</button>').join('')+'</div>'+
        '<div class="row"><button class="mb" id="m1">−1 min</button><button class="mb" id="p1">+1 min</button><button class="mb" id="p10">+10 s</button><button class="mb pri" id="ss">'+(T.tm.run?'Pauză':'Start')+'</button><button class="mb" id="rs">Reset</button></div>';
      const setD=ms=>{T.tm.run=false;T.tm.dur=T.tm.rem=Math.max(0,ms);draw()};
      $$('[data-m]',tb).forEach(b=>b.onclick=()=>setD(+b.dataset.m*60000));
      const adj=ms=>{if(T.tm.run){T.tm.end=Math.max(Date.now(),T.tm.end+ms)}else{T.tm.rem=Math.max(0,T.tm.rem+ms);T.tm.dur=T.tm.rem}};
      $('#m1',tb).onclick=()=>adj(-60000);$('#p1',tb).onclick=()=>adj(60000);$('#p10',tb).onclick=()=>adj(10000);
      $('#ss',tb).onclick=()=>{ensureAudio();if(T.tm.run){T.tm.rem=tmRem();T.tm.run=false}else if(T.tm.rem>0){T.tm.end=Date.now()+T.tm.rem;T.tm.run=true}draw()};
      $('#rs',tb).onclick=()=>setD(T.tm.dur||300000);
    }else{
      const lbl={work:'🍅 Lucru',short:'☕ Pauză scurtă',long:'🌿 Pauză lungă'}[T.po.ph];
      let dots='';for(let i=0;i<4;i++)dots+='<i class="'+(i<T.po.n%4||(T.po.n%4===0&&T.po.n>0&&T.po.ph==='long')?'on':'')+'"></i>';
      tb.innerHTML='<div class="po-ph">'+lbl+' <span class="muted">· runde complete: '+T.po.n+'</span></div><div class="big" id="d"></div><div class="dots">'+dots+'</div>'+
        '<div class="row"><button class="mb pri" id="ss">'+(T.po.run?'Pauză':'Start')+'</button><button class="mb" id="sk">Sari peste</button><button class="mb" id="rs">Reset</button></div><div class="muted sm">25 min lucru · 5 min pauză · după 4 runde, 15 min pauză lungă</div>';
      $('#ss',tb).onclick=()=>{ensureAudio();if(T.po.run){T.po.rem=poRem();T.po.run=false}else{T.po.end=Date.now()+T.po.rem;T.po.run=true}draw()};
      $('#sk',tb).onclick=()=>{poNext();if(T.po.run)T.po.end=Date.now()+T.po.rem;draw()};
      $('#rs',tb).onclick=()=>{T.po={run:false,end:0,ph:'work',rem:25*60000,n:0};draw()};
    }
    disp=$('#d',tb);upd();
  }
  function upd(){if(!disp)return;
    if(T.tab==='sw')disp.innerHTML=fmt(swNow(),true);
    else if(T.tab==='tm'){disp.innerHTML=fmt(tmRem());disp.classList.toggle('low',T.tm.run&&tmRem()<10000)}
    else disp.innerHTML=fmt(poRem())}
  tmView=draw;draw();
  A.timerAdj=ms=>{if(T.tab!=='tm')return false;if(T.tm.run){T.tm.end=Math.max(Date.now(),T.tm.end+ms)}else{T.tm.rem=Math.max(0,T.tm.rem+ms);T.tm.dur=T.tm.rem}upd();return true};
  return {tick:upd,destroy(){tmView=null;A.timerAdj=null}};
}});

/* =========================================================
   10. RADIO  (Radio Browser – lista comunitară de posturi)
   ========================================================= */
def('radio',{fav:[],last:null,vol:0.8});
const RB=['https://de1.api.radio-browser.info','https://de2.api.radio-browser.info','https://fi1.api.radio-browser.info'];
function rb(path){let i=0;const go=()=>fetch(RB[i]+path).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{if(++i<RB.length)return go();throw e});return go()}
const toSt=s=>({n:(s.name||'').trim(),u:[s.url_resolved,s.url].filter(x=>/^https:/i.test(x||''))[0]||s.url_resolved||s.url,f:s.favicon||'',id:s.stationuuid,c:(s.codec||'')+(s.bitrate?' '+s.bitrate+'k':''),tg:(s.tags||'').split(',').slice(0,3).join(', ')});
const au=new Audio();au.preload='none';au.volume=S.radio.vol;
let rState='stop',rCur=null,rSleep=0,rSleepEnd=0;
const blocked=u=>location.protocol==='https:'&&/^http:/.test(u);
function rPlay(st){
  if(!st)return;if(blocked(st.u)){A.toast('Postul are adresă http și nu merge din pagina https');return}
  if(A.musicPause)A.musicPause();
  rCur=st;S.radio.last=st;A.save();rState='load';rUpd();
  au.src=st.u;au.volume=S.radio.vol;au.play().catch(()=>{rState='err';rUpd();A.toast('Postul nu răspunde – încearcă altul')});
  if(st.id)rb('/json/url/'+st.id).catch(()=>{});
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:st.n,artist:'Radio',artwork:st.f?[{src:st.f}]:[]})}catch(e){}}
}
function rStop(){au.pause();au.removeAttribute('src');au.load();rState='stop';rUpd()}
A.radioStop=()=>{if(rState!=='stop')rStop()};
// pentru controlul prin gesturi
A.radio={playing:()=>rState==='play'||rState==='load',
  toggle:()=>{if(rState!=='stop')rStop();else if(S.radio.last)rPlay(S.radio.last);else A.toast('Alege întâi un post în modul Radio')},
  vol:d=>{S.radio.vol=Math.max(0,Math.min(1,Math.round((S.radio.vol+d)*20)/20));au.volume=S.radio.vol;A.save();document.querySelectorAll('#rv,#pv').forEach(i=>i.value=Math.round(S.radio.vol*100));return S.radio.vol}};
au.addEventListener('playing',()=>{rState='play';rUpd()});
au.addEventListener('waiting',()=>{if(rState==='play'){rState='load';rUpd()}});
au.addEventListener('error',()=>{if(rState!=='stop'){rState='err';rUpd()}});
let rUpdHook=null;const rUpd=()=>{if(rUpdHook)rUpdHook();if(view&&view.radio)view.radio();hooks.forEach(f=>f());A.updateWidgets()};
setInterval(()=>{
  if(rSleepEnd&&rState!=='stop'){const left=rSleepEnd-Date.now();
    if(left<=0){rStop();rSleepEnd=0;rSleep=0;au.volume=S.radio.vol;rUpd()}else if(left<15000)au.volume=S.radio.vol*left/15000}
},500);
W(()=>rState==='play'||rState==='load'?'♪ '+esc(rCur?rCur.n:'Radio'):(S.wRadio?'📻 Radio':''));
// doar posturi https: cele http sunt blocate pe pagina https
S.radio.fav=S.radio.fav.filter(f=>/^https:/i.test(f.u||''));if(S.radio.last&&!/^https:/i.test(S.radio.last.u||''))S.radio.last=null;
const isFav=st=>S.radio.fav.some(f=>f.id===st.id);
A.mode({id:'radio',name:'Radio',icon:'📻',desc:'posturi din România și din lume',init(root){
  root.innerHTML='<div class="mw rd"><div class="rd-l"><div class="card2 rd-p"><img class="rd-logo" alt=""><div class="rd-i"><div class="rd-n"></div><div class="muted sm rd-s"></div></div><button class="rd-play noui"></button></div>'+
    '<div class="rd-c"><span>🔊</span><input type="range" id="rv" min="0" max="100" value="'+Math.round(S.radio.vol*100)+'"></div>'+
    '<div class="rd-c"><span class="sm">Oprire după</span><div class="seg" id="rsl"></div></div></div>'+
    '<div class="rd-r"><div class="tabs"><button data-r="fav">★ Favorite</button><button data-r="ro">România</button><button data-r="q">Caută</button></div>'+
    '<input class="inp rd-q" placeholder="Nume post sau gen (ex. Europa FM, jazz)" hidden><div class="rd-list"></div></div></div>';
  const list=$('.rd-list',root),q=$('.rd-q',root);let tab=S.radio.fav.length?'fav':'ro',items=[];
  function player(){
    const st=rCur||S.radio.last;
    $('.rd-n',root).textContent=st?st.n:'Niciun post';
    $('.rd-s',root).textContent=!st?'Alege un post din listă':rState==='play'?'▶ În redare'+(st.c?' · '+st.c:''):rState==='load'?'Se conectează…':rState==='err'?'⚠ Postul nu răspunde':'Oprit';
    const lg=$('.rd-logo',root);if(st&&st.f){lg.style.visibility='';if(lg.getAttribute('src')!==st.f)lg.src=st.f}else lg.style.visibility='hidden';
    $('.rd-play',root).textContent=(rState==='play'||rState==='load')?'⏸':'▶';
    $('#rsl',root).innerHTML=[[0,'Nu'],[15,'15m'],[30,'30m'],[60,'1h'],[90,'1h30']].map(o=>'<button data-s="'+o[0]+'" class="'+(rSleep===o[0]?'on':'')+'">'+o[1]+'</button>').join('');
    $$('#rsl button',root).forEach(b=>b.onclick=()=>{rSleep=+b.dataset.s;rSleepEnd=rSleep?Date.now()+rSleep*60000:0;au.volume=S.radio.vol;player();if(rSleep)A.toast('Radioul se oprește în '+b.textContent)});
    $$('.rd-it',list).forEach(b=>{const s=items[+b.dataset.i];b.classList.toggle('cur',!!(rCur&&s&&s.id===rCur.id&&rState!=='stop'))});
  }
  rUpdHook=player;
  $('.rd-l .rd-logo',root).onerror=function(){this.style.visibility='hidden'};
  $('.rd-play',root).onclick=()=>{if(rState==='play'||rState==='load')rStop();else rPlay(rCur||S.radio.last)};
  $('#rv',root).oninput=function(){S.radio.vol=this.value/100;au.volume=S.radio.vol;A.save()};
  function showList(L,empty){
    items=L;
    list.innerHTML=L.length?L.map((s,i)=>'<div class="rd-it" data-i="'+i+'"><img loading="lazy" src="'+esc(s.f)+'" alt="" onerror="this.style.visibility=\'hidden\'"><span><b>'+esc(s.n)+'</b><small>'+esc([s.tg,s.c].filter(Boolean).join(' · '))+(blocked(s.u)?' · ⚠ http':'')+'</small></span><button class="star noui">'+(isFav(s)?'★':'☆')+'</button></div>').join(''):'<div class="muted pad">'+empty+'</div>';
    $$('.rd-it',list).forEach(el=>{const s=items[+el.dataset.i];
      el.onclick=e=>{if(e.target.classList.contains('star')){if(isFav(s))S.radio.fav=S.radio.fav.filter(f=>f.id!==s.id);else S.radio.fav.push(s);A.save();e.target.textContent=isFav(s)?'★':'☆';if(tab==='fav')load();return}rPlay(s)}});
    player();
  }
  function load(){
    $$('.tabs button',root).forEach(b=>b.classList.toggle('on',b.dataset.r===tab));q.hidden=tab!=='q';
    if(tab==='fav'){showList(S.radio.fav,'Nu ai favorite încă. Apasă ☆ lângă un post ca să-l adaugi aici.');return}
    if(tab==='ro'){
      let c=null;try{c=JSON.parse(localStorage.getItem('ceasRadio')||'null')}catch(e){}
      if(c&&Date.now()-c.t<864e5){showList(c.l,'');return}
      list.innerHTML='<div class="muted pad">Se încarcă posturile…</div>';
      rb('/json/stations/bycountrycodeexact/RO?order=clickcount&reverse=true&limit=200&hidebroken=true').then(j=>{
        const seen={},L=j.map(toSt).filter(s=>/^https:/i.test(s.u)&&s.n&&!seen[s.n.toLowerCase()]&&(seen[s.n.toLowerCase()]=1));
        try{localStorage.setItem('ceasRadio',JSON.stringify({t:Date.now(),l:L}))}catch(e){}
        if(tab==='ro')showList(L,'Nicio stație găsită');
      }).catch(()=>{list.innerHTML='<div class="muted pad">Fără conexiune la internet</div>'});
      return}
    showList([],'Scrie numele postului sau un gen muzical.');setTimeout(()=>q.focus(),100);
  }
  let qt;q.oninput=()=>{clearTimeout(qt);const v=q.value.trim();if(v.length<2)return;
    qt=setTimeout(()=>{list.innerHTML='<div class="muted pad">Caut…</div>';
      const by=/^[a-zăâîșț ]+$/i.test(v)&&v.length<12&&v.indexOf(' ')<0?'/json/stations/search?tag='+encodeURIComponent(v.toLowerCase())+'&':'/json/stations/search?name='+encodeURIComponent(v)+'&';
      Promise.all([rb('/json/stations/search?name='+encodeURIComponent(v)+'&limit=40&hidebroken=true&order=clickcount&reverse=true'),rb(by+'limit=40&hidebroken=true&order=clickcount&reverse=true').catch(()=>[])])
        .then(r=>{const seen={},L=r[0].concat(r[1]).map(toSt).filter(s=>/^https:/i.test(s.u)&&s.n&&!seen[s.id]&&(seen[s.id]=1));showList(L,'Niciun rezultat')})
        .catch(()=>{list.innerHTML='<div class="muted pad">Fără conexiune la internet</div>'})},450)};
  $$('.tabs button',root).forEach(b=>b.onclick=()=>{tab=b.dataset.r;load()});
  load();
  return {destroy(){rUpdHook=null}};
}});

/* =========================================================
   8. RAMĂ FOTO  (pozele se salvează în telefon, în aplicație)
   ========================================================= */
def('ph',{int:10,fit:'cover',kb:true,shuf:true,clock:true});
const DB={db:null,mem:null,
  open(){if(DB.db)return Promise.resolve(DB.db);if(DB.mem)return Promise.reject('mem');
    return new Promise((res,rej)=>{let r;try{r=indexedDB.open('ceas',1)}catch(e){return rej(e)}
      r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id',autoIncrement:true});
      r.onsuccess=()=>{DB.db=r.result;res(DB.db)};r.onerror=()=>rej(r.error)}).catch(e=>{DB.mem=DB.mem||[];throw e})},
  req(mode,fn){return DB.open().then(db=>new Promise((res,rej)=>{const s=db.transaction('photos',mode).objectStore('photos'),r=fn(s);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  keys(){return DB.req('readonly',s=>s.getAllKeys()).catch(()=>DB.mem.map((x,i)=>i))},
  get(id){return DB.req('readonly',s=>s.get(id)).then(x=>x&&x.blob).catch(()=>DB.mem[id])},
  add(b){return DB.req('readwrite',s=>s.add({blob:b})).catch(()=>{DB.mem.push(b);return DB.mem.length-1})},
  clear(){DB.mem&&(DB.mem.length=0);return DB.req('readwrite',s=>s.clear()).catch(()=>{})}
};
function shrink(file){return new Promise(res=>{const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    URL.revokeObjectURL(url);c.toBlob(b=>res(b),'image/jpeg',.85)};
  im.onerror=()=>{URL.revokeObjectURL(url);res(null)};im.src=url})}
A.mode({id:'foto',name:'Ramă foto',icon:'🖼️',desc:'pozele tale pe rând',init(root){
  root.innerHTML='<div class="phw"><div class="ph-bg"></div><img class="ph-i a" alt=""><img class="ph-i b" alt=""></div><div class="ph-clock"><b></b><small></small></div>'+
    '<div class="empty ph-empty" hidden><div class="em">🖼️</div><p>Nu ai adăugat nicio poză încă</p><button class="mb pri" id="padd0">+ Adaugă poze</button><small class="muted">Pozele se copiază în aplicație, micșorate pentru ecran.</small></div>'+
    '<div class="mctl"><button class="mb" id="pprev">‹</button><button class="mb" id="padd">+ Poze</button><button class="mb" id="popt">⚙ Opțiuni</button><button class="mb" id="pnext">›</button></div>'+
    '<input type="file" id="pf" accept="image/*" multiple hidden>';
  const imgs=$$('.ph-i',root),bg=$('.ph-bg',root),clk=$('.ph-clock',root),empty=$('.ph-empty',root),pf=$('#pf',root);
  let keys=[],order=[],idx=-1,front=0,urls=[null,null],timer=null,alive=true;
  function applyOpts(){root.classList.toggle('contain',S.ph.fit==='contain');root.classList.toggle('kb',!!S.ph.kb);clk.style.display=S.ph.clock?'':'none'}
  function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
  function reload(){return DB.keys().then(k=>{keys=k;order=S.ph.shuf?shuffle(k.slice()):k.slice();empty.hidden=!!keys.length;$('.mctl',root).style.display=keys.length?'':'none';
    if(DB.mem&&keys.length===0&&!reload.warned){reload.warned=1}})}
  function show(step){
    if(!order.length||!alive)return;idx=(idx+step+order.length)%order.length;
    DB.get(order[idx]).then(b=>{if(!b||!alive)return;const back=1-front,u=URL.createObjectURL(b),im=imgs[back];
      im.onload=()=>{if(!alive)return;imgs[front].classList.remove('on');im.classList.remove('on');void im.offsetWidth;im.classList.add('on');
        bg.style.backgroundImage='url('+u+')';const old=urls[back];urls[back]=u;front=back;setTimeout(()=>{if(old&&old!==urls[0]&&old!==urls[1])URL.revokeObjectURL(old)},1500)};
      im.src=u});
  }
  function restart(){clearInterval(timer);timer=setInterval(()=>show(1),S.ph.int*1000)}
  function addFiles(files){
    files=Array.from(files||[]);if(!files.length)return;let n=0;A.toast('Se adaugă '+files.length+' poze…');
    files.reduce((p,f)=>p.then(()=>shrink(f)).then(b=>b?DB.add(b).then(()=>{n++}):null),Promise.resolve()).then(()=>{
      A.toast(n+' poze adăugate'+(DB.mem?' (doar până închizi aplicația)':''));return reload()}).then(()=>{if(idx<0)show(1);restart()});
  }
  pf.onchange=()=>{addFiles(pf.files);pf.value=''};
  $('#padd0',root).onclick=$('#padd',root).onclick=()=>pf.click();
  $('#pprev',root).onclick=()=>{show(-1);restart()};$('#pnext',root).onclick=()=>{show(1);restart()};
  $('#popt',root).onclick=()=>{
    A.sheet('Opțiuni ramă foto','<div class="sr"><div>Schimbă poza la</div>'+chips([[5,'5s'],[10,'10s'],[30,'30s'],[60,'1m'],[300,'5m']],S.ph.int,'i')+'</div>'+
      '<div class="sr"><div>Afișare</div>'+chips([['cover','Umple ecranul'],['contain','Toată poza']],S.ph.fit,'f')+'</div>'+
      tgl('okb',S.ph.kb,'Mișcare lentă (zoom)')+tgl('osh',S.ph.shuf,'Ordine amestecată')+tgl('ock',S.ph.clock,'Ceas în colț')+
      '<div class="sr"><div>'+keys.length+' poze salvate'+(DB.mem?'<small>⚠ Telefonul nu permite salvarea aici; pozele rămân doar până închizi aplicația. Varianta instalată de pe internet le păstrează.</small>':'')+'</div><button class="mb danger" id="odel">Șterge toate</button></div>',b=>{
      $$('[data-i]',b).forEach(x=>x.onclick=()=>{S.ph.int=+x.dataset.i;A.save();restart();$$('[data-i]',b).forEach(y=>y.classList.toggle('on',y===x))});
      $$('[data-f]',b).forEach(x=>x.onclick=()=>{S.ph.fit=x.dataset.f;A.save();applyOpts();$$('[data-f]',b).forEach(y=>y.classList.toggle('on',y===x))});
      [['okb','kb'],['osh','shuf'],['ock','clock']].forEach(o=>{$('#'+o[0],b).onclick=function(){S.ph[o[1]]=!S.ph[o[1]];this.classList.toggle('on',S.ph[o[1]]);A.save();applyOpts();if(o[1]==='shuf')reload()}});
      let sure=false;$('#odel',b).onclick=function(){if(!sure){sure=true;this.textContent='Sigur? Apasă din nou';return}
        DB.clear().then(()=>{A.closePanel();idx=-1;imgs.forEach(i=>{i.classList.remove('on');i.removeAttribute('src')});bg.style.backgroundImage='';reload()})};
    })};
  applyOpts();reload().then(()=>{show(1);restart()});
  return {tick(d,p,sc){if(sc){$('b',clk).textContent=p.hs+':'+pad(p.m);$('small',clk).textContent=A.dLong(d)}},
    destroy(){alive=false;clearInterval(timer);urls.forEach(u=>u&&URL.revokeObjectURL(u))}};
}});

/* =========================================================
   4. LUMINĂ DE VEGHE
   ========================================================= */
def('li',{c:'#ff9a3c',b:60,fx:'static',clock:false,timer:0});
const LC=[['#ff9a3c','Cald'],['#ff7b00','Lumânare'],['#ff2a00','Roșu'],['#ff6f91','Roz'],['#fff1dc','Alb cald'],['#ffffff','Alb'],['#4d7cff','Albastru'],['#4dff88','Verde'],['#a06bff','Mov'],['rainbow','Curcubeu']];
A.mode({id:'lumina',name:'Lumină de veghe',icon:'💡',desc:'lampă, respirație, lumânare',init(root){
  root.innerHTML='<div class="li-fx"><div class="li-fill"></div></div><div class="li-clock"></div><div class="li-done" hidden>Noapte bună 🌙<small>atinge pentru a aprinde din nou</small></div>'+
    '<div class="mctl li-ctl"><div class="sws">'+LC.map(c=>'<button data-c="'+c[0]+'" title="'+c[1]+'" style="background:'+(c[0]==='rainbow'?'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)':c[0])+'"></button>').join('')+
    '</div><input type="range" id="lb" min="5" max="100" value="'+S.li.b+'"><button class="mb" id="lmore">⚙ Mai mult</button></div>';
  const fx=$('.li-fx',root),fill=$('.li-fill',root),clk=$('.li-clock',root),done=$('.li-done',root);
  let start=Date.now(),hue=0,flick=1,off=false;
  function apply(){
    $$('.sws button',root).forEach(b=>b.classList.toggle('on',b.dataset.c===S.li.c));
    fx.className='li-fx'+(S.li.fx==='breath'?' breath':'');clk.style.display=S.li.clock&&!off?'':'none';
    if(S.li.c!=='rainbow')fill.style.background=S.li.c;
  }
  $$('.sws button',root).forEach(b=>b.onclick=()=>{S.li.c=b.dataset.c;A.save();apply()});
  $('#lb',root).oninput=function(){S.li.b=+this.value;A.save()};
  done.onclick=()=>{off=false;start=Date.now();done.hidden=true;apply()};
  $('#lmore',root).onclick=()=>A.sheet('Lumină de veghe','<div class="sr"><div>Efect</div>'+chips([['static','Lumină fixă'],['breath','Respirație'],['candle','Lumânare']],S.li.fx,'x')+'</div>'+
    '<div class="sr"><div>Se stinge după<small>se întunecă treptat în ultimul minut</small></div>'+chips([[0,'Niciodată'],[15,'15m'],[30,'30m'],[60,'1h'],[90,'1h30']],S.li.timer,'t')+'</div>'+
    tgl('lck',S.li.clock,'Arată ora')+'<div class="sr"><div><small>Respirație: urmărește lumina – inspiră când crește, expiră când scade. Ajută la adormit.</small></div></div>',b=>{
    $$('[data-x]',b).forEach(x=>x.onclick=()=>{S.li.fx=x.dataset.x;A.save();apply();$$('[data-x]',b).forEach(y=>y.classList.toggle('on',y===x))});
    $$('[data-t]',b).forEach(x=>x.onclick=()=>{S.li.timer=+x.dataset.t;start=Date.now();off=false;done.hidden=true;A.save();apply();$$('[data-t]',b).forEach(y=>y.classList.toggle('on',y===x))});
    $('#lck',b).onclick=function(){S.li.clock=!S.li.clock;this.classList.toggle('on',S.li.clock);A.save();apply()};
  });
  apply();
  return {tick(d,p,sc){
    let k=S.li.b/100;
    if(S.li.timer&&!off){const left=start+S.li.timer*60000-Date.now();if(left<=0){off=true;done.hidden=false;apply()}else if(left<60000)k*=left/60000}
    if(off)k=0;
    if(S.li.c==='rainbow'){hue=(hue+.15)%360;fill.style.background='hsl('+hue+',100%,55%)'}
    if(S.li.fx==='candle'){flick+=((0.75+Math.random()*.25)-flick)*.25;k*=flick}
    fill.style.opacity=k;
    if(sc)clk.textContent=p.hs+':'+pad(p.m);
  },destroy(){}};
},smooth:true});

/* re-render după încărcarea modurilor, dacă aplicația a pornit într-un mod salvat */
/* =========================================================
   SUMAR  (dată, oră, vreme, radio, gândul zilei) – 5 variante
   ========================================================= */
const QUOTES=[
'Fiecare zi e o pagină nouă. Scrie ceva frumos pe ea.','Pașii mici, făcuți zilnic, duc departe.','Nu trebuie să fie perfect – trebuie doar să începi.',
'Azi e o ocazie bună să fii mai bun decât ieri.','Disciplina te duce acolo unde motivația nu ajunge.','Zâmbește: e primul lucru bun pe care îl poți face azi.',
'Ce faci azi contează mai mult decât ce plănuiești pentru mâine.','Greul de azi e puterea de mâine.','Ai încredere în drum, chiar dacă nu vezi încă tot traseul.',
'Un lucru dus la capăt valorează mai mult decât zece începute.','Odihna face parte din drum, nu e o abatere de la el.','Fii mândru de cât de departe ai ajuns.',
'Curajul nu înseamnă lipsa fricii, ci să mergi înainte oricum.','Fiecare dimineață îți mai dă o șansă.','Nu-ți compara începutul cu mijlocul drumului altcuiva.',
'Fă azi ceva pentru care îți vei mulțumi peste un an.','Progres, nu perfecțiune.','Energia ta merge acolo unde îți pui atenția.',
'Greșelile sunt dovada că încerci.','Ziua de azi nu se mai întoarce – trăiește-o cu rost.','Câte puțin, în fiecare zi, înseamnă mult într-un an.',
'Ai mai trecut prin zile grele. Vei trece și acum.','Gândurile bune aduc zile bune.','Nu aștepta momentul potrivit – fă-l potrivit.',
'Mulțumește pentru ce ai și muncește pentru ce vrei.','Un pas înainte e tot un pas înainte, oricât de mic.','Cea mai bună investiție e în tine.',
'Fii blând cu tine: înveți în fiecare zi.','Visurile mari încep cu decizii mici.','Când obosești, odihnește-te – dar nu renunța.',
'Ce semeni azi, culegi mâine.','Nimic nu se schimbă dacă nimic nu se schimbă.','Fă-ți ziua frumoasă, nu aștepta să fie.',
'Răbdarea și perseverența mută munții.','Fiecare expert a fost cândva începător.','Bucură-te de lucrurile mici – ele fac ziua mare.',
'Azi e ziua perfectă pentru un nou început.','Ești mai puternic decât crezi.','Concentrează-te pe ce poți controla.','Termină ce ai început și începe ce ai amânat.'
];
def('sum',0);def('sumQ',0);
const SV=['Clasic','Panou','Minimal','Ziar','Sticlă'];
const quote=()=>QUOTES[((RO.dayOfYear(new Date())+S.sumQ)%QUOTES.length+QUOTES.length)%QUOTES.length];
function wxData(){
  if(!S.city)return {none:true};
  if(!S.wx||!S.wx.d||S.wx.k!==S.city.lat+','+S.city.lon)return {load:true,city:S.city.name};
  const d=S.wx.d,c=d.current,dl=d.daily,w=wmo(c.weather_code,c.is_day);
  const days=[];for(let i=1;i<4&&i<dl.time.length;i++){const dt=new Date(dl.time[i]+'T12:00');days.push({n:i===1?'Mâine':ZS[dt.getDay()].charAt(0)+ZS[dt.getDay()].slice(1).toLowerCase(),ic:wmo(dl.weather_code[i],1)[0],mx:Math.round(dl.temperature_2m_max[i]),mn:Math.round(dl.temperature_2m_min[i])})}
  return {ic:w[0],desc:w[1],t:Math.round(c.temperature_2m),feels:Math.round(c.apparent_temperature),hum:c.relative_humidity_2m,wind:Math.round(c.wind_speed_10m),
    mx:Math.round(dl.temperature_2m_max[0]),mn:Math.round(dl.temperature_2m_min[0]),rain:dl.precipitation_probability_max[0],city:S.city.name,code:c.weather_code,day:c.is_day,days:days,
    sr:dl.sunrise[0].slice(11,16),ss:dl.sunset[0].slice(11,16)};
}
function rdData(){const st=rCur||S.radio.last,on=rState==='play'||rState==='load';
  return {st:st,name:st?st.n:'',logo:st&&st.f||'',on:on,txt:!st?'Niciun post ales':rState==='play'?'În redare':rState==='load'?'Se conectează…':rState==='err'?'Nu răspunde':'Oprit'}}
const wxEmpty=w=>w.none?'<button class="mb sm sm-city">📍 Alege orașul pentru vreme</button>':'<span class="muted">Se încarcă vremea…</span>';
const playBtn=r=>r.st?'<button class="sm-rp" aria-label="Pornește/oprește radioul">'+(r.on?'⏸':'▶')+'</button>':'<button class="mb sm sm-rgo">📻 Alege un post</button>';
const logo=r=>r.logo?'<img class="sm-logo" src="'+esc(r.logo)+'" alt="" onerror="this.remove()">':'<span class="sm-logo e">📻</span>';
function dateTxt(d,long){return A.ZILE[d.getDay()]+', '+d.getDate()+' '+A.LUNI[d.getMonth()]+(long?' '+d.getFullYear():'')}

const VAR=[
/* 1. CLASIC */
{html:'<div class="s1"><div class="s1-top"><div class="s1-time"><span data-k="t"></span><small data-k="s"></small></div><div class="s1-date" data-k="d"></div></div>'+
  '<div class="s1-row"><div class="s1-c" data-k="wx"></div><div class="s1-c" data-k="rd"></div><div class="s1-c s1-q sm-q noui" data-k="q"></div></div></div>',
 wx:w=>w.ic?'<div class="s1-ic">'+w.ic+'</div><div><b>'+w.t+'°</b><small>'+esc(w.desc)+'</small><small>📍 '+esc(w.city)+' · '+w.mx+'° / '+w.mn+'°</small></div>':wxEmpty(w),
 rd:r=>playBtn(r)+(r.st?'<div class="sm-rgo noui"><b>'+esc(r.name)+'</b><small>'+r.txt+'</small></div>':''),
 q:q=>'<span>„'+esc(q)+'”</span>',
 d:d=>dateTxt(d,true)},
/* 2. PANOU */
{html:'<div class="s2"><div class="s2-t"><div class="s2-lbl">ORA</div><div class="s2-time"><span data-k="t"></span><small data-k="s"></small></div><div class="s2-date" data-k="d"></div></div>'+
  '<div class="s2-w" data-k="wx"></div><div class="s2-r" data-k="rd"></div><div class="s2-q sm-q noui" data-k="q"></div></div>',
 wx:w=>'<div class="s2-lbl">VREMEA'+(w.city?' · '+esc(w.city).toUpperCase():'')+'</div>'+(w.ic?'<div class="s2-now"><span>'+w.ic+'</span><b>'+w.t+'°</b><small>'+esc(w.desc)+'<br>se simte '+w.feels+'° · ☔ '+(w.rain==null?'–':w.rain)+'%</small></div><div class="s2-days">'+w.days.map(x=>'<div><small>'+x.n+'</small><span>'+x.ic+'</span><b>'+x.mx+'°</b><small>'+x.mn+'°</small></div>').join('')+'</div>':wxEmpty(w)),
 rd:r=>'<div class="s2-lbl">RADIO</div><div class="s2-rr">'+(r.st?logo(r):'')+'<div class="sm-rgo noui">'+(r.st?'<b>'+esc(r.name)+'</b><small>'+r.txt+'</small>':'')+'</div>'+playBtn(r)+'</div>',
 q:q=>'<div class="s2-lbl">GÂNDUL ZILEI</div><div class="s2-qt">„'+esc(q)+'”</div>',
 d:d=>dateTxt(d,true)},
/* 3. MINIMAL */
{html:'<div class="s3"><div class="s3-time"><span data-k="t"></span><small data-k="s"></small></div><div class="s3-date" data-k="d"></div><div class="s3-line"><span data-k="wx"></span><span data-k="rd"></span></div><div class="s3-q sm-q noui" data-k="q"></div></div>',
 wx:w=>w.ic?w.ic+' '+w.t+'° '+esc(w.desc.toLowerCase())+' în '+esc(w.city):wxEmpty(w),
 rd:r=>r.st?playBtn(r)+'<span class="sm-rgo noui">'+esc(r.name)+'</span>':playBtn(r),
 q:q=>esc(q),
 d:d=>dateTxt(d,false)},
/* 4. ZIAR */
{html:'<div class="s4"><div class="s4-mast"><span data-k="d"></span><b>Foaia Zilei</b><span class="s4-ed">Ediția de ora <i data-k="t2"></i></span></div>'+
  '<div class="s4-cols"><div class="s4-main"><div class="s4-time"><span data-k="t"></span><small data-k="s"></small></div><div class="s4-q sm-q noui" data-k="q"></div></div>'+
  '<div class="s4-side"><div class="s4-h">Vremea</div><div data-k="wx"></div><div class="s4-h">La radio</div><div data-k="rd"></div></div></div></div>',
 wx:w=>w.ic?'<div class="s4-wx"><span>'+w.ic+'</span><b>'+w.t+'°</b></div><p>'+esc(w.desc)+' la '+esc(w.city)+'. Maxima zilei '+w.mx+'°, minima '+w.mn+'°. Răsărit '+w.sr+', apus '+w.ss+'.</p>':wxEmpty(w),
 rd:r=>r.st?'<div class="s4-rd">'+playBtn(r)+'<p class="sm-rgo noui"><b>'+esc(r.name)+'</b> – '+r.txt.toLowerCase()+'</p></div>':playBtn(r),
 q:q=>'<small>GÂNDUL ZILEI</small>„'+esc(q)+'”',
 d:d=>dateTxt(d,true).toUpperCase()},
/* 5. STICLĂ */
{html:'<div class="s5"><div class="s5-l"><div class="s5-time"><span data-k="t"></span><small data-k="s"></small></div><div class="s5-date" data-k="d"></div></div>'+
  '<div class="s5-r"><div class="s5-g" data-k="wx"></div><div class="s5-g" data-k="rd"></div><div class="s5-g s5-q sm-q noui" data-k="q"></div></div></div>',
 wx:w=>w.ic?'<span class="s5-ic">'+w.ic+'</span><div><b>'+w.t+'° <small>'+esc(w.desc)+'</small></b><small>📍 '+esc(w.city)+' · max '+w.mx+'° · min '+w.mn+'° · 💨 '+w.wind+' km/h</small></div>':wxEmpty(w),
 rd:r=>(r.st?logo(r):'')+'<div class="sm-rgo noui" style="flex:1;min-width:0">'+(r.st?'<b>'+esc(r.name)+'</b><small>'+r.txt+'</small>':'')+'</div>'+playBtn(r),
 q:q=>'<small>✨ Gândul zilei</small><b>'+esc(q)+'</b>',
 d:d=>dateTxt(d,true)}
];
function skyClass(){const w=wxData();if(!w.ic){const h=new Date().getHours();return h>=7&&h<19?'sky-cloud':'sky-night'}
  if(!w.day)return 'sky-night';const c=w.code;return c<=1?'sky-sun':c<=3||c===45||c===48?'sky-cloud':(c>=71&&c<=77)||c===85||c===86?'sky-snow':'sky-rain'}

A.mode({id:'sumar',name:'Sumar',icon:'🗂️',desc:'oră, vreme, radio, gândul zilei',first:true,init(root){
  let v=null,lastDay='',k={};
  function build(){
    v=VAR[S.sum];root.innerHTML='<div class="smr sv'+(S.sum+1)+'">'+v.html+'<div class="sm-dots">'+SV.map((n,i)=>'<i class="'+(i===S.sum?'on':'')+'"></i>').join('')+'</div></div>';
    k={};$$('[data-k]',root).forEach(e=>{k[e.getAttribute('data-k')]=e});
    if(S.sum===4)$('.smr',root).classList.add(skyClass());
    fill();tick(new Date(),A.parts(new Date()),true);
  }
  function fill(){if(!v)return;const d=new Date();
    if(k.wx)k.wx.innerHTML=v.wx(wxData());if(k.rd)k.rd.innerHTML=v.rd(rdData());if(k.q)k.q.innerHTML=v.q(quote());if(k.d)k.d.textContent=v.d(d);lastDay=d.toDateString();
    if(S.sum===4){const s=$('.smr',root);s.className=s.className.replace(/\bsky-\w+/g,'').trim()+' '+skyClass()}}
  function tick(d,p,sc){if(!sc)return;
    if(k.t)k.t.textContent=p.hs+':'+pad(p.m);if(k.t2)k.t2.textContent=p.hs+':'+pad(p.m);
    if(k.s)k.s.textContent=(S.sec?pad(p.s):'')+(S.h24?'':' '+p.ap);
    if(d.toDateString()!==lastDay)fill();}
  root.addEventListener('click',e=>{const t=e.target;
    if(t.closest('.sm-rp')){if(rState==='play'||rState==='load')rStop();else rPlay(rCur||S.radio.last);return}
    if(t.closest('.sm-rgo')){A.setMode('radio');return}
    if(t.closest('.sm-city')){citySheet();return}
    if(t.closest('.sm-q')){S.sumQ++;A.save();if(k.q){k.q.classList.remove('qin');void k.q.offsetWidth;k.q.innerHTML=v.q(quote());k.q.classList.add('qin')}}});
  view={refresh:fill,radio:()=>{if(k.rd)k.rd.innerHTML=v.rd(rdData())}};
  build();fetchWx(false);
  return {tick:tick,destroy(){view=null},swipe(dir){S.sum=(S.sum+dir+VAR.length)%VAR.length;A.save();build();A.toast('Sumar '+(S.sum+1)+'/'+VAR.length+' · '+SV[S.sum])}};
}});

/* =========================================================
   PANOURI DE DETALII (ecran împărțit 60/40 din pagina de ceas)
   ========================================================= */
function hook(f){hooks.add(f);return ()=>hooks.delete(f)}

function pWx(root){
  function draw(){
    const w=wxData();
    if(w.none){root.innerHTML='<div class="sd-e"><div class="em">🌤️</div><p>Alege orașul ca să vezi vremea.</p><button class="mb pri" id="pc1">📍 Alege orașul</button></div>';$('#pc1',root).onclick=citySheet;return}
    if(w.load){root.innerHTML='<div class="sd-e"><p class="muted">'+(wxErr||'Se încarcă vremea…')+'</p></div>';fetchWx(false);return}
    const d=S.wx.d,nowIso=d.current.time.slice(0,13);let hi=d.hourly.time.findIndex(t=>t.slice(0,13)>=nowIso);if(hi<0)hi=0;
    let hours='';for(let i=hi+1;i<Math.min(hi+13,d.hourly.time.length);i++)hours+='<div><small>'+d.hourly.time[i].slice(11,16)+'</small><span>'+wmo(d.hourly.weather_code[i],d.hourly.is_day[i])[0]+'</span><b>'+Math.round(d.hourly.temperature_2m[i])+'°</b></div>';
    let days='';const dl=d.daily;for(let i=0;i<dl.time.length;i++){const dt=new Date(dl.time[i]+'T12:00');
      days+='<div class="sd-day"><span class="n">'+(i===0?'Azi':i===1?'Mâine':A.ZILE[dt.getDay()])+'</span><span class="i">'+wmo(dl.weather_code[i],1)[0]+'</span><span class="r">☔ '+(dl.precipitation_probability_max[i]==null?'–':dl.precipitation_probability_max[i])+'%</span><span class="t"><b>'+Math.round(dl.temperature_2m_max[i])+'°</b> '+Math.round(dl.temperature_2m_min[i])+'°</span></div>'}
    root.innerHTML='<div class="sd-wnow"><span>'+w.ic+'</span><div><b>'+w.t+'°</b><small>'+esc(w.desc)+' · 📍 '+esc(w.city)+'</small></div></div>'+
      '<div class="sd-kv"><div>Se simte<b>'+w.feels+'°</b></div><div>Umiditate<b>'+w.hum+'%</b></div><div>Vânt<b>'+w.wind+' km/h</b></div><div>Ploaie azi<b>'+(w.rain==null?'–':w.rain)+'%</b></div><div>Răsărit<b>'+w.sr+'</b></div><div>Apus<b>'+w.ss+'</b></div></div>'+
      '<div class="sd-sub">Următoarele ore</div><div class="sd-hours">'+hours+'</div><div class="sd-sub">Zilele următoare</div>'+days+
      '<div class="sd-btns"><button class="mb sm" id="pc1">📍 Schimbă orașul</button><button class="mb sm" id="pc2">⛶ Pe tot ecranul</button></div>'+
      '<div class="muted sm sd-foot">'+(wxErr?'⚠ '+wxErr:'actualizat la '+hm(new Date(S.wx.t)))+'</div>';
    $('#pc1',root).onclick=citySheet;$('#pc2',root).onclick=()=>A.setMode('vreme');
  }
  draw();fetchWx(false);return {destroy:hook(draw)};
}

function pToday(root){
  let lk='';
  function draw(){
    const d=new Date(),r=RO.day(d),nl=RO.nextLegal(d),mo=RO.moon(d);lk=d.toDateString();
    let h='<div class="sd-big">'+A.ZILE[d.getDay()]+', '+d.getDate()+' '+A.LUNI[d.getMonth()]+' '+d.getFullYear()+'</div><div class="muted sm">Ziua '+RO.dayOfYear(d)+' din an · săptămâna '+RO.week(d)+'</div>';
    r.hol.forEach(x=>{h+='<div class="sd-card hl"><span>'+x.ic+'</span><div><b>'+esc(x.n)+'</b><small>'+(x.legal?'Zi liberă legală':'Sărbătoare')+'</small></div></div>'});
    if(r.saint||r.names.length)h+='<div class="sd-card"><span>🕯️</span><div><b>'+esc(r.saint||'Floriile')+'</b>'+(r.names.length?'<small>La mulți ani: '+esc(r.names.join(', '))+'</small>':'')+'</div></div>';
    const nx=[];for(let i=1;i<45&&nx.length<4;i++){const n=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i),q=RO.day(n);if(q.names.length)nx.push('<small>'+n.getDate()+' '+A.LS[n.getMonth()].toLowerCase()+' – '+esc(q.names.slice(0,4).join(', '))+'</small>')}
    if(nx.length)h+='<div class="sd-card"><span>🎂</span><div><b>Onomastici care urmează</b>'+nx.join('')+'</div></div>';
    if(nl){const n=daysTo(d,nl.d);h+='<div class="sd-card"><span>'+nl.ic+'</span><div><b>Zi liberă: '+esc(nl.n)+'</b><small>'+A.ZILE[nl.d.getDay()].toLowerCase()+', '+nl.d.getDate()+' '+A.LUNI[nl.d.getMonth()]+' · '+(n===1?'mâine':'în '+RO.zile(n))+'</small></div></div>'}
    h+='<div class="sd-card"><span>'+mo.icon+'</span><div><b>'+mo.name+'</b><small>luminată '+mo.ill+'%</small></div></div>';
    h+='<div class="sd-card"><span>💬</span><div><b class="pv">„'+esc(RO.proverb(d))+'”</b><small>Proverbul zilei</small></div></div>';
    h+='<div class="sd-btns"><button class="mb sm" id="pc2">⛶ Pe tot ecranul</button></div>';
    root.innerHTML=h;$('#pc2',root).onclick=()=>A.setMode('azi');
  }
  draw();return {tick(d){if(d.toDateString()!==lk)draw()}};
}

function pEv(root){
  let L=[];
  function draw(){
    const now=new Date();L=evSorted(now);
    root.innerHTML='<div class="sd-evh"></div><div class="sd-sub">Toate evenimentele</div><div class="sd-evl">'+
      (L.length?L.map((x,i)=>'<button class="ev-it'+(x.past?' past':'')+'" data-i="'+i+'"><span class="ei">'+x.e.ic+'</span><span class="en"><b>'+esc(x.e.name)+'</b><small>'+x.o.getDate()+' '+A.LUNI[x.o.getMonth()]+(x.e.time?' · '+x.e.time:'')+'</small></span><span class="ed">'+(x.past?'a trecut':x.dd===0?'azi':x.dd===1?'mâine':'în '+RO.zile(x.dd))+'</span></button>').join(''):'<p class="muted">Niciun eveniment încă.</p>')+
      '</div><div class="sd-btns"><button class="mb pri sm" id="pc1">+ Adaugă</button><button class="mb sm" id="pc2">⛶ Pe tot ecranul</button></div><div class="muted sm sd-foot">Atinge un eveniment ca să-l modifici sau să-l ștergi.</div>';
    $$('.ev-it',root).forEach(b=>b.onclick=()=>evSheet(L[+b.dataset.i].e,()=>{draw();A.updateWidgets()}));
    $('#pc1',root).onclick=()=>evSheet(null,()=>{draw();A.updateWidgets()});$('#pc2',root).onclick=()=>A.setMode('evenimente');
    tick(now);
  }
  function tick(now){
    const h=$('.sd-evh',root);if(!h)return;const x=L.filter(z=>!z.past)[0];
    if(!x){h.innerHTML='<p class="muted">Niciun eveniment viitor</p>';return}
    let ms=x.e.time?x.o-now:sod(x.o)-now,cd;
    if((!x.e.time&&x.dd===0)||(x.e.time&&ms<=0))cd='<div class="sd-today">Este azi! 🎉</div>';
    else{const s=Math.floor(ms/1000),D=Math.floor(s/86400);cd='<div class="sd-cd">'+(D?'<div><b>'+D+'</b><small>'+(D===1?'zi':'zile')+'</small></div>':'')+'<div><b>'+pad(Math.floor(s/3600)%24)+'</b><small>ore</small></div><div><b>'+pad(Math.floor(s/60)%60)+'</b><small>min</small></div><div><b>'+pad(s%60)+'</b><small>sec</small></div></div>'}
    h.innerHTML='<div class="sd-evt"><span>'+x.e.ic+'</span><b>'+esc(x.e.name)+'</b></div>'+cd+'<div class="muted sm">'+A.ZILE[x.o.getDay()].toLowerCase()+', '+x.o.getDate()+' '+A.LUNI[x.o.getMonth()]+' '+x.o.getFullYear()+'</div>';
  }
  draw();let lk=new Date().toDateString();
  return {tick(d){if(d.toDateString()!==lk){lk=d.toDateString();draw()}else tick(d)}};
}

function pTimer(root){
  function draw(){
    root.innerHTML='<div class="sd-tm"><div class="sd-tr"><span>⏳ Temporizator</span><b id="t1"></b></div><div class="sd-chips">'+[1,3,5,10,15,30,60].map(m=>'<button class="mb sm" data-m="'+m+'">'+m+'m</button>').join('')+'</div><div class="sd-btns"><button class="mb pri sm" id="a1">'+(T.tm.run?'Pauză':'Start')+'</button><button class="mb sm" id="r1">Reset</button></div></div>'+
      '<div class="sd-tm"><div class="sd-tr"><span>🍅 Pomodoro · '+({work:'lucru',short:'pauză scurtă',long:'pauză lungă'}[T.po.ph])+'</span><b id="t2"></b></div><div class="sd-btns"><button class="mb pri sm" id="a2">'+(T.po.run?'Pauză':'Start')+'</button><button class="mb sm" id="s2">Sari peste</button><button class="mb sm" id="r2">Reset</button></div></div>'+
      '<div class="sd-tm"><div class="sd-tr"><span>⏱️ Cronometru</span><b id="t3"></b></div><div class="sd-btns"><button class="mb pri sm" id="a3">'+(T.sw.run?'Stop':'Start')+'</button><button class="mb sm" id="r3">Reset</button></div></div>'+
      '<div class="sd-btns"><button class="mb sm" id="pc2">⛶ Pe tot ecranul</button></div>';
    $$('[data-m]',root).forEach(b=>b.onclick=()=>{ensureAudio();T.tm.dur=T.tm.rem=+b.dataset.m*60000;T.tm.end=Date.now()+T.tm.rem;T.tm.run=true;draw()});
    $('#a1',root).onclick=()=>{ensureAudio();if(T.tm.run){T.tm.rem=tmRem();T.tm.run=false}else if(T.tm.rem>0){T.tm.end=Date.now()+T.tm.rem;T.tm.run=true}draw()};
    $('#r1',root).onclick=()=>{T.tm.run=false;T.tm.rem=T.tm.dur;draw()};
    $('#a2',root).onclick=()=>{ensureAudio();if(T.po.run){T.po.rem=poRem();T.po.run=false}else{T.po.end=Date.now()+T.po.rem;T.po.run=true}draw()};
    $('#s2',root).onclick=()=>{poNext();if(T.po.run)T.po.end=Date.now()+T.po.rem;draw()};
    $('#r2',root).onclick=()=>{T.po={run:false,end:0,ph:'work',rem:25*60000,n:0};draw()};
    $('#a3',root).onclick=()=>{if(T.sw.run){T.sw.acc=swNow();T.sw.run=false}else{T.sw.t0=Date.now();T.sw.run=true}draw()};
    $('#r3',root).onclick=()=>{T.sw={run:false,t0:0,acc:0,laps:[]};draw()};
    $('#pc2',root).onclick=()=>A.setMode('timer');
    tick();A.updateWidgets();
  }
  const strip=s=>s.replace(/<[^>]+>/g,'');
  function tick(){const a=$('#t1',root),b=$('#t2',root),c=$('#t3',root);if(!a)return;a.textContent=strip(fmt(tmRem()));b.textContent=strip(fmt(poRem()));c.textContent=strip(fmt(swNow()))}
  draw();const prev=tmView;tmView=draw;
  return {tick:tick,destroy(){tmView=prev}};
}

function pRadio(root){
  let q='',res=null,ro=null;
  root.innerHTML='<div class="sd-rp"><img class="sm-logo" alt=""><div class="sd-ri"><b></b><small></small></div><button class="sm-rp"></button></div>'+
    '<div class="sd-row"><span>🔊</span><input type="range" id="pv" min="0" max="100" value="'+Math.round(S.radio.vol*100)+'"></div>'+
    '<div class="sd-row"><span class="sm">Oprire după</span><div class="seg" id="psl"></div></div>'+
    '<input class="inp sd-q" placeholder="🔍 Caută alt post (nume sau gen)">'+
    '<div class="sd-rl"></div>';
  const lg=$('.sm-logo',root),list=$('.sd-rl',root),inp=$('.sd-q',root);
  lg.onerror=()=>{lg.style.visibility='hidden'};
  function player(){
    const st=rCur||S.radio.last,on=rState==='play'||rState==='load';
    $('.sd-ri b',root).textContent=st?st.n:'Niciun post ales';
    $('.sd-ri small',root).textContent=!st?'Alege un post din listă':rState==='play'?'▶ În redare'+(st.c?' · '+st.c:''):rState==='load'?'Se conectează…':rState==='err'?'⚠ Nu răspunde – alege altul':'Oprit';
    if(st&&st.f){lg.style.visibility='';if(lg.getAttribute('src')!==st.f)lg.src=st.f}else lg.style.visibility='hidden';
    const b=$('.sm-rp',root);b.textContent=on?'⏹':'▶';b.disabled=!st;b.title=on?'Oprește':'Pornește';
    $('#psl',root).innerHTML=[[0,'Nu'],[15,'15m'],[30,'30m'],[60,'1h']].map(o=>'<button data-s="'+o[0]+'" class="'+(rSleep===o[0]?'on':'')+'">'+o[1]+'</button>').join('');
    $$('#psl button',root).forEach(x=>x.onclick=()=>{rSleep=+x.dataset.s;rSleepEnd=rSleep?Date.now()+rSleep*60000:0;au.volume=S.radio.vol;player();if(rSleep)A.toast('Radioul se oprește în '+x.textContent)});
    $$('.rd-it',list).forEach(el=>el.classList.toggle('cur',!!(rCur&&el.dataset.id===rCur.id&&rState!=='stop')));
  }
  $('.sm-rp',root).onclick=()=>{if(rState==='play'||rState==='load')rStop();else rPlay(rCur||S.radio.last)};
  $('#pv',root).oninput=function(){S.radio.vol=this.value/100;au.volume=S.radio.vol;A.save()};
  const item=s=>'<div class="rd-it" data-id="'+esc(s.id)+'"><img loading="lazy" src="'+esc(s.f)+'" alt="" onerror="this.style.visibility=\'hidden\'"><span><b>'+esc(s.n)+'</b><small>'+esc([s.tg,s.c].filter(Boolean).join(' · '))+(blocked(s.u)?' · ⚠ http':'')+'</small></span><button class="star">'+(isFav(s)?'★':'☆')+'</button></div>';
  let shown=[];
  function drawList(){
    let h='';shown=[];
    const add=(t,L)=>{if(!L||!L.length)return;h+='<div class="sd-sub">'+t+'</div>';L.forEach(s=>{h+=item(s).replace('data-id=','data-k="'+shown.length+'" data-id=');shown.push(s)})};
    if(res){add('Rezultate pentru „'+esc(q)+'”',res);if(!res.length)h+='<p class="muted">Niciun rezultat</p>'}
    else{add('★ Favorite',S.radio.fav);if(ro)add('Populare în România',ro);else h+='<p class="muted">Se încarcă posturile…</p>'}
    list.innerHTML=h;
    $$('.rd-it',list).forEach(el=>{const s=shown[+el.dataset.k];el.onclick=e=>{
      if(e.target.classList.contains('star')){if(isFav(s))S.radio.fav=S.radio.fav.filter(f=>f.id!==s.id);else S.radio.fav.push(s);A.save();drawList();return}
      rPlay(s)}});
    player();
  }
  let c=null;try{c=JSON.parse(localStorage.getItem('ceasRadio')||'null')}catch(e){}
  if(c&&Date.now()-c.t<864e5)ro=c.l;
  else rb('/json/stations/bycountrycodeexact/RO?order=clickcount&reverse=true&limit=200&hidebroken=true').then(j=>{
    const seen={};ro=j.map(toSt).filter(s=>/^https:/i.test(s.u)&&s.n&&!seen[s.n.toLowerCase()]&&(seen[s.n.toLowerCase()]=1));
    try{localStorage.setItem('ceasRadio',JSON.stringify({t:Date.now(),l:ro}))}catch(e){}drawList()}).catch(()=>{ro=[];drawList()});
  let qt;inp.oninput=()=>{clearTimeout(qt);q=inp.value.trim();if(q.length<2){res=null;drawList();return}
    qt=setTimeout(()=>{rb('/json/stations/search?name='+encodeURIComponent(q)+'&limit=40&hidebroken=true&order=clickcount&reverse=true').then(j=>{const seen={};res=j.map(toSt).filter(s=>/^https:/i.test(s.u)&&s.n&&!seen[s.id]&&(seen[s.id]=1));drawList()}).catch(()=>{res=[];drawList()})},450)};
  drawList();
  return {destroy:hook(player)};
}

})();
