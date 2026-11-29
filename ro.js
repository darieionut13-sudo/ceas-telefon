/* Date românești: sărbători, onomastici, proverbe, fazele lunii */
(function(){
'use strict';
var RO={};

/* Paștele ortodox (calendar gregorian, valabil 1900–2099) */
RO.easter=function(y){
  var a=y%4,b=y%7,c=y%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7,n=d+e+114;
  var m=Math.floor(n/31),day=n%31+1;
  var dt=new Date(y,m-1,day);dt.setDate(dt.getDate()+13);return dt;
};
function add(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x}
function key(d){return (d.getMonth()+1)+'-'+d.getDate()}

/* Onomastici pe date fixe: s = sărbătoarea, n = nume */
RO.fixed={
'1-1':{s:'Sf. Vasile cel Mare',n:['Vasile','Vasilica','Vasilică']},
'1-6':{s:'Boboteaza (Botezul Domnului)',n:['Iordan','Iordana','Bogdan','Bogdana']},
'1-7':{s:'Soborul Sf. Ioan Botezătorul',n:['Ion','Ioan','Ioana','Ionel','Ionela','Ionuț','Oana','Ionica','Nelu']},
'1-17':{s:'Sf. Antonie cel Mare',n:['Anton','Antonia','Antonela','Antoaneta','Toni']},
'1-18':{s:'Sf. Atanasie și Chiril',n:['Atanasie','Chiril']},
'1-25':{s:'Sf. Grigorie Teologul',n:['Grigore','Grigorița']},
'1-30':{s:'Sfinții Trei Ierarhi',n:['Vasile','Grigore','Ioan']},
'2-2':{s:'Întâmpinarea Domnului',n:[]},
'2-3':{s:'Sf. Simeon și Proorocița Ana',n:['Simion','Simona']},
'2-10':{s:'Sf. Haralambie',n:['Haralambie','Haralamb']},
'2-14':{s:'Sf. Trifon',n:['Trifon','Valentin','Valentina']},
'3-9':{s:'Sfinții 40 de Mucenici',n:[]},
'3-25':{s:'Buna Vestire',n:[]},
'4-23':{s:'Sf. Mare Mucenic Gheorghe',n:['Gheorghe','George','Georgiana','Gheorghița','Georgeta','Gelu','Gigi']},
'4-25':{s:'Sf. Apostol Marcu',n:['Marcu','Marcel']},
'5-21':{s:'Sf. Împărați Constantin și Elena',n:['Constantin','Elena','Costel','Costin','Costică','Ileana','Ilinca','Lenuța','Dinu']},
'6-24':{s:'Nașterea Sf. Ioan Botezătorul (Sânziene)',n:['Ioan','Sânziana']},
'6-29':{s:'Sf. Apostoli Petru și Pavel',n:['Petru','Pavel','Paul','Paula','Petrică','Petruța','Petronela']},
'7-17':{s:'Sf. Mare Muceniță Marina',n:['Marina']},
'7-20':{s:'Sf. Proroc Ilie',n:['Ilie','Iliuță','Ilinca']},
'7-22':{s:'Sf. Maria Magdalena',n:['Magdalena','Mădălina','Mădălin']},
'7-25':{s:'Adormirea Sf. Ana',n:['Ana','Anca','Anișoara','Ancuța']},
'7-27':{s:'Sf. Mare Mucenic Pantelimon',n:['Pantelimon','Panteleimon']},
'8-6':{s:'Schimbarea la Față',n:[]},
'8-15':{s:'Adormirea Maicii Domnului',n:['Maria','Marian','Mariana','Marius','Mărioara','Măriuca','Mia']},
'8-29':{s:'Tăierea capului Sf. Ioan Botezătorul',n:[]},
'9-8':{s:'Nașterea Maicii Domnului',n:['Maria']},
'9-9':{s:'Sf. Ioachim și Ana',n:['Ioachim']},
'9-14':{s:'Înălțarea Sfintei Cruci',n:[]},
'10-14':{s:'Sf. Cuvioasă Parascheva',n:['Parascheva','Paraschiva','Paraschiv']},
'10-26':{s:'Sf. Mare Mucenic Dimitrie',n:['Dumitru','Dumitrița','Dimitrie','Mitică','Dumitra']},
'10-27':{s:'Sf. Dimitrie cel Nou',n:['Dumitru']},
'11-8':{s:'Sf. Arhangheli Mihail și Gavriil',n:['Mihai','Mihail','Mihaela','Gabriel','Gabriela','Gavril','Mihaița']},
'11-14':{s:'Sf. Apostol Filip',n:['Filip']},
'11-16':{s:'Sf. Apostol Matei',n:['Matei']},
'11-21':{s:'Intrarea în Biserică a Maicii Domnului',n:[]},
'11-25':{s:'Sf. Mare Muceniță Ecaterina',n:['Ecaterina','Cătălina','Cătălin','Caterina']},
'11-30':{s:'Sf. Apostol Andrei',n:['Andrei','Andreea','Andra','Andrada']},
'12-6':{s:'Sf. Ierarh Nicolae',n:['Nicolae','Nicoleta','Nicu','Niculina','Nicușor','Neculai']},
'12-12':{s:'Sf. Ierarh Spiridon',n:['Spiridon']},
'12-25':{s:'Nașterea Domnului',n:['Cristian','Cristina','Crăciun','Cristi']},
'12-27':{s:'Sf. Arhidiacon Ștefan',n:['Ștefan','Ștefania','Ștefana','Fănel']}
};

/* Sărbători ale anului y: {d:Date, n:nume, legal:bool, icon} */
RO.holidays=function(y){
  var E=RO.easter(y),L=[];
  function f(m,d,n,legal,ic){L.push({d:new Date(y,m-1,d),n:n,legal:legal,ic:ic||'🎉'})}
  function v(off,n,legal,ic){L.push({d:add(E,off),n:n,legal:legal,ic:ic||'✝️'})}
  f(1,1,'Anul Nou',true,'🎆');f(1,2,'A doua zi de Anul Nou',true,'🎆');
  f(1,6,'Boboteaza',true,'✝️');f(1,7,'Sf. Ioan Botezătorul',true,'✝️');
  f(1,24,'Ziua Unirii Principatelor Române',true,'🇷🇴');
  f(2,14,'Ziua Îndrăgostiților',false,'❤️');f(2,24,'Dragobetele',false,'💕');
  f(3,1,'Mărțișorul',false,'🌸');f(3,8,'Ziua Femeii',false,'💐');
  v(-7,'Floriile',false,'🌿');v(-2,'Vinerea Mare',true);v(0,'Paștele',true,'🥚');v(1,'A doua zi de Paște',true,'🥚');
  f(5,1,'Ziua Muncii',true,'🛠️');f(5,9,'Ziua Europei',false,'🇪🇺');
  v(39,'Înălțarea Domnului · Ziua Eroilor',false);
  v(49,'Rusaliile',true,'🕊️');v(50,'A doua zi de Rusalii',true,'🕊️');
  f(6,1,'Ziua Copilului',true,'🎈');
  f(8,15,'Adormirea Maicii Domnului',true,'✝️');
  f(11,30,'Sf. Andrei',true,'✝️');f(12,1,'Ziua Națională a României',true,'🇷🇴');
  f(12,6,'Sf. Nicolae',false,'🎁');f(12,24,'Ajunul Crăciunului',false,'🎄');
  f(12,25,'Crăciunul',true,'🎄');f(12,26,'A doua zi de Crăciun',true,'🎄');f(12,31,'Revelionul',false,'🥂');
  L.sort(function(a,b){return a.d-b.d});return L;
};

/* Informații pentru o zi */
RO.day=function(d){
  var y=d.getFullYear(),k=key(d),r={saint:null,names:[],hol:[]};
  var fx=RO.fixed[k];if(fx){r.saint=fx.s;r.names=fx.n.slice()}
  var E=RO.easter(y);
  if(key(add(E,-7))===k){r.names=r.names.concat(['Florin','Florina','Florentina','Florica','Viorel','Viorica'])}
  RO.holidays(y).forEach(function(h){if(key(h.d)===k)r.hol.push(h)});
  return r;
};
RO.nextLegal=function(d){
  var t=new Date(d.getFullYear(),d.getMonth(),d.getDate()),L=RO.holidays(d.getFullYear()).concat(RO.holidays(d.getFullYear()+1));
  for(var i=0;i<L.length;i++)if(L[i].legal&&L[i].d>t)return L[i];return null;
};

/* Faza lunii */
RO.moon=function(d){
  var syn=29.530588853,ref=Date.UTC(2000,0,6,18,14);
  var age=((d.getTime()-ref)/864e5)%syn;if(age<0)age+=syn;
  var i=Math.floor((age/syn)*8+0.5)%8;
  var N=['Lună nouă','Semilună în creștere','Primul pătrar','Lună în creștere','Lună plină','Lună în descreștere','Ultimul pătrar','Semilună în descreștere'];
  var I=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'];
  var ill=Math.round((1-Math.cos(age/syn*2*Math.PI))/2*100);
  return {name:N[i],icon:I[i],age:age,ill:ill};
};

RO.dayOfYear=function(d){return Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(d.getFullYear(),0,1))/864e5)+1};
RO.week=function(d){var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));var n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);var y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/864e5+1)/7)};
RO.zile=function(n){if(n===0)return 'azi';if(n===1)return '1 zi';var r=n%100;return n+(r>=1&&r<=19?' zile':' de zile')};

RO.proverbs=[
'Cine se scoală de dimineață, departe ajunge.','Graba strică treaba.','Ce ție nu-ți place, altuia nu-i face.',
'Prietenul la nevoie se cunoaște.','Socoteala de acasă nu se potrivește cu cea din târg.','Cine sapă groapa altuia cade singur în ea.',
'Vorba dulce mult aduce.','Ziua bună se cunoaște de dimineață.','Nu lăsa pe mâine ce poți face azi.',
'Picătură cu picătură se face lacul.','Bate fierul cât e cald.','Cine nu riscă nu câștigă.',
'Ochii care nu se văd se uită.','Lupul își schimbă părul, dar năravul ba.','Apa trece, pietrele rămân.',
'Cine se aseamănă se adună.','Fă bine și aruncă-l în apă.','Omul sfințește locul.',
'Paza bună trece primejdia rea.','Cine are carte are parte.','Unde-s doi, puterea crește.',
'Încetul cu încetul se face oțetul.','Râde ciob de oală spartă.','Nu e frumos ce e frumos, e frumos ce-mi place mie.',
'Cu răbdarea treci marea.','Ulciorul nu merge de multe ori la apă.','Mai bine mai târziu decât niciodată.',
'Calul de dar nu se caută la dinți.','Când pisica nu-i acasă, șoarecii joacă pe masă.','Cine aleargă după doi iepuri nu prinde niciunul.',
'Nu tot ce zboară se mănâncă.','Vrabia mălai visează.','Munca e brățară de aur.',
'Gura păcătosului adevăr grăiește.','Vorba multă, sărăcia omului.','Omul cât trăiește învață.',
'Ce naște din pisică șoareci mănâncă.','Lenea e cucoană mare care n-are de mâncare.','Cine împarte parte-și face.',
'Banul alb e pentru zile negre.'
];
RO.proverb=function(d){return RO.proverbs[(RO.dayOfYear(d)+d.getFullYear())%RO.proverbs.length]};

window.RO=RO;
})();
