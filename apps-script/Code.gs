// GymTrack Pro Google Sheets backend. Deploy as USER_ACCESSING.
const GT_HEADERS = ["Date","Category","Session type","Exercise / name","Minutes","RPE","Weight kg","Body fat %","Sets JSON","Stations JSON"];
function gtMembers_(){
  const p=PropertiesService.getScriptProperties();
  const a=[{email:p.getProperty("ATHLETE_1_EMAIL"),name:p.getProperty("ATHLETE_1_NAME")||"Pete W",tab:"Athlete 1"},{email:p.getProperty("ATHLETE_2_EMAIL"),name:p.getProperty("ATHLETE_2_NAME")||"Pete S",tab:"Athlete 2"}];
  if(a.some(x=>!x.email)||a[0].email.toLowerCase()===a[1].email.toLowerCase()) throw new Error("Configure two distinct Google accounts in Script properties.");
  return a.map(x=>({...x,email:x.email.trim().toLowerCase()}));
}
function gtIdentity_(){
  const email=String(Session.getActiveUser().getEmail()||"").trim().toLowerCase();
  const member=gtMembers_().find(x=>x.email===email);
  if(!email||!member)throw new Error("Access denied. Open GymTrack using an approved Google account.");
  return member;
}
function gtBook_(){
  const id=PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if(!id)throw new Error("Run setupGymTrack_ in the script editor first.");
  return SpreadsheetApp.openById(id);
}
// Run ONLY from the Apps Script editor as the owner, after setting the two email properties.
// The trailing underscore makes this function unavailable through google.script.run.
function setupGymTrack_(){
  const members=gtMembers_();
  const owner=gtIdentity_();
  if(owner.email!==members[0].email)throw new Error("Only athlete 1 can initialize the database.");
  const p=PropertiesService.getScriptProperties();
  let book;
  if(p.getProperty("SPREADSHEET_ID"))book=gtBook_();
  else{
    book=SpreadsheetApp.create("GymTrack Pro - shared results");
    p.setProperty("SPREADSHEET_ID",book.getId());
  }
  members.forEach(m=>{
    let sh=book.getSheetByName(m.tab);
    if(!sh){
      sh=book.insertSheet(m.tab);
      sh.getRange(1,1,1,GT_HEADERS.length).setValues([GT_HEADERS]).setFontWeight("bold");
      sh.getRange(2,1,1,2).setValues([["Last sync",""]]);
      sh.setFrozenRows(2);
      sh.setColumnWidths(1,8,135);
      sh.setColumnWidths(9,2,260);
    }
  });
  console.log("Open this private spreadsheet and share it with athlete 2 as Editor: "+book.getUrl());
}
function doGet(){
  try{gtIdentity_();gtBook_();return HtmlService.createHtmlOutputFromFile("Index").setTitle("GymTrack Pro").addMetaTag("viewport","width=device-width, initial-scale=1");}
  catch(e){return HtmlService.createHtmlOutput("GymTrack Pro: access or setup required. Sign in with your approved Google account and contact the owner.").setTitle("GymTrack Pro");}
}
function gtNumber_(v){return v===null||v===undefined||v===""?null:(typeof v==="number"&&Number.isFinite(v)?v:null)}
function gtText_(v,n){return String(v==null?"":v).slice(0,n)}
function gtCell_(v){const s=String(v==null?"":v);return /^[=+\-@]/.test(s)?"'"+s:s}
function gtDate_(v){const s=String(v||"");if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new Error("Invalid session date.");return s}
function gtArray_(v,max){if(!Array.isArray(v)||v.length>max)throw new Error("Invalid or oversized results.");return v}
function gtRead_(book,m){
  const sh=book.getSheetByName(m.tab);
  if(!sh)throw new Error("Missing athlete sheet.");
  const revision=sh.getRange(2,2).getDisplayValue();
  const payload={version:1,strength:[],conditioning:[],body:[]};
  const num=v=>v===""?null:Number.isFinite(Number(v))?Number(v):null;
  const json=v=>{try{const a=JSON.parse(v||"[]");return Array.isArray(a)?a:[]}catch(e){return []}};
  if(sh.getLastRow()>2)sh.getRange(3,1,sh.getLastRow()-2,GT_HEADERS.length).getDisplayValues().forEach(r=>{
    if(!r[0])return;
    if(r[1]==="Strength")payload.strength.push({date:r[0],type:r[2],lift:r[3],sets:json(r[8])});
    if(r[1]==="HYROX")payload.conditioning.push({date:r[0],type:r[2],name:r[3],minutes:num(r[4]),rpe:num(r[5]),stations:json(r[9])});
    if(r[1]==="Body")payload.body.push({date:r[0],weight:num(r[6]),fat:num(r[7])});
  });
  for(const a of Object.values(payload))if(Array.isArray(a))a.sort((a,b)=>b.date.localeCompare(a.date));
  return {user_id:m.tab,display_name:m.name,payload,updated_at:revision||null};
}
function getPartnerResults(){
  const m=gtIdentity_(),book=gtBook_();
  return {member:{user_id:m.tab,display_name:m.name},results:gtMembers_().map(x=>gtRead_(book,x))};
}
function savePartnerResults(payload,expectedRevision){
  const m=gtIdentity_(),book=gtBook_(),sh=book.getSheetByName(m.tab);
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try{
    const revision=sh.getRange(2,2).getDisplayValue();
    if(revision!==(expectedRevision||""))throw new Error("Shared results changed on another device. Refresh and review before syncing again.");
    if(!payload||payload.version!==1)throw new Error("Invalid payload.");
    const rows=[];
    const cell=v=>v==null?"":v;
    const safeJson=a=>{const s=JSON.stringify(a);if(s.length>45000)throw new Error("A session is too large for Google Sheets.");return s};
    gtArray_(payload.strength,5000).forEach(x=>rows.push([gtDate_(x.date),"Strength",gtCell_(gtText_(x.type,100)),gtCell_(gtText_(x.lift,100)),"","","","",safeJson(gtArray_(x.sets,500).map(y=>({weight:gtNumber_(y.weight),reps:gtNumber_(y.reps)}))),""]));
    gtArray_(payload.conditioning,5000).forEach(x=>rows.push([gtDate_(x.date),"HYROX",gtCell_(gtText_(x.type,100)),gtCell_(gtText_(x.name,100)),cell(gtNumber_(x.minutes)),cell(gtNumber_(x.rpe)),"","","",safeJson(gtArray_(x.stations,500).map(y=>({station:gtText_(y.station,100),distance:gtNumber_(y.distance),seconds:gtNumber_(y.seconds),load:gtNumber_(y.load),reps:gtNumber_(y.reps),misses:gtNumber_(y.misses)})))]));
    gtArray_(payload.body,5000).forEach(x=>rows.push([gtDate_(x.date),"Body","","","","",cell(gtNumber_(x.weight)),cell(gtNumber_(x.fat)),"",""]));
    rows.sort((a,b)=>b[0].localeCompare(a[0]));
    const nextRevision=new Date().toISOString(),count=Math.max(sh.getLastRow()-1,rows.length+1);
    if(sh.getMaxRows()<count+1)sh.insertRowsAfter(sh.getMaxRows(),count+1-sh.getMaxRows());
    const values=[["Last sync",nextRevision,"","","","","","","",""],...rows];
    while(values.length<count)values.push(Array(GT_HEADERS.length).fill(""));
    sh.getRange(2,1,count,2).setNumberFormat("@");
    sh.getRange(2,1,count,GT_HEADERS.length).setValues(values);
    SpreadsheetApp.flush();
    return {member:{user_id:m.tab,display_name:m.name},results:gtMembers_().map(x=>gtRead_(book,x))};
  }finally{lock.releaseLock()}
}
