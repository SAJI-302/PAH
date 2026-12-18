require("dotenv").config?.();
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { Redis } = require("@upstash/redis");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const JWT_SECRET = process.env.JWT_SECRET || "development-only-change-this-secret";
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@pah.pk").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";
const hasRedis = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
const redis = hasRedis ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN }) : null;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "80kb" }));
app.use(express.urlencoded({ extended: false, limit: "80kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false }));

const memory = { users: [], requests: [], issues: [], knowledge: [], directory: [] };
const keys = ["users", "requests", "issues", "knowledge", "directory"];
function filePath(k) { return path.join(DATA_DIR, `${k}.json`); }
async function load(k) {
  if (redis) {
    const v = await redis.get(`pah:${k}`);
    if (v !== null && v !== undefined) return v;
  }
  try { return JSON.parse(fs.readFileSync(filePath(k), "utf8")); } catch { return memory[k]; }
}
async function save(k, value) {
  memory[k] = value;
  if (redis) await redis.set(`pah:${k}`, value);
  else {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(filePath(k), JSON.stringify(value, null, 2));
  }
}
async function init() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const k of keys) {
    let v = await load(k);
    if ((!Array.isArray(v) || v.length === 0) && k === "knowledge") {
      try { v = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "knowledge.json"), "utf8")); } catch { v = []; }
      await save(k, v);
    }
    memory[k] = Array.isArray(v) ? v : [];
  }
}
function clean(s, max=1500) { return String(s || "").trim().slice(0, max); }
function makeToken(user) { return jwt.sign({ id:user.id, email:user.email, role:user.role }, JWT_SECRET, { expiresIn:"7d" }); }
function auth(req,res,next) {
  const h = req.headers.authorization || "";
  try { req.user = jwt.verify(h.replace(/^Bearer\s+/i, ""), JWT_SECRET); next(); }
  catch { res.status(401).json({ error:"Please sign in again." }); }
}
function admin(req,res,next) { if (req.user?.role !== "admin") return res.status(403).json({error:"Admin access required."}); next(); }
function norm(s) { return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " "); }
function scoreRecord(record, query) {
  const q = norm(query);
  const terms = q.split(/\s+/).filter(w => w.length > 2);
  const hay = norm([record.title, record.category, record.summary, ...(record.keywords || [])].join(" "));
  let score = 0;
  for (const t of terms) if (hay.includes(t)) score += 1;
  if (norm(record.title).includes(q) && q.length > 4) score += 4;
  return score;
}
async function retrieve(problem, city) {
  const all = await load("knowledge");
  return all.map(r => ({...r, _score:scoreRecord(r, `${problem} ${city || ""}`)}))
    .filter(r => r._score > 0).sort((a,b)=>b._score-a._score).slice(0,4);
}
async function aiCompose(problem, city, language, records) {
  if (!process.env.OPENAI_API_KEY || !records.length) return null;
  try {
    const OpenAI = require("openai");
    const client = new OpenAI({ apiKey:process.env.OPENAI_API_KEY });
    const safeRecords = records.map(({_score, ...r})=>r);
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        { role:"system", content:"You are Pakistan Awam Help (PAH), an independent public guidance assistant. Answer in the user's requested language. Use ONLY the supplied PAH knowledge records. Never invent fees, deadlines, eligibility, phone numbers, addresses, or links. If records do not directly answer the question, clearly say what is missing and ask the user to verify with the named official source. Do not claim to submit applications or contact departments. Give concise numbered steps, documents, fee/time only if present, and official links. Flag any record marked Needs rechecking. Do not request CNIC images, passwords, OTPs, bank details, or unnecessary sensitive data." },
        { role:"user", content:JSON.stringify({ problem, city, language, approved_records:safeRecords }) }
      ]
    });
    return completion.choices?.[0]?.message?.content || null;
  } catch (e) {
    console.error("AI compose error:", e.message);
    return null;
  }
}
app.get("/api/health", (req,res)=>res.json({ok:true, app:"Pakistan Awam Help", version:"3.0", storage:redis?"Upstash":"Local file (not durable on Render)", ai:!!process.env.OPENAI_API_KEY}));
app.get("/api/public-info", async (req,res)=>{
  const dir = await load("directory");
  res.json({categories:["Jobs & Careers","Education","Health","Government","Financial Help","Daily Life","Legal Help","Emergency","Public Voice","Business Help"], directory:dir.filter(x=>x.published)});
});
app.post("/api/register", async (req,res)=>{
  const name=clean(req.body.name,80), email=clean(req.body.email,120).toLowerCase(), password=String(req.body.password||"");
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length<8) return res.status(400).json({error:"Name, valid email, and password (at least 8 characters) are required."});
  const users=await load("users");
  if(users.some(u=>u.email===email)) return res.status(409).json({error:"This email is already registered."});
  const user={id:crypto.randomUUID(),name,email,password:await bcrypt.hash(password,10),role:"user",createdAt:new Date().toISOString()};
  users.push(user); await save("users",users);
  res.json({token:makeToken(user),user:{id:user.id,name,email,role:user.role}});
});
app.post("/api/login", async (req,res)=>{
  const email=clean(req.body.email,120).toLowerCase(), password=String(req.body.password||"");
  if(email===ADMIN_EMAIL && await bcrypt.compare(password, await bcrypt.hash(ADMIN_PASSWORD,10)).catch(()=>false)) {
    const user={id:"admin",email:ADMIN_EMAIL,role:"admin",name:"PAH Admin"};
    return res.json({token:makeToken(user),user});
  }
  const users=await load("users"), user=users.find(u=>u.email===email);
  if(!user || !await bcrypt.compare(password,user.password)) return res.status(401).json({error:"Email or password is incorrect."});
  res.json({token:makeToken(user),user:{id:user.id,name:user.name,email:user.email,role:user.role}});
});
app.post("/api/solve", async (req,res)=>{
  const problem=clean(req.body.problem,1800), city=clean(req.body.city,80), language=req.body.language==="en"?"en":"ur";
  if(problem.length<8) return res.status(400).json({error:"Please describe your problem in a little more detail."});
  const records=await retrieve(problem,city);
  const answer=await aiCompose(problem,city,language,records);
  let requestRef=null;
  if(!records.length || !answer) {
    const requests=await load("requests");
    requestRef="PAH-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomBytes(2).toString("hex").toUpperCase();
    requests.push({id:crypto.randomUUID(),ref:requestRef,problem,city,language,status:"Needs PAH review",createdAt:new Date().toISOString(),userId:req.user?.id||null});
    await save("requests",requests);
  }
  res.json({
    answer: answer || null,
    matched:records.map(({_score,...r})=>r),
    fallback:!answer,
    requestRef,
    message: answer ? "Guidance prepared from PAH's approved records." : records.length ? "Relevant PAH records found. Review the steps and source details below; an automatic AI explanation is not enabled or available." : "We could not find a verified matching solution yet. Your request has been sent for PAH review.",
    aiEnabled:!!process.env.OPENAI_API_KEY
  });
});
app.post("/api/requests", async (req,res)=>{
  const problem=clean(req.body.problem,1800), city=clean(req.body.city,80);
  if(problem.length<8) return res.status(400).json({error:"Please describe your issue."});
  const requests=await load("requests"), ref="PAH-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomBytes(2).toString("hex").toUpperCase();
  requests.push({id:crypto.randomUUID(),ref,problem,city,status:"New",createdAt:new Date().toISOString()});
  await save("requests",requests); res.json({ref});
});
app.get("/api/track/:ref", async (req,res)=>{
  const r=(await load("requests")).find(x=>x.ref.toLowerCase()===clean(req.params.ref,60).toLowerCase());
  if(!r) return res.status(404).json({error:"Reference not found."});
  res.json({ref:r.ref,status:r.status,createdAt:r.createdAt,reply:r.reply||"Your request is in the PAH review queue."});
});
app.post("/api/issues", async (req,res)=>{
  const description=clean(req.body.description,1500), city=clean(req.body.city,80);
  if(description.length<8) return res.status(400).json({error:"Please describe the issue."});
  const issues=await load("issues"); issues.push({id:crypto.randomUUID(),description,city,status:"New",createdAt:new Date().toISOString()}); await save("issues",issues);
  res.json({ok:true});
});
app.get("/api/admin/data", auth, admin, async (req,res)=>{
  res.json({requests:await load("requests"),issues:await load("issues"),knowledge:await load("knowledge"),directory:await load("directory"),users:(await load("users")).map(({password,...u})=>u)});
});
app.patch("/api/admin/requests/:id", auth, admin, async (req,res)=>{
  const arr=await load("requests"), r=arr.find(x=>x.id===req.params.id); if(!r) return res.status(404).json({error:"Not found"});
  r.status=clean(req.body.status,60)||r.status; r.reply=clean(req.body.reply,1000); await save("requests",arr); res.json({ok:true});
});
app.patch("/api/admin/issues/:id", auth, admin, async (req,res)=>{
  const arr=await load("issues"), r=arr.find(x=>x.id===req.params.id); if(!r) return res.status(404).json({error:"Not found"});
  r.status=clean(req.body.status,60)||r.status; await save("issues",arr); res.json({ok:true});
});
app.post("/api/admin/knowledge", auth, admin, async (req,res)=>{
  const r=req.body||{};
  if(!clean(r.title,120)||!clean(r.summary,1000)||!clean(r.sourceUrl,300)) return res.status(400).json({error:"Title, summary and source URL are required."});
  const arr=await load("knowledge");
  const item={id:r.id||crypto.randomUUID(),title:clean(r.title,120),category:clean(r.category,60),keywords:Array.isArray(r.keywords)?r.keywords.map(x=>clean(x,60)).slice(0,30):[],provinces:Array.isArray(r.provinces)?r.provinces.map(x=>clean(x,60)).slice(0,10):["Pakistan"],summary:clean(r.summary,1000),steps:Array.isArray(r.steps)?r.steps.map(x=>clean(x,300)).slice(0,12):[],documents:Array.isArray(r.documents)?r.documents.map(x=>clean(x,200)).slice(0,12):[],fee:clean(r.fee,120),processingTime:clean(r.processingTime,120),officialUrl:clean(r.officialUrl,300),sourceName:clean(r.sourceName,120),sourceUrl:clean(r.sourceUrl,300),verifiedStatus:clean(r.verifiedStatus,40)||"Needs rechecking",lastVerified:clean(r.lastVerified,80)||"Not yet verified",disclaimer:clean(r.disclaimer,300)};
  const idx=arr.findIndex(x=>x.id===item.id); if(idx>=0) arr[idx]=item; else arr.unshift(item);
  await save("knowledge",arr); res.json({ok:true,item});
});
app.delete("/api/admin/knowledge/:id", auth, admin, async (req,res)=>{
  await save("knowledge",(await load("knowledge")).filter(x=>x.id!==req.params.id)); res.json({ok:true});
});
app.post("/api/admin/directory", auth, admin, async (req,res)=>{
  const r=req.body||{}; if(!clean(r.name,120)) return res.status(400).json({error:"Name required"});
  const arr=await load("directory"); arr.unshift({id:crypto.randomUUID(),name:clean(r.name,120),category:clean(r.category,60),city:clean(r.city,80),address:clean(r.address,200),phone:clean(r.phone,50),url:clean(r.url,300),sourceUrl:clean(r.sourceUrl,300),verified:!!r.verified,published:!!r.published}); await save("directory",arr); res.json({ok:true});
});
app.use((err,req,res,next)=>{ console.error(err); res.status(500).json({error:"Something went wrong. Please try again."}); });
init().then(()=>app.listen(PORT, "0.0.0.0", ()=>console.log(`PAH running on ${PORT}`))).catch(e=>{console.error(e);process.exit(1);});
