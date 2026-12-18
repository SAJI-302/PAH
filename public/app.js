const $=id=>document.getElementById(id);
$("solve").addEventListener("click",async()=>{
 const problem=$("problem").value.trim(),location=$("location").value.trim(),language=$("language").value,box=$("answer");
 if(problem.length<5){box.innerHTML='<p class="notice">Please apna masla thori tafseel se likhein.</p>';return;}
 $("solve").disabled=true;$("solve").textContent="PAH hal dhoond raha hai...";
 box.innerHTML="<p>PAH guidance library mein aapke maslay ka relevant hal dhoond raha hai...</p>";
 try{
  const r=await fetch("/api/solve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({problem,location,language})});
  const d=await r.json();if(!r.ok)throw new Error(d.error||"Something went wrong");
  if(!d.found){box.innerHTML=`<div class="notice">${esc(d.message)}<br><b>Reference ID: ${esc(d.reference)}</b><br><small>Is ID ko save kar lein.</small></div>`;return;}
  box.innerHTML=d.results.map(x=>`<div class="result"><p class="eyebrow">${esc(x.category)} · ${esc(x.province)}</p><h3>${esc(x.title)}</h3><p>${esc(x.summary)}</p><b>Agley steps</b><ol>${(x.steps||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>${x.documents?.length?`<b>Documents</b><ul>${x.documents.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>`:""}<p><b>Fee:</b> ${esc(x.fee||"Official source se confirm karein")}</p>${x.contact?`<p><b>Contact:</b> ${esc(x.contact)}</p>`:""}<p><a href="${safeUrl(x.officialUrl)}" target="_blank" rel="noopener">Official website kholein ↗</a></p><p class="muted">Source: <a href="${safeUrl(x.sourceUrl)}" target="_blank" rel="noopener">Verify source</a> · Last checked: ${esc(x.verifiedAt||"Not specified")}</p></div>`).join("")+`<p class="notice">${esc(d.notice)}</p>`;
 }catch(e){box.innerHTML=`<p class="notice">${esc(e.message)}</p>`;}finally{$("solve").disabled=false;$("solve").innerHTML='Mera hal dhoondein <span>→</span>';}
});
$("trackBtn").onclick=async()=>{const id=$("trackid").value.trim();if(!id)return;$("trackResult").textContent="Checking...";try{const r=await fetch("/api/track/"+encodeURIComponent(id));const d=await r.json();$("trackResult").textContent=r.ok?`Status: ${d.status}`:d.error;}catch(e){$("trackResult").textContent="Unable to check right now."}};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function safeUrl(s){try{const u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:"#";}catch{return "#";}}
$("lang").onclick=()=>alert("Urdu / English full interface translation will be added in a later update. Problem answers can already be requested in English or Urdu/Roman Urdu.");
