(()=>{"use strict";
const UI=window.KhomjiwUI,V=window.KhomjiwVoice;
if(!UI||!V)return;
const base="https://kmkknweb.github.io/khomjiw/images/";const img=document.getElementById("mascotImage");
const poses=["open-eye","close-eye","wai","wave","listen","think","talk","sleep","bye","bressing","care","celebrate","point","thumbs-up"];
poses.forEach(p=>{const i=new Image();i.src=base+"khomjiw-"+p+".png"});
let present=false,lastSeen=0,stream,lock,detector,busy=false,enabled=false,blocked=false,lastStart=0;
const video=document.createElement("video");video.muted=true;video.playsInline=true;
function pose(p){img.src=base+"khomjiw-"+p+".png"}
function say(t){UI.setAssistant(t);if("speechSynthesis"in window){const u=new SpeechSynthesisUtterance(t);u.lang="th-TH";speechSynthesis.speak(u)}}
async function wake(){try{if(navigator.wakeLock&&!document.hidden)lock=await navigator.wakeLock.request("screen")}catch{}}
async function arrive(){if(present||blocked)return;present=true;pose("wai");say("สวัสดีครับ โคมจิ๋วยินดีต้อนรับครับ");await new Promise(r=>setTimeout(r,2200));if(present&&!blocked){lastStart=Date.now();V.start()}}
function leave(){if(!present)return;present=false;V.stop();V.clearHistory();pose("bye");say("ขอบคุณครับ ขอให้มีความสุขนะครับ");setTimeout(()=>{if(!present)pose("sleep")},3000)}
document.addEventListener("khomjiw:state",e=>{const p={connecting:"think",listening:"listen",thinking:"think",speaking:"talk",idle:present?"open-eye":"sleep"};pose(p[e.detail.state]||"open-eye")});
document.addEventListener("khomjiw:user-transcript",e=>{if(/ขอพร|อวยพร/.test(e.detail.text))pose("bressing");if(/เซียมซี/.test(e.detail.text)&&/อยาก|ขอ|เล่น|เสี่ยง|เขย่า/.test(e.detail.text)){UI.openFortune()}});
document.addEventListener("khomjiw:conversation-stop",()=>{lastStart=Date.now()});
async function scan(){if(!enabled||busy||document.hidden||!detector||video.readyState<2)return;busy=true;try{const faces=await detector.detect(video);if(faces.length){lastSeen=Date.now();if(!present)arrive()}else if(present&&Date.now()-lastSeen>12000)leave()}catch{}finally{busy=false}}
async function setup(){if(enabled)return;enabled=true;wake();try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:320,height:240},audio:false});video.srcObject=stream;await video.play();if("FaceDetector"in window){detector=new FaceDetector({fastMode:true,maxDetectedFaces:3});setInterval(scan,700)}else{UI.setAssistant("แตะโคมจิ๋วเพื่อเริ่มสนทนาได้เลยครับ")}}catch{UI.setAssistant("แตะโคมจิ๋วเพื่อเริ่มสนทนาได้เลยครับ")}}
document.addEventListener("pointerdown",e=>{if(e.target.closest("form,button,input"))return;if(!enabled)setup();if(!present){lastSeen=Date.now();arrive()}else if(!V.isActive()&&!V.isConnecting()&&!blocked){lastStart=Date.now();V.start()}});
window.addEventListener("khomjiw:login",()=>{blocked=false;if(present)V.start()});
document.addEventListener("visibilitychange",()=>{if(document.hidden){leave();stream?.getTracks().forEach(t=>t.stop());enabled=false;detector=null}else wake()});
window.addEventListener("pagehide",()=>stream?.getTracks().forEach(t=>t.stop()));
setInterval(()=>{if(document.getElementById("loginOverlay")?.hidden===false)blocked=true;if(!present&&img.src.endsWith("sleep.png"))return;if(UI.state==="idle"&&present){pose("close-eye");setTimeout(()=>{if(UI.state==="idle"&&present)pose("open-eye")},180)}},5500);
pose("sleep");setup();
})();