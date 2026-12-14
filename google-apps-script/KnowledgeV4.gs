const ROOT = '1x_jRpyXGMChHUS95a2-_RTqhAV7U71ET';
function setup(){
 const p=PropertiesService.getScriptProperties();
 if(!p.getProperty('KNOWLEDGE_SECRET'))p.setProperty('KNOWLEDGE_SECRET',Utilities.getUuid()+Utilities.getUuid());
 console.log('KNOWLEDGE_SECRET: '+p.getProperty('KNOWLEDGE_SECRET'));
 console.log(DriveApp.getFolderById(ROOT).getName());
}
function out(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON)}
function doGet(){return out({version:'4.0',status:'online'})}
function listKB(){
 const files=DriveApp.getFolderById(ROOT).getFilesByType(MimeType.GOOGLE_DOCS), docs=[];
 while(files.hasNext()){
 const f=files.next(), name=f.getName();
 if(!/^KB\d+/i.test(name))continue;
 docs.push({id:f.getId(),name,text:DocumentApp.openById(f.getId()).getBody().getText()});
 }
 return docs.sort((a,b)=>a.name.localeCompare(b.name));
}
function doPost(e){
 try{
 const b=JSON.parse(e.postData.contents), secret=PropertiesService.getScriptProperties().getProperty('KNOWLEDGE_SECRET');
 if(!secret||b.secret!==secret)return out({ok:false,error:'Unauthorized'});
 if(b.action==='list')return out({ok:true,docs:listKB()});
 if(b.action==='save'){
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
 const name=String(b.name||'').trim(),text=String(b.text||'').trim();
 if(!/^KB\d+/i.test(name)||name.length>150||!text||text.length>30000)throw Error('Invalid document');
 const docs=listKB();let id=b.id;
 if(id){if(!docs.some(d=>d.id===id))throw Error('Document outside knowledge folder');}
 else{if(docs.some(d=>d.name===name))throw Error('Duplicate name');const d=DocumentApp.create(name);id=d.getId();DriveApp.getFileById(id).moveTo(DriveApp.getFolderById(ROOT));}
 const d=DocumentApp.openById(id);d.getBody().setText(text);d.saveAndClose();DriveApp.getFileById(id).setName(name);
 const saved=listKB().find(d=>d.id===id);if(!saved||saved.text!==text)throw Error('Verification failed');
 return out({ok:true,doc:saved});
 }finally{lock.releaseLock()}
 }
 const q=String(b.question||'').normalize('NFC').replace(/\s/g,'');
 const docs=listKB(),grams=[...new Set(Array.from({length:Math.max(0,q.length-2)},(_,i)=>q.slice(i,i+3)))];
 const matches=/กี่องค์|รายชื่อ.*เทพ|เทพ.*อะไรบ้าง/.test(q)?docs.filter(d=>/^KB02\b/.test(d.name)):docs.map(d=>({...d,score:grams.reduce((n,g)=>n+((d.name+d.text).replace(/\s/g,'').includes(g)?1:0),0)})).filter(d=>d.score>0).sort((a,b)=>b.score-a.score).slice(0,5);
 return out({ok:true,matches,documentChunks:docs.length});
 }catch(err){return out({ok:false,error:String(err.message||err)})}
}