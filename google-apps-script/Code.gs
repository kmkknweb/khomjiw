function doGet(){return out({system:"Khomjiw Knowledge API",version:"3.1",status:"online"});}
function readConverted(file){
 const mime=file.getMimeType();
 const spreadsheet=/spreadsheetml|ms-excel/.test(mime);
 const target=spreadsheet?"application/vnd.google-apps.spreadsheet":"application/vnd.google-apps.document";
 const converted=Drive.Files.create({name:"Khomjiw temporary extraction",mimeType:target},file.getBlob(),{fields:"id",ocrLanguage:"th"});
 try{
 if(spreadsheet)return SpreadsheetApp.openById(converted.id).getSheets().map(s=>s.getName()+"\n"+s.getRange(1,1,Math.min(s.getLastRow()||1,300),Math.min(s.getLastColumn()||1,30)).getDisplayValues().map(r=>r.join(" | ")).join("\n")).join("\n");
 return DocumentApp.openById(converted.id).getBody().getText();
 }finally{DriveApp.getFileById(converted.id).setTrashed(true);}
}
function rebuildKnowledge(){
 const folder=DriveApp.getFolderById(ROOT), seen=new Set(), docs=[], skipped=[];
 function visit(id,depth){
 if(depth>8||seen.has(id)||seen.size>=150)return;seen.add(id);
 const f=DriveApp.getFolderById(id), files=f.getFiles(), folders=f.getFolders();
 while(files.hasNext()&&seen.size<150){const x=files.next();try{
 const target=x.getTargetId();if(target&&x.getTargetMimeType()==="application/vnd.google-apps.folder"){visit(target,depth+1);continue;}
 const y=target?DriveApp.getFileById(target):x;if(seen.has(y.getId()))continue;seen.add(y.getId());
 const m=y.getMimeType();let t="";
 if(m==="application/vnd.google-apps.document")t=DocumentApp.openById(y.getId()).getBody().getText();
 else if(m==="application/vnd.google-apps.spreadsheet")t=SpreadsheetApp.openById(y.getId()).getSheets().map(s=>s.getName()+"\n"+s.getRange(1,1,Math.min(s.getLastRow()||1,300),Math.min(s.getLastColumn()||1,30)).getDisplayValues().map(r=>r.join(" | ")).join("\n")).join("\n");
 else if(m.startsWith("text/"))t=y.getBlob().getDataAsString("UTF-8");
 else if(/pdf|wordprocessingml|msword|spreadsheetml|ms-excel/.test(m))t=readConverted(y);
 if(!t.trim()){skipped.push(y.getName());continue;}
 for(let i=0;i<Math.min(t.length,60000);i+=1800)docs.push({name:y.getName(),text:t.slice(i,i+2000)});
 }catch(err){skipped.push(x.getName());console.log(x.getName()+": "+err.message);}}
 while(folders.hasNext()&&seen.size<150)visit(folders.next().getId(),depth+1);
 }
 visit(ROOT,0);
 if(!docs.length)throw Error("No readable documents; previous index retained");
 const props=PropertiesService.getScriptProperties(), old=props.getProperty("KNOWLEDGE_INDEX_ID");
 const data=JSON.stringify({docs,skipped,updated:new Date().toISOString()});
 const index=DriveApp.createFile("Khomjiw private knowledge index "+Date.now(),data,MimeType.PLAIN_TEXT);
 props.setProperty("KNOWLEDGE_INDEX_ID",index.getId());
 if(old&&old!==index.getId())try{DriveApp.getFileById(old).setTrashed(true)}catch(e){}
 console.log(JSON.stringify({chunks:docs.length,skipped}));
}
const ROOT = '1x_jRpyXGMChHUS95a2-_RTqhAV7U71ET';
function setup() {
  const p=PropertiesService.getScriptProperties();
  if(!p.getProperty('KNOWLEDGE_SECRET')) p.setProperty('KNOWLEDGE_SECRET',Utilities.getUuid()+Utilities.getUuid());
  console.log('Folder: '+DriveApp.getFolderById(ROOT).getName());
}
function doPost(e){
  try {
    const b=JSON.parse(e.postData.contents), secret=PropertiesService.getScriptProperties().getProperty('KNOWLEDGE_SECRET');
    if(!secret || b.secret!==secret) return out({ok:false,error:'Unauthorized'});
    const q=String(b.question||'').slice(0,500);
    const id=PropertiesService.getScriptProperties().getProperty("KNOWLEDGE_INDEX_ID");
    if(!id)return out({ok:false,error:"Index not built"});
    const {docs,skipped}=JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString("UTF-8"));
    const terms=Array.from(new Set(Array.from(q.toLowerCase()).flatMap((c,i,a)=>i+2<a.length?[a.slice(i,i+3).join('')]:[])));
    const score=d=>terms.reduce((n,k)=>n+((d.name+' '+d.text).toLowerCase().includes(k)?1:0),0);
    const matches=docs.map(d=>({...d,score:score(d)})).filter(d=>d.score>0).sort((a,b)=>b.score-a.score).slice(0,5);
    return out({ok:true,matches,skippedCount:skipped.length,documentChunks:docs.length});
  }catch(err){return out({ok:false,error:'Knowledge unavailable'});}
}
function out(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
