/* 3 fețe animate de Crăciun: Munți, Spiriduși, Moș Crăciun */
(function(){
'use strict';
var A=window.APP;if(!A)return;
var S=A.S,pad=A.pad,F=A.F,TAU=Math.PI*2;
function face(o){F.push(o)}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function off(w,h,dpr){var c=document.createElement('canvas');c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);var x=c.getContext('2d');x.scale(dpr,dpr);return {c:c,x:x}}
function blit(x,o){x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(o.c,0,0);x.restore()}
/* fulgi de zăpadă */
function Snow(w,h,n,k){
  var r=rng(7),f=[];for(var i=0;i<n;i++)f.push({x:r()*w,y:r()*h,r:(r()*2+.7)*k,v:(r()*.5+.3)*k,p:r()*TAU});
  var last=0;
  return function(x){var now=performance.now(),dt=last?Math.min(80,now-last)/16:1;last=now;
    x.fillStyle='rgba(255,255,255,.88)';x.beginPath();
    f.forEach(function(s){s.y+=s.v*dt;s.p+=.02*dt;s.x+=Math.sin(s.p)*.35*dt;if(s.y>h+4){s.y=-4;s.x=Math.random()*w}x.moveTo(s.x+s.r,s.y);x.arc(s.x,s.y,s.r,0,TAU)});
    x.fill()};
}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
function timeStr(p){return p.hs+':'+pad(p.m)}

/* =========================================================
   1. MUNȚI DE CRĂCIUN – ceasul se ascunde 20% după munți
   ========================================================= */
face({name:'Munți de Crăciun',cat:'Crăciun',cls:'xmnt',sw:'#22385e',smooth:true,init:function(root){
  var c=A.mkCanvas(root),x=c.ctx,W=c.w,H=c.h,d=c.dpr,R=rng(1225),k=Math.max(.7,Math.min(W,H)/400);
  /* creasta muntelui: deplasarea punctului de mijloc (arată natural) */
  function ridge(seed,rough){var r=rng(seed),N=256,a=new Array(N+1),st=N,amp=1;a[0]=r()*2-1;a[N]=r()*2-1;
    while(st>1){var h=st/2;for(var i=h;i<N;i+=st)a[i]=(a[i-h]+a[i+h])/2+(r()*2-1)*amp;amp*=rough;st=h}return a}
  function ys(arr,base,amp){var o=[];for(var i=0;i<=256;i++)o.push(base-(arr[i]+.6)*amp);return o}
  /* profil cu vârfuri adevărate: piscuri ascuțite (mai înalte spre margini) + zgomot de creastă */
  function prof(seed,rough,np,base,amp,valley){var r=rng(seed*3+1),a=ridge(seed,rough),pk=[],o=[],i,j;
    for(j=0;j<np;j++){var c=(j+.15+r()*.7)/np,edge=Math.abs(2*c-1);pk.push([c,.07+r()*.09,(valley?.45+.55*edge:.6+.4*r())*(.75+r()*.25)])}
    for(i=0;i<=256;i++){var u=i/256,v=0;for(j=0;j<np;j++){var t=1-Math.abs(u-pk[j][0])/pk[j][1];if(t>0)v=Math.max(v,pk[j][2]*(t*t*(3-2*t)*.35+t*.65))}
      o.push(base-(v+.16*a[i]+.12)*amp)}return o}
  function yAt(Y,px){var f=Math.max(0,Math.min(256,px/W*256)),i=Math.floor(f),t=f-i;return Y[i]*(1-t)+(Y[Math.min(256,i+1)])*t}
  var port=H>W;
  var farA=H*(port?.16:.3),midA=H*(port?.17:.32);
  var far=prof(11,.55,port?4:6,H*(port?.62:.64),farA,false);
  var mid=prof(23,.5,port?3:5,H*(port?.74:.84),midA,true);
  var front=ys(ridge(37,.42),H*.92,H*.04);
  /* mărimea și locul ceasului: 20% din înălțimea cifrelor intră după munți */
  var fs=Math.min(W*(port?.29:.24),H*(port?.2:.56)),tw;
  x.font='600 '+fs+'px Inter,Roboto,sans-serif';tw=x.measureText('88:88').width;if(tw>W*.9){fs*=W*.9/tw;tw=W*.9}
  var capH=fs*.72,cx=W/2,sum=0,n=0;for(var px=cx-tw/2;px<=cx+tw/2;px+=4){sum+=yAt(mid,px);n++}
  var base=sum/n+capH*.2,top=base-capH;
  /* cer + stele + lună (static) */
  var bg=off(W,H,d),b=bg.x,g=b.createLinearGradient(0,0,0,H);g.addColorStop(0,'#070d22');g.addColorStop(.55,'#17284d');g.addColorStop(1,'#3b5583');b.fillStyle=g;b.fillRect(0,0,W,H);
  for(var i=0;i<160;i++){var sx=R()*W,sy=R()*H*.6;b.fillStyle='rgba(255,255,255,'+(R()*.6+.2).toFixed(2)+')';b.fillRect(sx,sy,R()<.1?2:1,R()<.1?2:1)}
  var mx=port?W*.78:W*.88,my=port?H*.1:H*.14,mr=Math.min(W,H)*.055;
  g=b.createRadialGradient(mx,my,mr*.5,mx,my,mr*4);g.addColorStop(0,'rgba(255,248,220,.35)');g.addColorStop(1,'rgba(255,248,220,0)');b.fillStyle=g;b.fillRect(0,0,W,H);
  b.fillStyle='#fdf6e3';b.beginPath();b.arc(mx,my,mr,0,TAU);b.fill();b.fillStyle='rgba(200,190,170,.35)';[[.3,-.2,.18],[-.25,.15,.14],[.1,.35,.1]].forEach(function(q){b.beginPath();b.arc(mx+q[0]*mr,my+q[1]*mr,q[2]*mr,0,TAU);b.fill()});
  /* aurora (o bandă lată care alunecă încet) */
  var au=off(W*2,H*.55,1),ax=au.x;
  for(var X=0;X<W*2;X+=2){var y0=H*.14+Math.sin(X*.006)*H*.05+Math.sin(X*.017)*H*.02,hh=H*(.12+.06*Math.sin(X*.011+1));
    var ag=ax.createLinearGradient(0,y0,0,y0+hh);ag.addColorStop(0,'rgba(80,255,170,0)');ag.addColorStop(.35,'rgba(80,255,170,.22)');ag.addColorStop(1,'rgba(90,140,255,0)');ax.fillStyle=ag;ax.fillRect(X,y0,2,hh)}
  /* munții îndepărtați (în spatele ceasului) */
  /* munte realist: rocă, zăpadă cu margine zimțată, fețe în umbră / în lumina lunii, văi */
  function mountain(o,Y,amp,rock1,rock2,snowFrac,seed){
    var i,xs=function(j){return j/256*W},mn=Math.min.apply(null,Y);
    o.save();o.beginPath();o.moveTo(0,H);for(i=0;i<=256;i++)o.lineTo(xs(i),Y[i]);o.lineTo(W,H);o.closePath();
    var gg=o.createLinearGradient(0,mn,0,H);gg.addColorStop(0,rock1);gg.addColorStop(1,rock2);o.fillStyle=gg;o.fill();o.clip();
    var n2=ridge(seed+5,.72),sl=[],mx0=Math.max.apply(null,Y),alt=mn+(mx0-mn)*snowFrac;for(i=0;i<=256;i++)sl.push(Math.max(Y[i]+amp*.025,alt+amp*.12*n2[i]));
    o.beginPath();o.moveTo(0,Y[0]);for(i=1;i<=256;i++)o.lineTo(xs(i),Y[i]);for(i=256;i>=0;i--)o.lineTo(xs(i),sl[i]);o.closePath();
    var sg=o.createLinearGradient(0,mn,0,mn+amp*1.4);sg.addColorStop(0,'#f3f7ff');sg.addColorStop(1,'#bccbe3');o.fillStyle=sg;o.fill();
    for(i=0;i<256;i++){var x1=xs(i),x2=xs(i+1),i0=Math.max(0,i-5),i1=Math.min(256,i+6),sl1=(Y[i1]-Y[i0])/(xs(i1)-xs(i0)),dep=amp*1.3,lit=sl1>0;
      var a=Math.min(.42,Math.abs(sl1)*.3);if(a<.03)continue;
      var fg=o.createLinearGradient(0,Math.min(Y[i],Y[i+1]),0,Math.min(Y[i],Y[i+1])+dep);
      fg.addColorStop(0,lit?'rgba(255,248,225,'+(a*.45).toFixed(3)+')':'rgba(15,25,55,'+a.toFixed(3)+')');fg.addColorStop(1,'rgba(15,25,55,0)');
      o.fillStyle=fg;o.beginPath();o.moveTo(x1,Y[i]);o.lineTo(x2+1,Y[i+1]);o.lineTo(x2+1,Y[i+1]+dep);o.lineTo(x1,Y[i]+dep);o.closePath();o.fill()}
    var r=rng(seed);o.lineCap='round';
    for(i=2;i<255;i++){if(Y[i]<Y[i-1]&&Y[i]<Y[i+1]&&Y[i]<Y[i-2]&&Y[i]<Y[i+2]){var px=xs(i),py=Y[i];
      for(var q=0;q<3;q++){var dir=(q-1)*.55+(r()-.5)*.3,len=amp*(.5+r()*.6);o.strokeStyle='rgba(40,55,85,'+(.25+r()*.2).toFixed(2)+')';o.lineWidth=(.8+r()*1.4)*k;
        o.beginPath();o.moveTo(px,py+1);o.quadraticCurveTo(px+dir*len*.3,py+len*.5,px+dir*len*.55+(r()-.5)*4,py+len);o.stroke()}}}
    var hz=o.createLinearGradient(0,mn+amp*.6,0,H);hz.addColorStop(0,'rgba(130,160,210,0)');hz.addColorStop(1,'rgba(130,160,210,.4)');o.fillStyle=hz;o.fillRect(0,mn,W,H-mn);
    o.restore();
  }
  var fm=off(W,H,d);mountain(fm.x,far,farA,'#6c7fa0','#34456a',.5,5);
  var hz=fm.x.createLinearGradient(0,H*.55,0,H);hz.addColorStop(0,'rgba(120,150,200,0)');hz.addColorStop(1,'rgba(120,150,200,.25)');fm.x.fillStyle=hz;fm.x.fillRect(0,0,W,H);
  /* munții din față (acoperă ceasul) + brazi + sat */
  var mm=off(W,H,d),m=mm.x;mountain(m,mid,midA,'#4f5f7b','#1b2640',.55,9);
  var mist=m.createLinearGradient(0,H*.7,0,H*.95);mist.addColorStop(0,'rgba(170,195,235,0)');mist.addColorStop(1,'rgba(170,195,235,.35)');m.fillStyle=mist;m.fillRect(0,H*.6,W,H*.4);
  m.beginPath();m.moveTo(0,H);for(i=0;i<=256;i++)m.lineTo(i/256*W,front[i]);m.lineTo(W,H);m.closePath();var fg2=m.createLinearGradient(0,H*.85,0,H);fg2.addColorStop(0,'#e7eef9');fg2.addColorStop(1,'#b9c9e2');m.fillStyle=fg2;m.fill();
  function pine(px,py,h){m.fillStyle='#0d1a2b';for(var q=0;q<3;q++){var w=h*(.5-q*.12),yy=py-h*q*.28;m.beginPath();m.moveTo(px-w/2,yy);m.lineTo(px,yy-h*.5);m.lineTo(px+w/2,yy);m.fill()}
    m.fillStyle='rgba(255,255,255,.85)';m.beginPath();m.moveTo(px-h*.08,py-h*.72);m.lineTo(px,py-h*.95);m.lineTo(px+h*.08,py-h*.72);m.fill()}
  var houses=[],treeX=port?W*.5:W*.5;
  for(i=0;i<46;i++){var tx=R()*W;if(Math.abs(tx-treeX)<W*.05)continue;pine(tx,yAt(front,tx)+3,(R()*.05+.04)*H)}
  var hn=port?4:7;for(i=0;i<hn;i++){var hx=W*(.08+i*(.84/(hn-1)))+(R()-.5)*W*.04;if(Math.abs(hx-treeX)<W*.07)hx+=W*.08;
    var hy=yAt(front,hx)+H*.015,hw=H*.05,hH=H*.035;
    m.fillStyle='#3a2a20';m.fillRect(hx-hw/2,hy-hH,hw,hH);m.fillStyle='#f4f8ff';m.beginPath();m.moveTo(hx-hw*.62,hy-hH);m.lineTo(hx,hy-hH-hw*.45);m.lineTo(hx+hw*.62,hy-hH);m.fill();
    m.fillStyle='#2a1d16';m.fillRect(hx+hw*.18,hy-hH-hw*.42,hw*.1,hw*.22);
    houses.push([hx-hw*.3,hy-hH*.7,hw*.18,hH*.32],[hx+hw*.1,hy-hH*.7,hw*.18,hH*.32])}
  var ty=yAt(front,treeX)+H*.02,th=H*(port?.12:.17);
  m.fillStyle='#0f4a2c';for(var q2=0;q2<4;q2++){var w2=th*(.62-q2*.13),yy2=ty-th*q2*.22;m.beginPath();m.moveTo(treeX-w2/2,yy2);m.lineTo(treeX,yy2-th*.42);m.lineTo(treeX+w2/2,yy2);m.fill()}
  var lights=[];for(i=0;i<22;i++){var lt=R(),lyy=ty-lt*th*.85,half=th*(.31-lt*.27);lights.push([treeX+(R()*2-1)*half*.85,lyy-R()*th*.06,['#ff4d4d','#ffd23f','#5fd1ff','#7cff6b','#ff7ad9'][i%5],R()*TAU])}
  /* ceasul: desenat o dată pe secundă, cu strălucire */
  var ck=off(W,H,d),lastS=-1,snow=Snow(W,H,port?90:110,k);
  function drawClock(dd,p){var o=ck.x;o.clearRect(0,0,W,H);o.textAlign='center';o.textBaseline='alphabetic';
    o.font='600 '+fs+'px Inter,Roboto,sans-serif';o.shadowColor='rgba(255,170,60,.85)';o.shadowBlur=fs*.14;o.fillStyle='#ffe3a3';o.fillText(timeStr(p),cx,base);o.shadowBlur=0;
    o.font='500 '+Math.max(12,fs*.13)+'px Inter,sans-serif';o.fillStyle='rgba(230,240,255,.85)';
    var line=(S.date?A.ZILE[dd.getDay()]+', '+dd.getDate()+' '+A.LUNI[dd.getMonth()]:'')+(S.sec?(S.date?'  ·  ':'')+pad(p.s):'')+(S.h24?'':'  '+p.ap);
    o.fillText(line,cx,top-fs*.14)}
  return function(dd,p,sc){
    var t=performance.now()/1000;
    if(p.s!==lastS){lastS=p.s;drawClock(dd,p)}
    x.setTransform(1,0,0,1,0,0);x.drawImage(bg.c,0,0);
    x.save();x.globalAlpha=.55+.25*Math.sin(t*.3);var ox=-((t*6)%W)*d;x.drawImage(au.c,0,0,au.c.width,au.c.height,ox,0,au.c.width*d,au.c.height*d);x.restore();
    x.drawImage(fm.c,0,0);x.drawImage(ck.c,0,0);x.drawImage(mm.c,0,0);
    x.setTransform(d,0,0,d,0,0);
    houses.forEach(function(h,j){x.fillStyle='rgba(255,'+(196+Math.round(30*Math.sin(t*3+j)))+',90,'+(.75+.25*Math.sin(t*2.3+j*1.7)).toFixed(2)+')';x.fillRect(h[0],h[1],h[2],h[3])});
    lights.forEach(function(l){var a=.35+.65*Math.max(0,Math.sin(t*2.2+l[3]));x.globalAlpha=a;x.fillStyle=l[2];x.beginPath();x.arc(l[0],l[1],1.8*k,0,TAU);x.fill()});x.globalAlpha=1;
    x.fillStyle='#ffd23f';x.shadowColor='#ffd23f';x.shadowBlur=8*k;x.beginPath();x.arc(treeX,ty-th*.98,2.6*k,0,TAU);x.fill();x.shadowBlur=0;
    snow(x);
  };
}});

/* =========================================================
   2. SPIRIDUȘII – cifre din cutii-cadou, construite de spiriduși
   ========================================================= */
var D5={'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],
'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11111','00010','00100','00010','00001','10001','01110'],
'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','11110','00001','00001','10001','01110'],
'6':['00110','01000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00010','01100'],' ':['00000','00000','00000','00000','00000','00000','00000']};
face({name:'Spiriduși',cat:'Crăciun',cls:'xelf',sw:'#2e9e4f',smooth:true,init:function(root){
  var c=A.mkCanvas(root),x=c.ctx,W=c.w,H=c.h,d=c.dpr,R=rng(42),port=H>W;
  /* așezarea cifrelor: culcat pe un rând, în picioare ora deasupra minutelor */
  var slots=port?[[0,0],[6,0],[0,9],[6,9]]:[[0,0],[6,0],[14,0],[20,0]],cols=port?11:25,rows=port?16:7;
  var gy=H*(port?.9:.86),topM=H*(port?.12:.2);
  var cs=Math.min(W*.9/cols,(gy-topM)/rows),ox=(W-cols*cs)/2,oy=gy-rows*cs;
  var colon=port?[]:[[12,2],[12,4]];
  var COL=['#d7263d','#1f9d55','#f2b705','#2b7bd6','#e6e6e6'];
  function key(c,r){return r*100+c}
  function cellXY(k){var c=k%100,r=Math.floor(k/100);return {x:ox+c*cs,y:oy+r*cs,c:c,r:r}}
  function target(p){var s=pad(p.h)+pad(p.m),set={};
    if(!S.h24&&p.h<10)s=' '+s.slice(1);
    for(var i=0;i<4;i++){var g=D5[s[i]],o=slots[i];for(var r=0;r<7;r++)for(var cc=0;cc<5;cc++)if(g[r][cc]==='1')set[key(o[0]+cc,o[1]+r)]=1}
    colon.forEach(function(q){set[key(q[0],q[1])]=1});return set}
  var bricks={},queue=[],tgt={};
  function color(k){return COL[(k*7+Math.floor(k/100)*3)%COL.length]}
  /* spiridușii */
  var elves=[],NE=port?5:7,pile=[ox-cs*.2,ox+cols*cs+cs*.2];
  if(pile[0]<cs)pile[0]=cs;if(pile[1]>W-cs)pile[1]=W-cs;
  for(var i=0;i<NE;i++)elves.push({x:ox+R()*cols*cs,y:gy,path:[],st:'idle',wait:R()*3,ph:R()*TAU,dir:1,carry:null,c:i%2,pose:'stand',hold:0});
  var spd=cs*7;
  function goTo(e,tx,ty){e.path=[];if(e.y<gy-1)e.path.push([e.x,gy]);e.path.push([tx,gy]);if(ty<gy-1)e.path.push([tx,ty])}
  function topSpots(){var s=[];for(var k in bricks){var b=bricks[k];if(b.dead)continue;var up=+k-100;if(Math.floor(+k/100)===0||!bricks[up])s.push(+k)}return s}
  function assign(e){
    if(queue.length){var k=queue.shift();if(!tgt[k]||bricks[k]){return}
      var p=cellXY(k),px=Math.abs(e.x-pile[0])<Math.abs(e.x-pile[1])?pile[0]:pile[1];
      e.task=k;e.st='fetch';goTo(e,px,gy);e.after=function(){e.carry=color(k);e.hold=.3;e.st='carry';goTo(e,p.x+cs/2,p.y+cs)};return}
    var r=R();e.task=null;
    if(r<.45){var sp=topSpots();if(sp.length){var k2=sp[Math.floor(R()*sp.length)],q=cellXY(k2);e.st='climb';goTo(e,q.x+cs/2,q.y);e.after=function(){e.st='sit';e.wait=3+R()*5};return}}
    if(r<.75){e.st='walk';goTo(e,ox+R()*cols*cs,gy);e.after=function(){e.st='idle';e.wait=1+R()*3};return}
    e.st='wave';e.wait=2+R()*2;
  }
  function place(e){var k=e.task;e.carry=null;if(k!=null&&tgt[k]&&!bricks[k]){bricks[k]={c:color(k),s:0}}
    var p=cellXY(k);e.y=p.y;e.st='sit';e.wait=1.5+R()*2.5}
  var snow=Snow(W,H,60,Math.max(.7,cs/25)),last=performance.now(),lastKey='';
  /* fundal static */
  var bg=off(W,H,d),b=bg.x,g=b.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1a3a');g.addColorStop(1,'#27477a');b.fillStyle=g;b.fillRect(0,0,W,H);
  for(i=0;i<90;i++){b.fillStyle='rgba(255,255,255,'+(R()*.6+.2).toFixed(2)+')';b.fillRect(R()*W,R()*gy*.8,1.5,1.5)}
  b.fillStyle='#eef4ff';b.beginPath();b.moveTo(0,gy);b.quadraticCurveTo(W*.25,gy-cs*.4,W*.5,gy);b.quadraticCurveTo(W*.75,gy+cs*.3,W,gy-cs*.2);b.lineTo(W,H);b.lineTo(0,H);b.fill();
  b.fillStyle='#c9d8ee';b.fillRect(0,gy+cs*.6,W,H);
  /* grămezile de cadouri */
  [pile[0],pile[1]].forEach(function(px){for(var q=0;q<5;q++){var bx=px-cs*.9+(q%3)*cs*.62,byy=gy-cs*.55*(1+Math.floor(q/3)),w=cs*.56;b.fillStyle=COL[q%4];b.fillRect(bx,byy,w,w);b.fillStyle='rgba(255,255,255,.85)';b.fillRect(bx+w*.42,byy,w*.16,w);b.fillRect(bx,byy+w*.42,w,w*.16)}});
  function drawBrick(px,py,col,s){var w=cs*.9*s,o=(cs-w)/2;x.fillStyle=col;rr(x,px+o,py+o,w,w,w*.12);x.fill();
    x.fillStyle='rgba(255,255,255,.85)';x.fillRect(px+o+w*.43,py+o,w*.14,w);x.fillRect(px+o,py+o+w*.43,w,w*.14);
    x.fillStyle='rgba(0,0,0,.15)';x.fillRect(px+o,py+o+w*.85,w,w*.15)}
  function drawElf(e,t){
    var s=cs*.95,X=e.x,Y=e.y,ph=e.ph,moving=e.path.length>0,climbing=moving&&Math.abs(e.path[0][0]-X)<1&&Math.abs(e.path[0][1]-Y)>1;
    var tun=e.c?'#1f9d55':'#d7263d',hat=e.c?'#d7263d':'#1f9d55',sk='#f6cfae';
    x.save();x.translate(X,Y);x.scale(e.dir,1);
    var bob=moving?Math.abs(Math.sin(ph*2))*s*.05:0,sit=e.st==='sit'&&!moving;
    x.translate(0,-bob);
    x.strokeStyle='#4a2b1a';x.lineWidth=s*.09;x.lineCap='round';
    if(sit){x.beginPath();x.moveTo(-s*.08,-s*.22);x.lineTo(s*.18,-s*.18+Math.sin(t*3+ph)*s*.04);x.moveTo(s*.06,-s*.22);x.lineTo(s*.3,-s*.16+Math.sin(t*3+ph+1)*s*.04);x.stroke();x.translate(0,s*.2)}
    else{var lg=moving?Math.sin(ph*2)*s*.12:0;x.beginPath();x.moveTo(-s*.08,-s*.25);x.lineTo(-s*.08+lg,0);x.moveTo(s*.08,-s*.25);x.lineTo(s*.08-lg,0);x.stroke()}
    x.fillStyle=tun;x.beginPath();x.moveTo(-s*.2,-s*.22);x.lineTo(-s*.13,-s*.58);x.lineTo(s*.13,-s*.58);x.lineTo(s*.2,-s*.22);x.closePath();x.fill();
    x.fillStyle='#3a2413';x.fillRect(-s*.18,-s*.33,s*.36,s*.05);x.fillStyle='#f2b705';x.fillRect(-s*.03,-s*.34,s*.06,s*.07);
    /* brațe */
    x.strokeStyle=tun;x.lineWidth=s*.08;var aL,aR;
    if(e.carry){aL=aR=-2.6}else if(climbing){aL=-2.4+Math.sin(ph*2)*.5;aR=-2.4-Math.sin(ph*2)*.5}else if(e.st==='wave'){aL=.3;aR=-2.6+Math.sin(t*9)*.45}else{aL=.35+Math.sin(ph)*.1;aR=-.35}
    [[-s*.13,aL],[s*.13,aR]].forEach(function(a){x.beginPath();x.moveTo(a[0],-s*.52);x.lineTo(a[0]-Math.sin(a[1])*s*.22,-s*.52+Math.cos(a[1])*s*.22);x.stroke();
      x.fillStyle=sk;x.beginPath();x.arc(a[0]-Math.sin(a[1])*s*.24,-s*.52+Math.cos(a[1])*s*.24,s*.045,0,TAU);x.fill()});
    /* cap, urechi ascuțite, căciulă */
    x.fillStyle=sk;x.beginPath();x.moveTo(-s*.13,-s*.7);x.lineTo(-s*.24,-s*.78);x.lineTo(-s*.12,-s*.64);x.moveTo(s*.13,-s*.7);x.lineTo(s*.24,-s*.78);x.lineTo(s*.12,-s*.64);x.fill();
    x.beginPath();x.arc(0,-s*.69,s*.13,0,TAU);x.fill();
    x.fillStyle='#2a1a10';var bl=(t+ph)%4<.12;if(bl){x.fillRect(-s*.07,-s*.7,s*.04,s*.01);x.fillRect(s*.03,-s*.7,s*.04,s*.01)}else{x.beginPath();x.arc(-s*.05,-s*.7,s*.018,0,TAU);x.arc(s*.05,-s*.7,s*.018,0,TAU);x.fill()}
    x.fillStyle='#ff9a9a';x.beginPath();x.arc(-s*.08,-s*.64,s*.025,0,TAU);x.arc(s*.08,-s*.64,s*.025,0,TAU);x.fill();
    var tip=Math.sin(t*4+ph)*s*.05;x.fillStyle=hat;x.beginPath();x.moveTo(-s*.15,-s*.76);x.quadraticCurveTo(-s*.02,-s*1.12,s*.2+tip,-s*1.02);x.lineTo(s*.15,-s*.76);x.closePath();x.fill();
    x.fillStyle='#fff';x.fillRect(-s*.16,-s*.8,s*.32,s*.06);x.beginPath();x.arc(s*.2+tip,-s*1.02,s*.05,0,TAU);x.fill();
    if(e.carry){x.restore();x.save();x.translate(X,Y-bob);drawBrickSmall(e.carry,s)}
    x.restore();
  }
  function drawBrickSmall(col,s){var w=s*.42;x.fillStyle=col;x.fillRect(-w/2,-s*1.05-w*.3,w,w);x.fillStyle='rgba(255,255,255,.85)';x.fillRect(-w*.07,-s*1.05-w*.3,w*.14,w);x.fillRect(-w/2,-s*1.05-w*.3+w*.43,w,w*.14)}
  var first=true;
  return function(dd,p,sc){
    var now=performance.now(),dt=Math.min(.1,(now-last)/1000),t=now/1000;last=now;
    if(sc){var T=target(p),ks=Object.keys(T).sort().join(',');
      if(ks!==lastKey){lastKey=ks;tgt=T;
        if(first){for(var k in T)bricks[k]={c:color(+k),s:1};first=false}
        else{var n=0;for(var k3 in bricks)if(!T[k3]&&!bricks[k3].dead){bricks[k3].dead=now+n*90;n++}
          queue=queue.filter(function(q){return T[q]});
          Object.keys(T).map(Number).filter(function(q){return !bricks[q]&&queue.indexOf(q)<0}).sort(function(a,b2){return b2-a}).forEach(function(q){queue.push(q)})}}}
    /* desen */
    x.setTransform(1,0,0,1,0,0);x.drawImage(bg.c,0,0);x.setTransform(d,0,0,d,0,0);
    for(var k4 in bricks){var bb=bricks[k4],p4=cellXY(+k4);
      if(bb.dead){var a=1-(now-bb.dead)/300;if(now<bb.dead)a=1;if(a<=0){delete bricks[k4];continue}drawBrick(p4.x,p4.y,bb.c,Math.max(.01,a));continue}
      if(bb.s<1)bb.s=Math.min(1,bb.s+dt*4);drawBrick(p4.x,p4.y,bb.c,bb.s<1?1.25-Math.abs(bb.s-.8)*1.2:1)}
    /* mișcarea spiridușilor */
    elves.forEach(function(e){
      if(e.hold>0){e.hold-=dt}
      else if(e.path.length){var tp=e.path[0],dx=tp[0]-e.x,dy=tp[1]-e.y,dist=Math.hypot(dx,dy),st=spd*dt*(e.carry?.85:1);
        if(Math.abs(dx)>.5)e.dir=dx>0?1:-1;e.ph+=dt*9;
        if(dist<=st){e.x=tp[0];e.y=tp[1];e.path.shift();if(!e.path.length&&e.after){var f=e.after;e.after=null;f()}}
        else{e.x+=dx/dist*st;e.y+=dy/dist*st}}
      else if(e.st==='carry'){place(e)}
      else{e.wait-=dt;if(queue.length&&e.st!=='fetch')assign(e);else if(e.wait<=0)assign(e)}
      if(e.st==='sit'&&e.task!=null&&!e.path.length)e.task=null;
    });
    elves.slice().sort(function(a2,b3){return a2.y-b3.y}).forEach(function(e){drawElf(e,t)});
    /* ora mică sus, ca să se citească oricând */
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.85)';x.font='600 '+Math.max(13,cs*.6)+'px Inter,sans-serif';
    x.fillText(timeStr(p)+(S.sec?':'+pad(p.s):'')+(S.h24?'':' '+p.ap)+(S.date?'  ·  '+A.ZILE[dd.getDay()]+' '+dd.getDate()+' '+A.LUNI[dd.getMonth()]:''),W/2,Math.max(16,oy*.45));
    snow(x);
  };
}});

/* =========================================================
   3. MOȘ CRĂCIUN – scoate cifrele din sac și face gesturi
   ========================================================= */
face({name:'Moș Crăciun',cat:'Crăciun',cls:'xsanta',sw:'#c8102e',smooth:true,init:function(root){
  var c=A.mkCanvas(root),x=c.ctx,W=c.w,H=c.h,d=c.dpr,R=rng(2512),port=H>W;
  var gy=H*(port?.93:.9),k=(port?Math.min(H*.36,W*.75):H*.58)/140;
  var sx=port?W*.32:W*.16,sackX=sx+58*k,sackY=gy;
  var ax0=port?W*.05:W*.34,ax1=port?W*.95:W*.97,fs=Math.min((ax1-ax0)/2.9,port?H*.22:H*.5),acy=port?H*.26:H*.45;
  var sw=fs*.64,cw=fs*.34,tot=sw*4+cw,x0=(ax0+ax1)/2-tot/2,slotX=[x0+sw*.5,x0+sw*1.5,x0+sw*2.5+cw,x0+sw*3.5+cw],colonX=x0+sw*2+cw/2;
  var shown=['','','',''],queue=[],flying=[],falling=[];
  var bubble_d=2.6,drawLater=null;
  var st='idle',st0=0,gest=null,g0=0,nextG=performance.now()/1000+1.5,bubble=null,bub0=0;
  var snow=Snow(W,H,70,Math.max(.7,k*1.2)),first=true;
  /* fundal static */
  var bg=off(W,H,d),b=bg.x,g=b.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a1430');g.addColorStop(1,'#2a4675');b.fillStyle=g;b.fillRect(0,0,W,H);
  for(var i=0;i<110;i++){b.fillStyle='rgba(255,255,255,'+(R()*.6+.2).toFixed(2)+')';b.fillRect(R()*W,R()*gy*.75,1.5,1.5)}
  b.fillStyle='rgba(255,250,225,.9)';b.beginPath();b.arc(port?W*.85:W*.93,H*.1,Math.min(W,H)*.045,0,TAU);b.fill();
  b.fillStyle='#eef4ff';b.beginPath();b.moveTo(0,gy-6*k);b.quadraticCurveTo(W*.4,gy-14*k,W,gy-4*k);b.lineTo(W,H);b.lineTo(0,H);b.fill();
  b.fillStyle='rgba(150,175,215,.35)';b.beginPath();b.ellipse(sx+20*k,gy+2*k,70*k,7*k,0,0,TAU);b.fill();
  function ang(dx,dy){return Math.atan2(-dx,dy)}
  var SH={l:[-24,-78],r:[24,-78]},AL=34;
  function local(px,py,bounce){return [(px-sx)/k,(py-(sy()+bounce))/k]}
  function sy(){return gy}
  function arm(sh,a,col){x.save();x.translate(sh[0],sh[1]);x.rotate(a);x.strokeStyle=col||'#c8102e';x.lineWidth=11;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.lineTo(0,AL-6);x.stroke();
    x.fillStyle='#fff';x.fillRect(-6.5,AL-9,13,6);x.fillStyle='#1d1d1d';x.beginPath();x.arc(0,AL,6.5,0,TAU);x.fill();x.restore()}
  function handPos(sh,a){return [sh[0]-Math.sin(a)*AL,sh[1]+Math.cos(a)*AL]}
  function santa(t,aL,aR,bounce,sway,blink,mouth){
    x.save();x.translate(sx,gy+bounce*k);x.rotate(sway);x.scale(k,k);
    /* cizme și picioare */
    x.fillStyle='#1c1c1c';rr(x,-20,-12,17,12,4);x.fill();rr(x,3,-12,17,12,4);x.fill();
    x.fillStyle='#a90e27';x.fillRect(-16,-32,13,22);x.fillRect(3,-32,13,22);
    arm(SH.l,aL,'#b30d25');
    /* haina */
    x.fillStyle='#c8102e';x.beginPath();x.ellipse(0,-56,31,32,0,0,TAU);x.fill();
    x.fillStyle='#fff';x.beginPath();x.ellipse(0,-27,30,6,0,0,TAU);x.fill();x.fillRect(-3.5,-86,7,58);
    x.fillStyle='#1c1c1c';x.fillRect(-31,-53,62,9);x.fillStyle='#f2c230';x.fillRect(-7,-55,14,13);x.fillStyle='#1c1c1c';x.fillRect(-3.5,-51.5,7,6);
    /* cap */
    x.fillStyle='#f5c9a8';x.beginPath();x.arc(0,-101,15,0,TAU);x.fill();
    x.fillStyle='#fff';[[-12,-92,9],[12,-92,9],[0,-84,13],[-7,-79,9],[7,-79,9],[-15,-99,5],[15,-99,5]].forEach(function(q){x.beginPath();x.arc(q[0],q[1],q[2],0,TAU);x.fill()});
    if(mouth){x.fillStyle='#7a1d1d';x.beginPath();x.ellipse(0,-90,4,3+mouth*2,0,0,TAU);x.fill()}
    x.fillStyle='#fff';x.beginPath();x.ellipse(-6,-95,7,3.6,-.25,0,TAU);x.ellipse(6,-95,7,3.6,.25,0,TAU);x.fill();
    x.fillStyle='#e8857a';x.beginPath();x.arc(0,-98.5,3.6,0,TAU);x.fill();
    x.fillStyle='#ffb3a8';x.beginPath();x.arc(-10,-99,3,0,TAU);x.arc(10,-99,3,0,TAU);x.fill();
    x.fillStyle='#2a1a10';if(blink){x.fillRect(-8,-104,5,1.4);x.fillRect(3,-104,5,1.4)}else{x.beginPath();x.arc(-5.5,-104,1.9,0,TAU);x.arc(5.5,-104,1.9,0,TAU);x.fill()}
    x.fillStyle='#fff';x.fillRect(-9,-109.5,6,1.6);x.fillRect(3,-109.5,6,1.6);
    /* căciula */
    var tip=Math.sin(t*2.5)*3;x.fillStyle='#c8102e';x.beginPath();x.moveTo(-15,-111);x.quadraticCurveTo(-4,-146,20+tip,-134);x.lineTo(15,-111);x.closePath();x.fill();
    x.fillStyle='#fff';rr(x,-18,-116,36,9,4.5);x.fill();x.beginPath();x.arc(21+tip,-133,6,0,TAU);x.fill();
    arm(SH.r,aR);
    x.restore();
  }
  function sack(t){x.save();x.translate(sackX,sackY);x.scale(k,k);
    x.fillStyle='#8a5a2b';x.beginPath();x.moveTo(-10,-44);x.bezierCurveTo(-40,-38,-34,0,-22,0);x.lineTo(22,0);x.bezierCurveTo(34,0,40,-38,10,-44);x.closePath();x.fill();
    x.fillStyle='rgba(0,0,0,.15)';x.beginPath();x.ellipse(8,-18,10,16,.3,0,TAU);x.fill();
    x.fillStyle='#6b4420';x.beginPath();x.ellipse(0,-45,13,4.5,0,0,TAU);x.fill();x.fillStyle='#2b1a0c';x.beginPath();x.ellipse(0,-45,9,2.8,0,0,TAU);x.fill();
    x.strokeStyle='#d9b26a';x.lineWidth=2.4;x.beginPath();x.moveTo(-11,-40);x.quadraticCurveTo(0,-36,11,-40);x.stroke();
    x.restore()}
  function digitFont(sz){return '700 '+sz+'px Fredoka,Inter,sans-serif'}
  function drawDigit(ch,px,py,sc,rot,alpha){if(!ch)return;x.save();x.globalAlpha=alpha==null?1:alpha;x.translate(px,py);x.rotate(rot||0);x.scale(sc,sc);
    x.font=digitFont(fs);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=fs*.07;x.strokeStyle='#9e0f26';x.strokeText(ch,0,0);
    var gg=x.createLinearGradient(0,-fs*.4,0,fs*.4);gg.addColorStop(0,'#fffaf0');gg.addColorStop(1,'#ffd98a');x.fillStyle=gg;x.fillText(ch,0,0);x.restore()}
  function say(txt,dur){bubble=txt;bub0=performance.now()/1000;bubble_d=dur||2.6}
  say('Salut! 👋',3);gest='wave';g0=performance.now()/1000;
  return function(dd,p,sc){
    var t=performance.now()/1000;
    var s=(S.h24||p.h>=10?pad(p.h):' '+p.h)+pad(p.m);
    if(first){for(var i=0;i<4;i++)shown[i]=s[i].trim();first=false}
    if(sc){for(var j=0;j<4;j++){var want=s[j].trim(),pend=queue.concat(flying).filter(function(q){return q.slot===j}).pop(),have=pend?pend.ch:shown[j];if(want!==have)queue.push({slot:j,ch:want})}}
    /* mașina de stări a Moșului */
    var aL=.28,aR=-.28,bounce=0,sway=0,mouth=0,hand=null;
    if(st==='idle'&&queue.length&&!(gest&&t-g0<1)){st='pull';st0=t;gest=null}
    if(st==='pull'){var e=t-st0,q=queue[0],mouthL=local(sackX,sackY-46*k,0),reach=ang(mouthL[0]-SH.r[0],mouthL[1]-SH.r[1]),up=ang(.8,-1);
      if(e<.55){aR=-.28+(reach+.28)*(e/.55);sway=.06*(e/.55)}
      else if(e<1.1){var f=(e-.55)/.55;aR=reach+(up-reach)*f;sway=.06*(1-f);hand=handPos(SH.r,aR)}
      else{var tgt=slotX[q.slot],old=shown[q.slot],hp=handPos(SH.r,up);
        if(old)falling.push({ch:old,x:tgt,y:acy,vy:0,r:0,vr:(R()-.5)*3,a:1});shown[q.slot]='';
        flying.push({slot:q.slot,ch:q.ch,t0:t,fx:sx+hp[0]*k,fy:gy+hp[1]*k});queue.shift();st='after';st0=t;aR=up}
      if(hand&&q&&q.ch){drawLater=[q.ch,sx+hand[0]*k,gy+hand[1]*k]}}
    else if(st==='after'){var e2=t-st0;aR=ang(.8,-1)+(-.28-ang(.8,-1))*Math.min(1,e2/.5);if(e2>.5){st='idle';nextG=Math.max(nextG,t+2)}}
    if(st==='idle'){
      if(!gest&&t>nextG){gest=['wave','hoho','point','dance','wave','hoho'][Math.floor(R()*6)];g0=t;
        if(gest==='wave')say(['Salut! 👋','Bună ziua!','Hai, spor la treabă!'][Math.floor(R()*3)]);
        if(gest==='hoho')say('Ho ho ho! 🎅');
        if(gest==='point')say('E ora '+timeStr(p)+'!');
        if(gest==='dance')say(['♪ Jingle! ♪','🎶 La-la-la','Crăciun fericit! 🎄'][Math.floor(R()*3)])}
      if(gest){var ge=t-g0;
        if(gest==='wave'){aL=ang(-.7,-1)+Math.sin(ge*10)*.4}
        else if(gest==='hoho'){bounce=-Math.abs(Math.sin(ge*9))*4;mouth=Math.abs(Math.sin(ge*9));aL=.5;aR=-.5}
        else if(gest==='point'){var cl=local(colonX,acy,0);aR=ang(cl[0]-SH.r[0],cl[1]-SH.r[1])}
        else if(gest==='dance'){sway=Math.sin(ge*5)*.08;bounce=-Math.abs(Math.sin(ge*5))*3;aL=ang(-.6,-1)+Math.sin(ge*5)*.3;aR=ang(.6,-1)-Math.sin(ge*5)*.3}
        if(ge>2.8){gest=null;nextG=t+5+R()*6}}}
    /* desen */
    x.setTransform(1,0,0,1,0,0);x.drawImage(bg.c,0,0);x.setTransform(d,0,0,d,0,0);
    for(var i2=0;i2<4;i2++)drawDigit(shown[i2],slotX[i2],acy,1,0,1);
    x.globalAlpha=p.s%2?.35:1;drawDigit(':',colonX,acy-fs*.05,.8,0,1);x.globalAlpha=1;
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(235,242,255,.85)';x.font='500 '+Math.max(12,fs*.13)+'px Inter,sans-serif';
    x.fillText((S.date?A.ZILE[dd.getDay()]+', '+dd.getDate()+' '+A.LUNI[dd.getMonth()]:'')+(S.sec?(S.date?'  ·  ':'')+pad(p.s):'')+(S.h24?'':'  '+p.ap),(ax0+ax1)/2,acy+fs*.62);
    falling=falling.filter(function(f){f.vy+=.5;f.y+=f.vy;f.r+=f.vr*.02;f.a-=.025;drawDigit(f.ch,f.x,f.y,1,f.r,Math.max(0,f.a));return f.a>0&&f.y<H+fs});
    sack(t);
    var blink=(t%4.3)<.13;santa(t,aL,aR,bounce,sway,blink,mouth);
    if(drawLater){drawDigit(drawLater[0],drawLater[1],drawLater[2]-6*k,.32,0,1);drawLater=null}
    flying=flying.filter(function(f){var u=Math.min(1,(t-f.t0)/.9),e3=1-Math.pow(1-u,3),tx=slotX[f.slot],ty=acy;
      var mx=(f.fx+tx)/2,my=Math.min(f.fy,ty)-fs*.9,px=(1-e3)*(1-e3)*f.fx+2*(1-e3)*e3*mx+e3*e3*tx,py=(1-e3)*(1-e3)*f.fy+2*(1-e3)*e3*my+e3*e3*ty;
      drawDigit(f.ch,px,py,.32+.68*e3,(1-e3)*TAU,1);if(u>=1){shown[f.slot]=f.ch;return false}return true});
    /* balonul cu vorbe */
    if(bubble){var be=t-bub0;if(be>bubble_d)bubble=null;else{var bx=sx+(port?30:26)*k,byy=gy-150*k,fsz=Math.max(13,10*k);x.font='600 '+fsz+'px Inter,sans-serif';
      var bw=x.measureText(bubble).width+fsz*1.2,bh=fsz*2;if(bx+bw>W-6)bx=W-6-bw;x.globalAlpha=Math.min(1,be*4,(bubble_d-be)*4);
      x.fillStyle='#fff';rr(x,bx,byy-bh,bw,bh,bh/2);x.fill();x.beginPath();x.moveTo(bx+bh*.5,byy-2);x.lineTo(sx+6*k,gy-118*k);x.lineTo(bx+bh*1.1,byy-2);x.fill();
      x.fillStyle='#9e0f26';x.textAlign='left';x.fillText(bubble,bx+fsz*.6,byy-bh/2);x.globalAlpha=1}}
    snow(x);
  };
}});
})();
