/* Player de muzică: melodii dintr-un folder de pe telefon */
(function(){
'use strict';
var A=window.APP;if(!A)return;
var S=A.S,$=A.$,$$=A.$$,pad=A.pad;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
S.mu=Object.assign({vol:.8,shuf:false,rep:'all',last:null},S.mu||{});

/* ---------- stocare: IndexedDB, ca melodiile să rămână după închidere ---------- */
var db=null,mem=false,tracks=[],blobs={};
function openDB(){return new Promise(function(res){
  try{var r=indexedDB.open('ceasMuzica',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('t',{keyPath:'id'})};
    r.onsuccess=function(){db=r.result;res()};r.onerror=function(){mem=true;res()};
  }catch(e){mem=true;res()}})}
function tx(mode){return db.transaction('t',mode).objectStore('t')}
function loadAll(){return new Promise(function(res){
  if(!db){res();return}
  var out=[],c=tx('readonly').openCursor();
  c.onsuccess=function(){var cur=c.result;if(cur){var v=cur.value;out.push({id:v.id,n:v.n,f:v.f,o:v.o});blobs[v.id]=v.b;cur.continue()}else{out.sort(function(a,b){return a.o-b.o});tracks=out;res()}};
  c.onerror=function(){res()};
})}
function putTrack(t,b){return new Promise(function(res){
  if(!db||mem){blobs[t.id]=b;res(true);return}
  try{var r=tx('readwrite').put({id:t.id,n:t.n,f:t.f,o:t.o,b:b});r.onsuccess=function(){blobs[t.id]=b;res(true)};r.onerror=function(){blobs[t.id]=b;res(false)}}
  catch(e){blobs[t.id]=b;res(false)}
})}
function clearAll(){tracks=[];blobs={};if(db)try{tx('readwrite').clear()}catch(e){}}

/* ---------- nume frumos din numele fișierului ---------- */
var AUD=/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|wma|amr|3gp|webm)$/i;
function nice(fn){
  var n=fn.replace(/\.[^.]+$/,'').replace(/_/g,' ').replace(/^\s*\d{1,3}(\s*[-.)_]\s*|\s+)(?=\D)/,'').trim();
  var p=n.split(/\s+-\s+/);return p.length>1?{t:p.slice(1).join(' - '),a:p[0]}:{t:n,a:''};
}

/* ---------- redare ---------- */
var ma=new Audio();ma.preload='auto';ma.volume=S.mu.vol;
var curId=null,url=null,playing=false,order=[],hooks=[];
function upd(){hooks.forEach(function(f){try{f()}catch(e){}});A.updateWidgets()}
function idx(id){for(var i=0;i<tracks.length;i++)if(tracks[i].id===id)return i;return -1}
function cur(){var i=idx(curId);return i<0?null:tracks[i]}
function play(id){
  var t=tracks[idx(id)];if(!t||!blobs[id]){A.toast('Melodia nu mai e disponibilă');return}
  if(A.radioStop)A.radioStop();
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blobs[id]);
  curId=id;S.mu.last=id;A.save();ma.src=url;ma.volume=S.mu.vol;
  ma.play().then(function(){playing=true;upd()}).catch(function(){playing=false;upd();A.toast('Nu pot reda „'+nice(t.n).t+'”')});
  meta(t);upd();
}
function toggle(){
  if(!tracks.length){A.toast('Alege întâi folderul cu muzică');return}
  if(!curId||!ma.src){play(S.mu.last&&idx(S.mu.last)>=0?S.mu.last:tracks[0].id);return}
  if(ma.paused){if(A.radioStop)A.radioStop();ma.play().catch(function(){})}else ma.pause();
}
function step(d){
  if(!tracks.length)return;
  if(d<0&&ma.currentTime>4){ma.currentTime=0;return}
  var i=idx(curId);
  if(S.mu.shuf&&tracks.length>1){var j;do{j=Math.floor(Math.random()*tracks.length)}while(j===i);play(tracks[j].id);return}
  i=i<0?0:(i+d+tracks.length)%tracks.length;play(tracks[i].id);
}
ma.addEventListener('play',function(){playing=true;upd()});
ma.addEventListener('pause',function(){playing=false;upd()});
ma.addEventListener('ended',function(){
  if(S.mu.rep==='one'){ma.currentTime=0;ma.play();return}
  var i=idx(curId);if(S.mu.rep==='off'&&!S.mu.shuf&&i===tracks.length-1){playing=false;upd();return}
  step(1);
});
var lastT=0;ma.addEventListener('timeupdate',function(){var n=Date.now();if(n-lastT>500){lastT=n;hooks.forEach(function(f){try{f(true)}catch(e){}})}});
A.musicPause=function(){if(!ma.paused)ma.pause()};
// pentru controlul prin gesturi
A.music={toggle:toggle,playing:function(){return !ma.paused&&!!ma.src},has:function(){return tracks.length>0},
  vol:function(d){S.mu.vol=Math.max(0,Math.min(1,Math.round((S.mu.vol+d)*20)/20));ma.volume=S.mu.vol;A.save();
    var v=document.querySelectorAll('.mu-v');for(var i=0;i<v.length;i++)v[i].value=Math.round(S.mu.vol*100);return S.mu.vol}};
A.musicAdd=addFiles; // folosit și la verificare

/* butoanele de pe ecranul blocat / căști */
function meta(t){
  if(!('mediaSession' in navigator))return;var x=nice(t.n);
  try{navigator.mediaSession.metadata=new MediaMetadata({title:x.t,artist:x.a||t.f||'Muzica mea',album:'Ceas'})}catch(e){}
}
if('mediaSession' in navigator){var ms=navigator.mediaSession;
  [['play',function(){toggle()}],['pause',function(){ma.pause()}],['previoustrack',function(){step(-1)}],['nexttrack',function(){step(1)}],
   ['seekto',function(e){if(e&&e.seekTime!=null)ma.currentTime=e.seekTime}]].forEach(function(a){try{ms.setActionHandler(a[0],a[1])}catch(e){}});
}

/* ---------- alegerea folderului ---------- */
// Folderul ales ÎNLOCUIEȘTE lista: rămân doar melodiile din el (inclusiv subfoldere).
// Dacă telefonul nu știe să aleagă foldere, deschide alegerea de fișiere: selectezi toate melodiile din folder.
var CHROME=+((navigator.userAgent.match(/Chrome\/(\d+)/)||[])[1]||0);
var DIR_OK=!/Android/.test(navigator.userAgent)||CHROME>=132;
function pth(f){return f._p||f.webkitRelativePath||f.name}
// 1) showDirectoryPicker (Chrome nou): citește tot folderul, cu subfoldere
function pickDir(){
  return window.showDirectoryPicker({id:'muzica',mode:'read',startIn:'music'}).then(function(h){
    var out=[];busy='Citesc folderul '+h.name+'…';upd();
    function walk(d,path){return (async function(){for await (var e of d.values()){
      if(e.kind==='file'){if(AUD.test(e.name)){var f=await e.getFile();try{f._p=path+e.name}catch(x){}out.push(f)}}
      else await walk(e,path+e.name+'/')}})()}
    return walk(h,h.name+'/').then(function(){busy='';upd();if(out.length)addFiles(out,true,h.name);else A.toast('Nu am găsit melodii în '+h.name)});
  });
}
// 2) <input> cu webkitdirectory; unde nu există, telefonul deschide alegerea de fișiere (fără filtru → aplicația Fișiere, cu selecție multiplă)
function pickInput(){
  var inp=document.createElement('input');inp.type='file';inp.multiple=true;
  inp.setAttribute('webkitdirectory','');inp.setAttribute('directory','');
  inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=function(){var fs=[].slice.call(inp.files||[]);inp.remove();if(fs.length)addFiles(fs,true)};
  inp.click();
}
// Chrome vechi: alegi melodiile pe rând (sau mai multe odată, dacă telefonul permite).
// Prima alegere începe o listă nouă; apoi „Mai alege” le adaugă pe următoarele din același folder.
function pickFiles(first){
  var inp=document.createElement('input');inp.type='file';inp.multiple=true;
  inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=function(){var fs=[].slice.call(inp.files||[]);inp.remove();
    if(!first){var have={};tracks.forEach(function(t){have[t.n]=1});fs=fs.filter(function(f){return !have[f.name]})}
    if(!fs.length){if(!first)more(0);return}
    addFiles(fs,first,'',function(n){more(n)})};
  inp.click();
}
function more(n){
  A.sheet('Mai alegi?','<p style="opacity:.85;margin-bottom:12px;line-height:1.45">'+(n?'Am pus '+n+(n===1?' melodie':' melodii'):'Nicio melodie nouă')+'. În listă sunt acum <b>'+tracks.length+'</b>.<br>Alegi și următoarea melodie din același folder?</p><div class="btns"><button class="mb pri" id="mumo">➕ Mai alege</button><button class="mb" id="muok">✓ Gata</button></div>',function(b){
    $('#mumo',b).onclick=function(){A.closePanel();pickFiles(false)};$('#muok',b).onclick=A.closePanel});
}
function pick(){
  if(window.showDirectoryPicker){pickDir().catch(function(e){busy='';upd();if(!e||e.name!=='AbortError')pickInput()});return}
  pickInput();
}
function folderOf(fs){
  var p=fs[0]?pth(fs[0]):'';return p.indexOf('/')>0?p.split('/')[0]:'';
}
function addFiles(fs,replace,dirName,done){
  fs=fs.filter(function(f){return /^audio\//.test(f.type)||AUD.test(f.name)});
  if(!fs.length){A.toast('Nu am găsit melodii acolo');return}
  fs.sort(function(a,b){return pth(a).localeCompare(pth(b),'ro',{numeric:true})});
  if(replace){ma.pause();ma.removeAttribute('src');curId=null;S.mu.last=null;clearAll();S.mu.dir=dirName||folderOf(fs);A.save()}
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
  var base=Date.now(),o0=tracks.length?tracks[tracks.length-1].o+1:0,i=0,fail=0;
  busy='Copiez melodiile… 0 / '+fs.length;upd();
  (function next(){
    if(i>=fs.length){busy='';upd();if(done){done(fs.length);return}A.toast((S.mu.dir?'📁 '+S.mu.dir+': ':'')+fs.length+' melodii în listă'+(fail?' (unele nu au încăput în memorie)':''));return}
    var f=fs[i],folderName=pth(f).split('/').slice(-2,-1)[0]||'';
    var t={id:base+'-'+i,n:f.name,f:folderName,o:o0+i};
    putTrack(t,f).then(function(ok){if(!ok)fail++;tracks.push(t);i++;busy='Copiez melodiile… '+i+' / '+fs.length;
      if(i%5===0||i===fs.length)upd();next()});
  })();
}
var busy='';

/* ---------- interfața playerului (mod întreg și panoul din dreapta) ---------- */
function tm(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+pad(s%60)}
function render(root,full){
  root.innerHTML='<div class="mu'+(full?' full':'')+'">'+
    '<div class="mu-now"><div class="mu-art">♪</div><div class="mu-ti"><b></b><small></small></div></div>'+
    '<div class="mu-bar"><span class="mu-c">0:00</span><input type="range" class="mu-seek" min="0" max="1000" value="0"><span class="mu-d">0:00</span></div>'+
    '<div class="mu-ctl"><button class="mb mu-sh" title="Amestecă">🔀</button><button class="mb mu-pr">⏮</button><button class="mb pri mu-pp">▶</button><button class="mb mu-nx">⏭</button><button class="mb mu-rp" title="Repetă">🔁</button></div>'+
    '<div class="mu-vol"><span>🔈</span><input type="range" class="mu-v" min="0" max="100" value="'+Math.round(S.mu.vol*100)+'"><span>🔊</span></div>'+
    '<div class="mu-act"><button class="mb mu-fo">📁 '+(tracks.length?'Schimbă folderul':'Alege folderul')+'</button><button class="mb mu-cl" title="Golește lista">🗑</button></div>'+
    '<div class="mu-dir"></div>'+
    '<div class="mu-busy"></div><input class="inp mu-q" placeholder="Caută în listă…"><div class="mu-list"></div></div>';
  var el=function(s){return $(s,root)},seeking=false,q='',lastList='';
  el('.mu-pp').onclick=toggle;el('.mu-pr').onclick=function(){step(-1)};el('.mu-nx').onclick=function(){step(1)};
  el('.mu-sh').onclick=function(){S.mu.shuf=!S.mu.shuf;A.save();A.toast(S.mu.shuf?'Ordine amestecată':'Ordine normală');draw()};
  el('.mu-rp').onclick=function(){S.mu.rep={all:'one',one:'off',off:'all'}[S.mu.rep];A.save();A.toast({all:'Repetă toată lista',one:'Repetă melodia',off:'Fără repetare'}[S.mu.rep]);draw()};
  el('.mu-v').oninput=function(){S.mu.vol=this.value/100;ma.volume=S.mu.vol;A.save()};
  var sk=el('.mu-seek');sk.oninput=function(){seeking=true};sk.onchange=function(){if(ma.duration)ma.currentTime=sk.value/1000*ma.duration;seeking=false};
  el('.mu-fo').onclick=function(){
    if(window.showDirectoryPicker||DIR_OK){pick();return}
    A.sheet('Alege muzica','<p style="opacity:.85;margin-bottom:10px;line-height:1.45">Chrome-ul de pe telefon ('+(CHROME||'?')+') nu știe încă să aleagă un folder întreg. Actualizează <b>Google Chrome</b> din Magazin Play / AppGallery (versiunea 132 sau mai nouă) și apoi folderul se alege dintr-o apăsare.</p>'+
      '<p style="opacity:.85;margin-bottom:12px;line-height:1.45">Până atunci apasă <b>🎵 Alege melodiile</b>: intri în folderul cu muzică și alegi o melodie (sau mai multe, dacă te lasă). După fiecare alegere te întreb dacă mai vrei una din același folder. Lista veche se înlocuiește cu cele alese acum.</p>'+
      '<div class="btns"><button class="mb pri" id="mupf">🎵 Alege melodiile</button><button class="mb" id="mupk">📁 Încearcă folderul</button><button class="mb" id="muno">Renunță</button></div>',function(b){
      $('#mupk',b).onclick=function(){A.closePanel();pickInput()};$('#mupf',b).onclick=function(){A.closePanel();pickFiles(true)};$('#muno',b).onclick=A.closePanel})};
  el('.mu-cl').onclick=function(){if(!tracks.length)return;A.sheet('Golește lista','<p style="opacity:.8;margin-bottom:12px">Scot toate cele '+tracks.length+' melodii din aplicație? Fișierele de pe telefon rămân neatinse.</p><div class="btns"><button class="mb danger" id="mucl">Golește</button><button class="mb" id="muno">Renunță</button></div>',function(b){
    $('#mucl',b).onclick=function(){ma.pause();ma.removeAttribute('src');curId=null;clearAll();S.mu.dir='';A.save();A.closePanel();upd()};$('#muno',b).onclick=A.closePanel})};
  el('.mu-q').oninput=function(){q=this.value.trim().toLowerCase();list()};
  el('.mu-list').onclick=function(e){var r=e.target.closest('[data-id]');if(r){if(r.dataset.id===curId)toggle();else play(r.dataset.id)}};
  function list(){
    var h='';if(!tracks.length)h='<div class="mu-empty">Nicio melodie încă.<br>Apasă <b>📁 Alege folderul</b> și selectează folderul cu muzică (de ex. Music sau Download).</div>';
    else tracks.forEach(function(t,i){var x=nice(t.n);if(q&&(x.t+' '+x.a+' '+t.f).toLowerCase().indexOf(q)<0)return;
      h+='<div class="mu-it'+(t.id===curId?' on':'')+'" data-id="'+t.id+'"><i>'+(t.id===curId?(playing?'▶':'❚❚'):(i+1))+'</i><span><b>'+esc(x.t)+'</b>'+(x.a||t.f?'<small>'+esc(x.a||t.f)+'</small>':'')+'</span></div>'});
    if(h!==lastList){lastList=h;el('.mu-list').innerHTML=h}
  }
  function prog(){var d=ma.duration||0;el('.mu-c').textContent=tm(ma.currentTime);el('.mu-d').textContent=d?tm(d):'0:00';if(!seeking)sk.value=d?Math.round(ma.currentTime/d*1000):0}
  function draw(onlyTime){
    if(onlyTime){prog();return}
    var t=cur(),x=t?nice(t.n):null;
    el('.mu-ti b').textContent=x?x.t:(tracks.length?tracks.length+' melodii':'Muzica mea');
    el('.mu-ti small').textContent=x?(x.a||t.f||''):(tracks.length?'apasă ▶ ca să pornești':'alege un folder de pe telefon');
    el('.mu-pp').textContent=playing?'⏸':'▶';el('.mu-art').classList.toggle('spin',playing);
    el('.mu-sh').classList.toggle('on',S.mu.shuf);el('.mu-rp').classList.toggle('on',S.mu.rep!=='off');el('.mu-rp').textContent=S.mu.rep==='one'?'🔂':'🔁';
    el('.mu-fo').textContent='📁 '+(tracks.length?'Schimbă folderul':'Alege folderul');
    el('.mu-dir').textContent=tracks.length?'📁 '+(S.mu.dir||'melodiile alese')+' · '+tracks.length+' melodii':'';el('.mu-dir').style.display=tracks.length?'':'none';
    el('.mu-busy').textContent=busy;el('.mu-busy').style.display=busy?'':'none';
    prog();list();
  }
  hooks.push(draw);draw();
  return {destroy:function(){hooks=hooks.filter(function(f){return f!==draw})}};
}

A.mode({id:'muzica',name:'Muzică',icon:'🎵',desc:'melodiile tale de pe telefon',init:function(root){
  root.innerHTML='<div class="mw mu-mw"></div>';return render($('.mu-mw',root),true);
}});
A.widget(function(){
  if(!S.wMusic)return '';var t=cur();
  if(t&&(playing||S.mode==='sumar'))return (playing?'🎵 ':'⏸ ')+esc(nice(t.n).t);
  return '🎵 Muzică';
},{title:'🎵 Muzică',render:function(r){return render(r,false)},sumar:true});

openDB().then(loadAll).then(function(){upd()});
})();
