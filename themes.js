/* 15 teme noi: Crăciun, Aloha (albastru & roz), Minimal mare */
(function(){
'use strict';
var A=window.APP;if(!A)return;
var S=A.S,pad=A.pad,F=A.F,TAU=Math.PI*2;
function face(o){F.push(o)}
function q(s,r){return r.querySelector(s)}

/* ---------- ceas digital mare, comun tuturor temelor ---------- */
function big(o){
  o=o||{};
  return function(root){
    root.innerHTML=(o.bg||'')+'<div class="xt">'+(o.pre?'<div class="pre">'+o.pre+'</div>':'')+
      '<div class="time"><span class="hh"></span><span class="cl">'+(o.colon||':')+'</span><span class="mm"></span><span class="sx"><span class="ap"></span><span class="ss"></span></span></div>'+
      '<div class="date"></div>'+(o.ex?'<div class="ex"></div>':'')+'</div>'+(o.after||'');
    var hh=q('.hh',root),mm=q('.mm',root),ss=q('.ss',root),ap=q('.ap',root),dt=q('.date',root),ex=q('.ex',root),cl=q('.cl',root);
    var fx=o.fx?o.fx(root):null;
    return function(d,p,sc){
      if(sc){
        hh.textContent=p.hs;mm.textContent=pad(p.m);
        ss.textContent=S.sec?pad(p.s):'';ap.textContent=S.h24?'':p.ap;
        dt.textContent=S.date?(o.date?o.date(d):A.dLong(d)):'';
        if(ex)ex.textContent=o.ex(d,p);
        if(o.blink)cl.style.opacity=p.s%2?.3:'';
      }
      if(fx)fx(d,p);
    };
  };
}

/* ---------- ninsoare pe canvas ---------- */
function snow(n,col){
  return function(root){
    var c=A.mkCanvas(root),x=c.ctx,fl=[],last=0,i;c.cv.style.zIndex=1;
    var k=Math.max(.6,Math.min(c.w,c.h)/400);
    for(i=0;i<n;i++)fl.push({x:Math.random()*c.w,y:Math.random()*c.h,r:(Math.random()*2.2+.8)*k,v:(Math.random()*.5+.35)*k,ph:Math.random()*TAU});
    return function(){
      var now=performance.now(),dt=last?Math.min(80,now-last)/16:1;last=now;
      x.clearRect(0,0,c.w,c.h);x.fillStyle=col||'rgba(255,255,255,.85)';x.beginPath();
      fl.forEach(function(f){f.y+=f.v*dt;f.ph+=.02*dt;f.x+=Math.sin(f.ph)*.35*dt;
        if(f.y>c.h+5){f.y=-5;f.x=Math.random()*c.w}x.moveTo(f.x+f.r,f.y);x.arc(f.x,f.y,f.r,0,TAU)});
      x.fill();
    };
  };
}

/* ---------- Crăciun: câte zile mai sunt ---------- */
function xmas(d){
  var y=d.getFullYear(),m=d.getMonth(),z=d.getDate();
  if(m===11&&(z===25||z===26))return '🎄 Crăciun fericit!';
  if(m===11&&z===24)return '✨ Mâine e Crăciunul!';
  if(m===11&&z>26)y++;
  var t=new Date(y,11,25),t0=new Date(y,m,z);if(m===11&&z>26)t0=new Date(d.getFullYear(),m,z);
  var n=Math.round((t-t0)/864e5);
  return 'încă '+(window.RO&&RO.zile?RO.zile(n):n+' zile')+' până la Crăciun';
}

/* ---------- decoruri SVG / HTML ---------- */
function garland(n){
  var cols=['#ff3b3b','#ffd23f','#3bd16f','#3b9dff','#ff7ad9'],h='<div class="gar"><svg viewBox="0 0 1000 120" preserveAspectRatio="none"><path d="M0,20 Q125,110 250,30 T500,30 T750,30 T1000,20" /></svg>';
  for(var i=0;i<n;i++){var t=(i+.5)/n,xx=t*1000,yy=wire(xx);
    h+='<i style="left:'+(t*100)+'%;top:'+(yy/120*100)+'%;--c:'+cols[i%cols.length]+';animation-delay:'+(-(i*.37)%2).toFixed(2)+'s"></i>'}
  return h+'</div>';
  function wire(xx){var seg=Math.min(3,Math.floor(xx/250)),s=(xx-seg*250)/250;var y0=seg===0?20:30,y1=seg===3?20:30,cy=seg%2?-50:110;
    return (1-s)*(1-s)*y0+2*(1-s)*s*cy+s*s*y1}
}
function tree(){
  var lights='',cols=['#ffd23f','#ff4d4d','#7ad7ff','#fff'],i;
  var pts=[[100,62],[86,92],[114,96],[100,118],[76,128],[124,132],[92,150],[110,156],[66,166],[134,168],[84,184],[118,188],[100,176],[58,200],[142,202],[80,208],[122,212]];
  for(i=0;i<pts.length;i++)lights+='<circle cx="'+pts[i][0]+'" cy="'+pts[i][1]+'" r="4" fill="'+cols[i%4]+'" style="animation-delay:-'+(i*.43%2.4).toFixed(2)+'s"/>';
  return '<svg class="tree" viewBox="0 0 200 250"><path class="tz" d="M100,40 L60,100 L80,100 L45,150 L68,150 L30,215 L170,215 L132,150 L155,150 L120,100 L140,100 Z"/><rect x="90" y="215" width="20" height="22" rx="3" class="tk"/>'+
    '<path class="st" d="M100,14 l6,13 14,1 -11,9 4,14 -13,-8 -13,8 4,-14 -11,-9 14,-1z"/>'+lights+'</svg>';
}
function hills(){return '<svg class="hills" viewBox="0 0 1000 200" preserveAspectRatio="none"><path d="M0,120 Q160,60 330,110 T680,95 T1000,110 V200 H0Z" fill="#dfe9f7"/><path d="M0,160 Q220,110 470,150 T1000,140 V200 H0Z" fill="#fff"/></svg>'}
function bow(){return '<svg class="bow" viewBox="0 0 120 80"><path d="M60,40 C30,0 0,10 12,38 C20,58 45,50 60,40Z M60,40 C90,0 120,10 108,38 C100,58 75,50 60,40Z" fill="#ffd54a" stroke="#c99a12" stroke-width="3"/><path d="M60,40 L42,78 L52,76 L60,62 L68,76 L78,78Z" fill="#f2bd25"/><circle cx="60" cy="40" r="10" fill="#f2bd25" stroke="#c99a12" stroke-width="3"/></svg>'}
function palms(){
  var leaf='<path d="M0,0 C30,-40 90,-50 130,-20 C90,-30 40,-20 0,0Z"/>';
  function pal(x,flip,s){return '<g transform="translate('+x+',200) scale('+(flip?-s:s)+','+s+')"><path d="M0,0 C6,-60 2,-120 -14,-170" stroke="#1a0f2e" stroke-width="9" fill="none" stroke-linecap="round"/>'+
    '<g transform="translate(-14,-170)" fill="#1a0f2e">'+[0,50,110,170,230,300].map(function(r){return '<g transform="rotate('+r+')">'+leaf+'</g>'}).join('')+'</g></g>'}
  return '<svg class="palms" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">'+pal(70,false,1)+pal(160,true,.7)+pal(930,true,1)+pal(1000,false,.65)+'</svg>';
}
/* creaturică originală: un extraterestru rotund cu o antenă */
function critter(){
  return '<svg class="crit" viewBox="0 0 200 210"><g class="ant"><path d="M100,52 Q96,26 112,12" stroke="#2f5fd0" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="114" cy="11" r="9" fill="#ff7ab8"/></g>'+
    '<ellipse cx="70" cy="196" rx="20" ry="10" fill="#2f5fd0"/><ellipse cx="130" cy="196" rx="20" ry="10" fill="#2f5fd0"/>'+
    '<g class="arm"><ellipse cx="172" cy="128" rx="13" ry="24" fill="#4f8ff7"/></g><ellipse cx="28" cy="140" rx="12" ry="20" fill="#4f8ff7" transform="rotate(20 28 140)"/>'+
    '<ellipse cx="100" cy="122" rx="78" ry="72" fill="#4f8ff7"/><ellipse cx="100" cy="150" rx="46" ry="34" fill="#9cc4ff" opacity=".55"/>'+
    '<g class="eyes"><ellipse cx="72" cy="110" rx="15" ry="19" fill="#1b1f3b"/><ellipse cx="128" cy="110" rx="15" ry="19" fill="#1b1f3b"/><circle cx="77" cy="103" r="5" fill="#fff"/><circle cx="133" cy="103" r="5" fill="#fff"/></g>'+
    '<ellipse cx="48" cy="134" rx="10" ry="6" fill="#ff7ab8" opacity=".7"/><ellipse cx="152" cy="134" rx="10" ry="6" fill="#ff7ab8" opacity=".7"/>'+
    '<path d="M86,138 Q100,152 114,138" stroke="#1b1f3b" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
}
function stars(n){var h='<div class="stars">';for(var i=0;i<n;i++)h+='<i style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(Math.random()*100).toFixed(1)+'%;animation-delay:-'+(Math.random()*3).toFixed(2)+'s;transform:scale('+(Math.random()*.8+.5).toFixed(2)+')"></i>';return h+'</div>'}

/* =================== CRĂCIUN =================== */
face({name:'Noapte de iarnă',cat:'Crăciun',cls:'xwin',sw:'#1b2a4a',smooth:true,init:big({bg:hills(),fx:snow(90)})});
face({name:'Brad',cat:'Crăciun',cls:'xtree',sw:'#0f3d2a',init:big({bg:tree(),ex:xmas})});
face({name:'Ghirlandă',cat:'Crăciun',cls:'xgar',sw:'#7a1020',init:big({bg:garland(14)})});
face({name:'Până la Crăciun',cat:'Crăciun',cls:'xcnt',sw:'#14532d',smooth:true,init:big({ex:xmas,fx:snow(45)})});
face({name:'Cadou',cat:'Crăciun',cls:'xgift',sw:'#c8102e',init:big({bg:'<div class="rv"></div><div class="rh"></div>'+bow()})});
face({name:'Turtă dulce',cat:'Crăciun',cls:'xcookie',sw:'#9a5b2c',init:big({bg:'<div class="icing"></div><div class="dec"><span>❄</span><span>♥</span><span>★</span><span>❄</span></div>',pre:'✶ ✶ ✶'})});
face({name:'Glob',cat:'Crăciun',cls:'xball',sw:'#b3122e',smooth:true,init:function(root){
  var c=A.mkCanvas(root),x=c.ctx,sn=snow(50)(root),R=Math.min(c.w,c.h)*.36;
  var cx=c.w/2,cy=c.h/2+R*.12;
  var off=document.createElement('canvas');off.width=c.cv.width;off.height=c.cv.height;var o=off.getContext('2d');o.scale(c.dpr,c.dpr);
  /* sfoara și capacul */
  o.strokeStyle='rgba(230,200,120,.8)';o.lineWidth=2;o.beginPath();o.moveTo(cx,0);o.lineTo(cx,cy-R*1.12);o.stroke();
  var g=o.createLinearGradient(cx-R*.2,0,cx+R*.2,0);g.addColorStop(0,'#8a6a1e');g.addColorStop(.5,'#f5dc8a');g.addColorStop(1,'#8a6a1e');
  o.fillStyle=g;o.fillRect(cx-R*.18,cy-R*1.1,R*.36,R*.16);
  /* globul */
  g=o.createRadialGradient(cx-R*.35,cy-R*.4,R*.05,cx,cy,R);g.addColorStop(0,'#ff6b7f');g.addColorStop(.55,'#c8102e');g.addColorStop(1,'#5a0612');
  o.shadowColor='rgba(0,0,0,.5)';o.shadowBlur=R*.15;o.fillStyle=g;o.beginPath();o.arc(cx,cy,R,0,TAU);o.fill();o.shadowBlur=0;
  o.strokeStyle='rgba(245,220,138,.55)';o.lineWidth=R*.012;o.beginPath();o.ellipse(cx,cy,R,R*.22,0,0,TAU);o.stroke();
  for(var i=0;i<12;i++){var a=i/12*TAU;o.fillStyle=i%3?'rgba(255,240,200,.7)':'#f5dc8a';o.beginPath();o.arc(cx+Math.sin(a)*R*.8,cy-Math.cos(a)*R*.8,i%3?R*.018:R*.035,0,TAU);o.fill()}
  o.fillStyle='rgba(255,255,255,.25)';o.beginPath();o.ellipse(cx-R*.42,cy-R*.45,R*.18,R*.09,-.7,0,TAU);o.fill();
  return function(d,p){
    var sf=p.s+p.ms/1000,ah=((p.H%12)+p.m/60)/12*TAU,am=(p.m+sf/60)/60*TAU,as=sf/60*TAU;
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.cv.width,c.cv.height);x.drawImage(off,0,0);
    x.setTransform(c.dpr,0,0,c.dpr,c.dpr*cx,c.dpr*cy);x.lineCap='round';
    if(S.date){x.fillStyle='rgba(255,240,210,.85)';x.textAlign='center';x.textBaseline='middle';x.font='400 '+(R*.16)+"px 'Great Vibes',Georgia,serif";x.fillText(A.ZILE[d.getDay()]+' '+d.getDate(),0,R*.55)}
    x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=R*.03;
    [[ah,R*.45,R*.05,'#f5dc8a'],[am,R*.68,R*.032,'#fff2cc']].forEach(function(h){x.save();x.rotate(h[0]);x.strokeStyle=h[3];x.lineWidth=h[2];x.beginPath();x.moveTo(0,R*.06);x.lineTo(0,-h[1]);x.stroke();x.restore()});
    if(S.sec){x.save();x.rotate(as);x.strokeStyle='#fff';x.lineWidth=R*.012;x.beginPath();x.moveTo(0,R*.12);x.lineTo(0,-R*.72);x.stroke();x.restore()}
    x.shadowBlur=0;x.fillStyle='#f5dc8a';x.beginPath();x.arc(0,0,R*.045,0,TAU);x.fill();
    x.setTransform(1,0,0,1,0,0);
    sn();
  };
}});

/* =================== ALOHA (albastru & roz) =================== */
face({name:'Aloha',cat:'Aloha',cls:'xaloha',sw:'#ff8fb1',init:big({bg:'<div class="sun"></div>'+palms(),pre:'aloha',date:function(d){return A.dShort(d)}})});
face({name:'Albăstrel',cat:'Aloha',cls:'xcrit',sw:'#4f8ff7',init:big({bg:critter(),date:function(d){return A.dLong(d)}})});
face({name:'Planetă roz',cat:'Aloha',cls:'xplan',sw:'#2a1b5e',init:big({bg:stars(70)+'<div class="planet"><i></i></div>'})});

/* =================== MINIMAL MARE =================== */
face({name:'Uriaș',cat:'Minimal mare',cls:'xhuge',sw:'#000',init:big({date:function(d){return A.dShort(d)}})});
face({name:'Stivă',cat:'Minimal mare',cls:'xstack',sw:'#111',init:big({date:function(d){return A.dShort(d)}})});
face({name:'Contur',cat:'Minimal mare',cls:'xline',sw:'#0a0a0a',init:big()});
face({name:'Pastel',cat:'Minimal mare',cls:'xpast',sw:'#f7c6d9',init:big()});
face({name:'Hârtie',cat:'Minimal mare',cls:'xpaper',sw:'#f4f3ee',init:big({blink:true})});
})();
