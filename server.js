const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-only-change-this-secret";
const DATA_FILE = path.join(__dirname, "data.json");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 60 }));

const starter = [
 {id:"nadra-cnic",title:"CNIC / شناختی کارڈ سے متعلق رہنمائی",category:"Government",keywords:["cnic","nadra","identity card","شناختی کارڈ","نادرا","ب فارم","b-form","smart card"],province:"Pakistan",summary:"CNIC یا NADRA کی سروس کے لیے قریبی NADRA مرکز اور سرکاری آن لائن معلومات استعمال کریں۔",steps:["اپنی مطلوبہ سروس (نیا CNIC، تجدید، ترمیم یا گمشدہ کارڈ) واضح کریں۔","NADRA کی سرکاری ویب سائٹ پر متعلقہ سروس اور موجودہ تقاضے دیکھیں۔","درخواست سے پہلے اصل دستاویزات اور موجودہ فیس کی تصدیق کریں۔","ضرورت ہو تو قریبی NADRA Registration Centre سے رجوع کریں۔"],documents:["متعلقہ اصل شناختی/خاندانی دستاویزات؛ درست فہرست سروس کے مطابق NADRA سے چیک کریں۔"],fee:"فیس سروس کے مطابق بدل سکتی ہے؛ NADRA سے موجودہ فیس کی تصدیق کریں۔",officialUrl:"https://www.nadra.gov.pk/",contact:"NADRA سرکاری ویب سائٹ پر موجودہ رابطہ معلومات دیکھیں۔",sourceUrl:"https://www.nadra.gov.pk/",verifiedAt:"2026-12-18",published:true},
 {id:"passport",title:"پاکستانی پاسپورٹ کے لیے رہنمائی",category:"Government",keywords:["passport","پاسپورٹ","renew passport","passport office"],province:"Pakistan",summary:"پاسپورٹ کی درخواست، تجدید اور فیس کے لیے Directorate General of Immigration & Passports کی سرکاری معلومات دیکھیں۔",steps:["پاسپورٹ کی قسم اور مطلوبہ سروس منتخب کریں۔","سرکاری ویب سائٹ پر تازہ دستاویزات، فیس اور اپائنٹمنٹ/دفتر کی ہدایات چیک کریں۔","درخواست جمع کرانے سے پہلے تمام معلومات اور تقاضوں کی تصدیق کریں۔"],documents:["درکار دستاویزات درخواست گزار کی صورتحال اور سروس کے مطابق مختلف ہو سکتی ہیں؛ سرکاری فہرست دیکھیں۔"],fee:"موجودہ فیس سرکاری ویب سائٹ سے چیک کریں۔",officialUrl:"https://dgip.gov.pk/",contact:"سرکاری ویب سائٹ پر دفتر اور رابطہ تفصیل دیکھیں۔",sourceUrl:"https://dgip.gov.pk/",verifiedAt:"2026-12-18",published:true},
 {id:"bisp",title:"BISP / بینظیر کفالت پروگرام",category:"Financial Help",keywords:["bisp","benazir","kafalat","8171","احساس","بینظیر","مالی امداد"],province:"Pakistan",summary:"BISP اہلیت اور ادائیگی سے متعلق معلومات صرف سرکاری ذرائع سے چیک کریں۔ کسی ایجنٹ کو فیس یا OTP نہ دیں۔",steps:["BISP کی سرکاری ویب سائٹ پر تازہ پروگرام معلومات دیکھیں۔","اہلیت یا سروے کے لیے سرکاری BISP طریقہ اختیار کریں۔","کسی غیر سرکاری نمبر یا شخص کو رقم، پاس ورڈ یا OTP نہ دیں۔"],documents:["درکار دستاویزات اور سروے کی شرائط BISP کی سرکاری ہدایات سے معلوم کریں۔"],fee:"سرکاری رجسٹریشن/معلومات کے لیے کسی ایجنٹ کو رقم نہ دیں؛ تازہ ہدایات BISP سے چیک کریں۔",officialUrl:"https://www.bisp.gov.pk/",contact:"BISP کی سرکاری ویب سائٹ پر رابطہ تفصیل دیکھیں۔",sourceUrl:"https://www.bisp.gov.pk/",verifiedAt:"2026-12-18",published:true},
 {id:"jobs-njp",title:"سرکاری نوکریاں / National Jobs Portal",category:"Jobs & Careers",keywords:["government job","jobs","vacancy","njp","سرکاری نوکری","ملازمت","job apply"],province:"Pakistan",summary:"سرکاری ملازمتوں کے لیے اشتہار، اہلیت، آخری تاریخ اور درخواست کا طریقہ اصل پورٹل پر چیک کریں۔",steps:["اپنی تعلیم، عمر اور ڈومیسائل کے مطابق آسامی تلاش کریں۔","اشتہار میں اہلیت، کوٹہ، فیس اور آخری تاریخ پڑھیں۔","صرف سرکاری پورٹل یا اشتہار میں دیے گئے طریقے سے درخواست دیں۔"],documents:["CNIC، تعلیمی اسناد، ڈومیسائل اور تصویر وغیرہ صرف اسی صورت میں جب اشتہار طلب کرے۔"],fee:"ہر آسامی کی فیس مختلف ہو سکتی ہے؛ اشتہار دیکھیں۔",officialUrl:"https://njp.gov.pk/",contact:"پورٹل پر موجودہ ہیلپ/رابطہ معلومات دیکھیں۔",sourceUrl:"https://njp.gov.pk/",verifiedAt:"2026-12-18",published:true},
 {id:"fbr-tax",title:"FBR ٹیکس / NTN رہنمائی",category:"Government",keywords:["fbr","ntn","tax","income tax","فائلر","ٹیکس","ایف بی آر"],province:"Pakistan",summary:"ٹیکس رجسٹریشن اور فائلنگ کے لیے FBR کے سرکاری IRIS پورٹل اور ہدایات استعمال کریں۔",steps:["اپنی ضرورت (رجسٹریشن، ریٹرن یا پروفائل اپڈیٹ) طے کریں۔","FBR کی سرکاری ویب سائٹ اور IRIS پر موجودہ ہدایات دیکھیں۔","اپنی ذاتی لاگ اِن معلومات کسی دوسرے شخص کو نہ دیں۔"],documents:["دستاویزات کیس اور ٹیکس حیثیت کے مطابق مختلف ہیں؛ FBR کی ہدایات دیکھیں۔"],fee:"سرکاری ہدایات سے موجودہ لاگو فیس/ٹیکس کی تصدیق کریں۔",officialUrl:"https://iris.fbr.gov.pk/",contact:"https://www.fbr.gov.pk/",sourceUrl:"https://www.fbr.gov.pk/",verifiedAt:"2026-12-18",published:true},
 {id:"education-hec",title:"HEC ڈگری تصدیق",category:"Education",keywords:["hec","degree attestation","degree verification","ڈگری تصدیق","ایچ ای سی"],province:"Pakistan",summary:"HEC ڈگری اٹیسٹیشن کے لیے HEC کے سرکاری پورٹل پر موجودہ طریقہ اور فیس دیکھیں۔",steps:["HEC کی سرکاری ویب سائٹ پر ڈگری اٹیسٹیشن کا طریقہ پڑھیں۔","آن لائن پورٹل پر اکاؤنٹ اور درخواست سے متعلق ہدایات پر عمل کریں۔","اپائنٹمنٹ/کورئیر اور اصل دستاویزات کی تازہ شرائط چیک کریں۔"],documents:["ڈگری، ٹرانسکرپٹ اور شناختی دستاویزات درکار ہو سکتی ہیں؛ مکمل فہرست HEC سے چیک کریں۔"],fee:"موجودہ فیس HEC پورٹل پر چیک کریں۔",officialUrl:"https://eservices.hec.gov.pk/",contact:"https://www.hec.gov.pk/",sourceUrl:"https://www.hec.gov.pk/",verifiedAt:"2026-12-18",published:true}
];

let db = {solutions:starter, requests:[], issues:[]};
async function redis(cmd, ...args) {
 const url=process.env.UPSTASH_REDIS_REST_URL, token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(!url || !token) return null;
 const res=await fetch(url,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify([cmd,...args])});
 if(!res.ok) throw new Error("Upstash request failed");
 return (await res.json()).result;
}
async function loadDB(){
 try {
  const raw=await redis("GET","pah:v3:db");
  if(raw){
   const saved=JSON.parse(raw);
   db={...db,...saved,
    solutions:Array.isArray(saved.solutions)?saved.solutions:db.solutions,
    requests:Array.isArray(saved.requests)?saved.requests:db.requests,
    issues:Array.isArray(saved.issues)?saved.issues:db.issues
   };
   return;
  }
 } catch(e){console.error("Redis load:",e.message);}
 try {if(fs.existsSync(DATA_FILE)) db={...db,...JSON.parse(fs.readFileSync(DATA_FILE,"utf8"))};}catch(e){console.error(e);}
}
async function saveDB(){
 try {const s=JSON.stringify(db); const r=await redis("SET","pah:v3:db",s); if(r!==null)return;}
 catch(e){console.error("Redis save:",e.message);}
 fs.writeFileSync(DATA_FILE,JSON.stringify(db,null,2));
}
function auth(req,res,next){
 const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
 try{req.admin=jwt.verify(token,JWT_SECRET);next();}catch(e){res.status(401).json({error:"Please sign in again."});}
}
function norm(s){return String(s||"").toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s-]/gu," ").replace(/\s+/g," ").trim();}
function scoreSolution(q, item){
 const query=norm(q); if(!query)return 0;
 const words=query.split(" ").filter(w=>w.length>1);
 let score=0;
 const title=norm(item.title), cat=norm(item.category), keys=(item.keywords||[]).map(norm), summary=norm(item.summary);
 for(const w of words){
  if(title.includes(w))score+=4;
  if(keys.some(k=>k===w || k.includes(w) || w.includes(k)))score+=5;
  if(summary.includes(w))score+=1;
  if(cat.includes(w))score+=1;
 }
 const phrase=keys.find(k=>k.length>3 && query.includes(k));
 if(phrase)score+=6;
 return score;
}
app.get("/api/health",(req,res)=>res.json({ok:true,service:"PAH",version:"3.0"}));
app.post("/api/solve",async(req,res)=>{
 const {problem,location="",language="ur"}=req.body||{};
 if(!problem || String(problem).trim().length<5)return res.status(400).json({error:"Please describe your problem in a little more detail."});
 const matches=db.solutions.filter(x=>x.published!==false).map(x=>({...x,_score:scoreSolution(problem,x)})).filter(x=>x._score>=3).sort((a,b)=>b._score-a._score).slice(0,3);
 if(!matches.length){
  const ref="PAH-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
  db.requests.unshift({id:ref,problem:String(problem).slice(0,2000),location:String(location).slice(0,120),status:"Needs PAH Review",createdAt:new Date().toISOString(),language});
  await saveDB();
  return res.json({found:false,reference:ref,message:language==="en"?"We could not find a verified match yet. Your request has been sent to PAH for review.":"Humein abhi is maslay ka tasdeeq-shuda hal nahi mila. Aapki request PAH review ke liye bhej di gayi hai.",next:"PAH team will review this request."});
 }
 const results=matches.map(({_score,...x})=>x);
 res.json({found:true,results,notice:language==="en"?"Guidance is based on PAH's published records. Confirm changing fees and requirements on the official source before applying.":"Yeh rehnumai PAH ke published records par mabni hai. Fees aur requirements apply karne se pehle official source se zaroor confirm karein."});
});
app.post("/api/requests",async(req,res)=>{
 const {problem,location="",language="ur"}=req.body||{};
 if(!problem)return res.status(400).json({error:"Problem required"});
 const ref="PAH-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
 db.requests.unshift({id:ref,problem:String(problem).slice(0,2000),location:String(location).slice(0,120),status:"Needs PAH Review",createdAt:new Date().toISOString(),language});
 await saveDB();res.json({ok:true,reference:ref});
});
app.get("/api/track/:id",(req,res)=>{
 const r=db.requests.find(x=>x.id.toLowerCase()===req.params.id.toLowerCase());
 if(!r)return res.status(404).json({error:"Reference not found"});
 res.json({reference:r.id,status:r.status,updatedAt:r.updatedAt||r.createdAt});
});
app.post("/api/admin/login",async(req,res)=>{
 const {email,password}=req.body||{};
 const adminEmail=process.env.ADMIN_EMAIL, adminPassword=process.env.ADMIN_PASSWORD;
 if(!adminEmail||!adminPassword)return res.status(503).json({error:"Admin credentials are not configured in Render environment variables."});
 if(String(email||"").toLowerCase()!==adminEmail.toLowerCase() || !await bcrypt.compare(String(password||""),await bcrypt.hash(adminPassword,10))){
  return res.status(401).json({error:"Email or password is incorrect."});
 }
 const token=jwt.sign({email:adminEmail,role:"admin"},JWT_SECRET,{expiresIn:"12h"});
 res.json({token,email:adminEmail});
});
app.get("/api/admin/data",auth,(req,res)=>res.json({solutions:db.solutions,requests:db.requests,issues:db.issues}));
app.post("/api/admin/solutions",auth,async(req,res)=>{
 const x=req.body||{};
 if(!x.title||!x.summary||!x.sourceUrl)return res.status(400).json({error:"Title, summary and source URL are required."});
 const item={id:x.id||("sol-"+Date.now()),title:String(x.title).slice(0,160),category:String(x.category||"General"),keywords:Array.isArray(x.keywords)?x.keywords.map(String):String(x.keywords||"").split(",").map(s=>s.trim()).filter(Boolean),province:String(x.province||"Pakistan"),summary:String(x.summary).slice(0,1500),steps:Array.isArray(x.steps)?x.steps:String(x.steps||"").split("\n").map(s=>s.trim()).filter(Boolean),documents:Array.isArray(x.documents)?x.documents:String(x.documents||"").split("\n").map(s=>s.trim()).filter(Boolean),fee:String(x.fee||"Confirm from official source"),officialUrl:String(x.officialUrl||x.sourceUrl),contact:String(x.contact||""),sourceUrl:String(x.sourceUrl),verifiedAt:String(x.verifiedAt||new Date().toISOString().slice(0,10)),published:x.published!==false};
 const i=db.solutions.findIndex(s=>s.id===item.id);if(i>=0)db.solutions[i]=item;else db.solutions.unshift(item);
 await saveDB();res.json({ok:true,item});
});
app.delete("/api/admin/solutions/:id",auth,async(req,res)=>{db.solutions=db.solutions.filter(x=>x.id!==req.params.id);await saveDB();res.json({ok:true});});
app.patch("/api/admin/requests/:id",auth,async(req,res)=>{
 const r=db.requests.find(x=>x.id===req.params.id);if(!r)return res.status(404).json({error:"Request not found"});
 r.status=req.body.status;r.adminNote=String(req.body.adminNote||"").slice(0,1000);r.updatedAt=new Date().toISOString();await saveDB();res.json({ok:true});
});
app.post("/api/admin/issues",auth,async(req,res)=>{db.issues.unshift({...req.body,id:"ISS-"+Date.now(),createdAt:new Date().toISOString()});await saveDB();res.json({ok:true});});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
loadDB().then(()=>app.listen(PORT,()=>console.log(`PAH running on ${PORT}`)));
