/* =========================================================
   GestureController – recunoaște gesturile mâinii cu camera frontală
   (MediaPipe Hand Landmarker, rulează local în browser).
   Nu știe nimic despre ceas: doar emite evenimente simple:
     swipeLeft, swipeRight, pinch, pinchDrag(pași), openPalmHold, fistHold, fingers(n)
   plus pentru interfață: status(text), hand(bool), progress({pose,p}), frame({lm,video,info}).
   Imaginile nu se salvează și nu se trimit nicăieri.
   ========================================================= */
(function(){
'use strict';

/* ---------- toate pragurile într-un singur loc ---------- */
var CFG={
  FPS:15,                 // cadre analizate pe secundă (destul pentru gesturi, nu încinge telefonul)
  W:640,H:480,            // rezoluția camerei
  MIRROR:true,            // previzualizarea e afișată ca o oglindă; stânga/dreapta sunt din perspectiva ta
  PINCH_ON:0.42,          // ciupit DA sub acest raport (distanța vârfurilor / mărimea palmei)
  PINCH_OFF:0.60,         // ciupit NU peste acest raport (histerezis)
  PINCH_RELEASE_FRAMES:3, // eliberarea se acceptă după atâtea cadre la rând
  PINCH_REACH:1.05,       // la ciupit arătătorul rămâne în față (vârf/încheietură > 1,05 palme); la pumn e strâns → nu e ciupit
  TAP_MS:900,             // un ciupit mai scurt de atât, fără mișcare, e „click”
  DRAG_START:0.6,         // ciupit + mișcare: pornește reglajul după 0,6 palme pe verticală
  DRAG_STEP:0.5,          // un pas de reglaj = 0,5 palme
  SMOOTH:0.6,             // netezirea pozițiilor (lerp pe cadru)
  COOLDOWN:700,           // pauză după orice comandă (ms)
  HOLD_MS:1000,           // cât ții palma / pumnul / degetele
  HOLD_GRACE:3,           // cadre ratate tolerate în timpul ținerii
  HOLD_MOVE:1.2,          // dacă mâna se mută mai mult de atâtea palme, ținerea o ia de la capăt
  SWIPE_MS:550,           // swipe = mișcare orizontală făcută în cel mult atât timp
  SWIPE_MIN:0.08,         // … de cel puțin 8% din lățimea imaginii
  SWIPE_PALMS:2.5,        // … și de cel puțin 2,5 lungimi de palmă (merge și la 0,5 m, și la 2 m)
  SWIPE_RATIO:0.6,        // … cu mișcarea verticală sub 60% din cea orizontală
  FINGER_EXT:1.15,        // deget întins: vârful e cu 15% mai departe de încheietură decât articulația
  MIN_FRAMES:3,           // mâna trebuie văzută atâtea cadre înainte de orice gest
  MP:'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',
  MODEL:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
};

var HOLDABLE={palm:'openPalmHold',fist:'fistHold',f1:1,f2:2,f3:3,f4:4};

function GestureController(){
  this.cfg=CFG;this.h={};this.lm=null;this.running=false;this.stream=null;this.delegate='';
  this.video=document.createElement('video');this.video.muted=true;this.video.playsInline=true;this.video.setAttribute('playsinline','');
  this._reset();
}
var P=GestureController.prototype;
P.on=function(ev,fn){(this.h[ev]=this.h[ev]||[]).push(fn);return this};
P._emit=function(ev,a){(this.h[ev]||[]).forEach(function(f){try{f(a)}catch(e){console.error(e)}})};
// comenzile trec prin pauza de după comandă; evenimentele de interfață nu
P._cmd=function(ev,a,now){if(now-this.lastCmd<CFG.COOLDOWN)return false;this.lastCmd=now;this._emit(ev,a);return true};
P._reset=function(){
  this.seen=0;this.sx=null;this.sy=null;this.hist=[];
  this.pinching=false;this.offN=0;this.pin=null;
  this.hold={pose:'',t0:0,miss:0,fired:false,x0:0,y0:0};
  this.lastCmd=this.lastCmd||0;
};

/* ---------- pornire / oprire ---------- */
function err(code,e){var x=new Error(code);x.code=code;x.cause=e;return x}
P.start=function(){
  var self=this;if(this.running)return Promise.resolve();
  if(!window.isSecureContext||!/^https?:$/.test(location.protocol))return Promise.reject(err('insecure'));
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return Promise.reject(err('nocam'));
  this._emit('status','Pornesc camera…');
  return navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:CFG.W},height:{ideal:CFG.H},frameRate:{ideal:CFG.FPS,max:30}}})
    .catch(function(e){var n=e&&e.name;throw err(n==='NotAllowedError'||n==='SecurityError'?'denied':n==='NotReadableError'||n==='AbortError'?'busy':'nocam',e)})
    .then(function(st){
      self.stream=st;self.video.srcObject=st;
      return self.video.play().catch(function(){}).then(function(){return self._load()})
        .catch(function(e){self._stopCam();throw e.code?e:err('model',e)});
    })
    .then(function(){self.running=true;self._reset();self.lastVT=-1;self.lastRun=0;self._emit('status','Activ');self._loop()});
};
P.stop=function(){this.running=false;cancelAnimationFrame(this.raf);clearTimeout(this.to);this._stopCam();this._reset();this._emit('hand',false);this._emit('progress',null)};
P._stopCam=function(){if(this.stream){this.stream.getTracks().forEach(function(t){t.stop()});this.stream=null}this.video.srcObject=null};

P._load=function(){
  var self=this;if(this.lm)return Promise.resolve();
  this._emit('status','Încarc modelul mâinii (prima dată ~10 MB)…');
  return import(CFG.MP+'/vision_bundle.mjs').then(function(mod){
    self.mod=mod;return mod.FilesetResolver.forVisionTasks(CFG.MP+'/wasm');
  }).then(function(fs){self.fs=fs;return self._create('GPU').catch(function(){return self._create('CPU')})});
};
P._create=function(dlg){
  var self=this;
  return this.mod.HandLandmarker.createFromOptions(this.fs,{baseOptions:{modelAssetPath:CFG.MODEL,delegate:dlg},runningMode:'VIDEO',numHands:1,
    minHandDetectionConfidence:0.6,minHandPresenceConfidence:0.6,minTrackingConfidence:0.5}).then(function(lm){
      if(self.lm)try{self.lm.close()}catch(e){}self.lm=lm;self.delegate=dlg});
};

/* ---------- bucla: ~15 cadre pe secundă ---------- */
P._loop=function(){
  var self=this;if(!this.running)return;
  var now=performance.now(),v=this.video;
  if(v.readyState>=2&&v.currentTime!==this.lastVT&&now-this.lastRun>=1000/CFG.FPS-4){
    this.lastVT=v.currentTime;this.lastRun=now;var res=null,t0=performance.now();
    try{res=this.lm.detectForVideo(v,now)}catch(e){
      // unele plăci video vechi pornesc pe GPU dar cad la prima detecție → trec pe procesor
      if(this.delegate==='GPU'){this.running=false;this._create('CPU').then(function(){self.running=true;self._loop()}).catch(function(){self._emit('status','Eroare la recunoaștere')});return}
    }
    this.ms=performance.now()-t0;
    this._frame(res,now);
  }
  this.raf=requestAnimationFrame(function(){self._loop()});
};

/* ---------- geometrie ---------- */
function d3(a,b){var x=a.x-b.x,y=a.y-b.y,z=(a.z||0)-(b.z||0);return Math.sqrt(x*x+y*y+z*z)}
function d2(a,b){var x=a.x-b.x,y=a.y-b.y;return Math.sqrt(x*x+y*y)}
var FING=[[8,6],[12,10],[16,14],[20,18]];

P._frame=function(res,now){
  var lm=res&&res.landmarks&&res.landmarks[0];
  if(!lm){
    if(this.seen)this._emit('hand',false);
    this.seen=0;this.hist=[];this.sx=null;this.pinching=false;this.pin=null;this.hold.pose='';this._emit('progress',null);
    this._emit('frame',{lm:null,video:this.video,info:null});return;
  }
  // coordonate în metri (worldLandmarks) dacă există; altfel cele din imagine, corectate cu proporția
  var w=res.worldLandmarks&&res.worldLandmarks[0];
  if(!w||w.length<21){var ar=(this.video.videoWidth||4)/(this.video.videoHeight||3);w=lm.map(function(p){return {x:p.x*ar,y:p.y,z:p.z*ar}})}
  if(!this.seen)this._emit('hand',true);this.seen++;

  var palm=d3(w[0],w[9])||1e-6;
  // ciupit raportat la palmă, în 3D; minimul dintre 4–8 și 4–7×1,1 pentru robustețe
  var ratio=Math.min(d3(w[4],w[8]),d3(w[4],w[7])*1.1)/palm;
  // degete întinse (fără degetul mare)
  var n=0;for(var i=0;i<4;i++)if(d3(w[0],w[FING[i][0]])>d3(w[0],w[FING[i][1]])*CFG.FINGER_EXT)n++;
  var thumb=d3(w[4],w[5])/palm>0.55&&d3(w[4],w[17])>d3(w[2],w[17]);

  // poziția palmei în imagine (din perspectiva ta), netezită
  var cx=(lm[0].x+lm[5].x+lm[9].x+lm[13].x+lm[17].x)/5,cy=(lm[0].y+lm[5].y+lm[9].y+lm[13].y+lm[17].y)/5;
  if(CFG.MIRROR)cx=1-cx;
  if(this.sx===null){this.sx=cx;this.sy=cy}else{this.sx+=(cx-this.sx)*CFG.SMOOTH;this.sy+=(cy-this.sy)*CFG.SMOOTH}
  var palmImg=Math.max(0.01,d2(lm[0],lm[9])),x=this.sx,y=this.sy;

  // histerezis pentru ciupit
  var reach=d3(w[0],w[8])/palm;
  if(!this.pinching){if(ratio<CFG.PINCH_ON&&reach>CFG.PINCH_REACH){this.pinching=true;this.offN=0;this.pin={t:now,y:y,ref:y,drag:false}}}
  else if(ratio>CFG.PINCH_OFF){if(++this.offN>=CFG.PINCH_RELEASE_FRAMES)this._release(now)}else this.offN=0;

  var pose=this.pinching?'pinch':n===4&&thumb?'palm':n===0?'fist':'f'+n;
  var info={reach:reach,ratio:ratio,fingers:n,thumb:thumb,pose:pose,palm:palmImg,ms:this.ms,delegate:this.delegate};
  this._emit('frame',{lm:lm,video:this.video,info:info});
  if(this.seen<CFG.MIN_FRAMES)return;

  // ciupit + mișcare sus/jos = reglaj în pași
  if(this.pinching&&this.pin){
    var p=this.pin,up=(p.y-y)/palmImg;
    if(!p.drag&&Math.abs(up)>CFG.DRAG_START){p.drag=true;p.ref=y}
    if(p.drag){var st=(p.ref-y)/(CFG.DRAG_STEP*palmImg),k=st>0?Math.floor(st):Math.ceil(st);
      if(k){p.ref-=k*CFG.DRAG_STEP*palmImg;this._emit('pinchDrag',k)}}
    this.hist=[];this._holdReset();return;
  }

  // swipe: mișcare orizontală rapidă
  this.hist.push({t:now,x:x,y:y});while(this.hist.length&&now-this.hist[0].t>CFG.SWIPE_MS)this.hist.shift();
  var o=this.hist[0],dx=x-o.x,dy=y-o.y;
  if(Math.abs(dx)>=Math.max(CFG.SWIPE_MIN,CFG.SWIPE_PALMS*palmImg)&&Math.abs(dy)<Math.abs(dx)*CFG.SWIPE_RATIO){
    this.hist=[];this._holdReset();
    this._cmd(dx<0?'swipeLeft':'swipeRight',null,now);return;
  }

  // gesturi ținute: palmă, pumn, 1–4 degete
  var h=this.hold;
  if(pose===h.pose){h.miss=0;
    if(Math.hypot(x-h.x0,y-h.y0)>CFG.HOLD_MOVE*palmImg){h.t0=now;h.x0=x;h.y0=y}
  }else if(h.pose&&++h.miss<=CFG.HOLD_GRACE){/* tolerez câteva cadre greșite */}
  else{h.pose=pose;h.t0=now;h.miss=0;h.fired=false;h.x0=x;h.y0=y}
  if(HOLDABLE[h.pose]&&!h.fired){
    var pr=Math.min(1,(now-h.t0)/CFG.HOLD_MS);
    if(now-this.lastCmd<CFG.COOLDOWN){h.t0=now;pr=0}
    this._emit('progress',{pose:h.pose,p:pr});
    if(pr>=1){h.fired=true;this._emit('progress',null);var ev=HOLDABLE[h.pose];
      if(typeof ev==='number')this._cmd('fingers',ev,now);else this._cmd(ev,null,now)}
  }else this._emit('progress',null);
};
P._holdReset=function(){this.hold.pose='';this.hold.fired=false;this._emit('progress',null)};
P._release=function(now){
  var p=this.pin;this.pinching=false;this.offN=0;this.pin=null;
  if(!p)return;
  if(p.drag){this.lastCmd=now;this._emit('pinchEnd');return}
  if(now-p.t<=CFG.TAP_MS)this._cmd('pinch',null,now);
};

GestureController.CFG=CFG;
window.GestureController=GestureController;
})();
