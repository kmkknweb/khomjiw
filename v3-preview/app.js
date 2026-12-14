'use strict';
const poses={idle:['open-eye','ลืมตาปกติ'],blink:['close-eye','กะพริบตา'],care:['care','ให้กำลังใจ'],celebrate:['celebrate','ดีใจ'],blessing:['bressing','ให้พร'],wave:['wave','โบกมือ'],goodbye:['bye','กล่าวลา'],sleep:['sleep','พักผ่อน'],listen:['listen','ตั้งใจฟัง'],talk:['talk','กำลังพูด'],wai:['wai','ไหว้'],think:['think','กำลังคิด'],point:['point','ชี้แนะนำ'],thumbs:['thumbs-up','ยกนิ้วโป้ง']};
const el=id=>document.getElementById(id),path=k=>'../images/khomjiw-'+poses[k][0]+'.png';
let current='idle',rev=0,timer,lock,last=Date.now(),speaking=false;
const cache={};for(const k of Object.keys(poses)){const img=new Image();img.src=path(k);cache[k]=img;el('poses').add(new Option(poses[k][1],k))}
function show(k){if(!poses[k])return;clearTimeout(timer);rev++;current=k;el('mascot').src=path(k);el('mascot').alt='โคมจิ๋ว '+poses[k][1];el('state').textContent=poses[k][1];el('poses').value=k}
el('mascot').onerror=()=>{el('status').textContent='โหลดภาพไม่สำเร็จ: '+poses[current][0];if(current!=='idle')show('idle')};
function stop(){rev++;speaking=false;if('speechSynthesis'in window)speechSynthesis.cancel()}
function speak(k,msg){stop();last=Date.now();show(k);el('message').textContent=msg;const r=rev;const finish=()=>{if(r!==rev)return;speaking=false;show('idle')};if(!('speechSynthesis'in window)){timer=setTimeout(finish,3500);return}const u=new SpeechSynthesisUtterance(msg);u.lang='th-TH';speaking=true;u.onend=finish;u.onerror=()=>{el('status').textContent='เสียงขึ้นอยู่กับการรองรับภาษาไทยของอุปกรณ์';finish()};speechSynthesis.speak(u);timer=setTimeout(()=>{if(r===rev){stop();show('idle')}},15000)}
el('hello').onclick=()=>speak('wave','สวัสดีครับ โคมจิ๋วยินดีต้อนรับ');
el('bless').onclick=()=>speak('blessing','ขอให้ทุกท่านมีความสุข สุขภาพแข็งแรงครับ');
el('sleep').onclick=()=>{stop();last=Date.now();show(current==='sleep'?'idle':'sleep')};
el('poses').onchange=e=>{stop();last=Date.now();show(e.target.value)};
el('wake').onclick=async()=>{try{if(lock){await lock.release();return}if(!navigator.wakeLock)throw Error();lock=await navigator.wakeLock.request('screen');el('wake').textContent='ปิดโหมดหน้าจอ';lock.addEventListener('release',()=>{lock=null;el('wake').textContent='เปิดโหมดหน้าจอ'})}catch{el('status').textContent='อุปกรณ์ไม่รองรับ Wake Lock หรือไม่ได้รับอนุญาต'}};
setInterval(()=>{if(current==='idle'&&!speaking){if(Date.now()-last>60000){show('sleep');return}show('blink');timer=setTimeout(()=>show('idle'),180)}},4500);
document.addEventListener('pointerdown',()=>{last=Date.now()});el('mascot').onclick=()=>{if(current==='sleep'){last=Date.now();show('idle')}};