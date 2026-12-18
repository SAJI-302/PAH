const $=s=>document.querySelector(s);
const form=$("#solveForm"), result=$("#result");
let lang="ur";
$("#langBtn").addEventListener("click",()=>{
  lang=lang==="ur"?"en":"ur";
  $("#langBtn").textContent=lang==="ur"?"اردو":"Roman/EN";
  $("#formTitle").textContent=lang==="ur"?"Aap ka masla kya hai?":"What problem can we help solve?";
  $("#problemLabel").textContent=lang==="ur"?"Apna masla tafseel se likhein":"Describe your problem";
  $("#cityLabel").textContent=lang==="ur"?"Shehar / Zila":"City / District";
  $("#languageLabel").textContent=lang==="ur"?"Jawab ki zaban":"Answer language";
  $("#solveBtn").firstChild.textContent=lang==="ur"?"Mera hal dhoondein ":"Find my solution ";
});
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
form.addEventListener("submit",async e=>{
  e.preventDefault(); const btn=$("#solveBtn"); btn.disabled=true;btn.textContent="Searching approved guidance…";result.classList.remove("hidden");result.innerHTML="<p>PAH aap ke maslay se mutaliq approved information talash kar raha hai…</p>";
  try{
    const r=await fetch("/api/solve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({problem:$("#problem").value,city:$("#city").value,language:$("#language").value})});
    const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not process request");
    let html=`<h3>${d.answer?"Aap ke maslay ki rehnumai":"PAH search result"}</h3>`;
    if(d.answer) html+=`<p>${esc(d.answer).replace(/\n/g,"<br>")}</p>`;
    else html+=`<p>${esc(d.message)}</p>`;
    if(d.matched?.length){
      html+=`<h4>Relevant PAH information</h4>`;
      d.matched.forEach(x=>{
        html+=`<div class="admin-item"><b>${esc(x.title)}</b><p>${esc(x.summary)}</p>`;
        if(x.steps?.length)html+="<ol>"+x.steps.map(s=>`<li>${esc(s)}</li>`).join("")+"</ol>";
        html+=`<p><b>Documents:</b> ${esc((x.documents||[]).join("; ")||"Not specified")}</p><p><b>Fee:</b> ${esc(x.fee||"Not confirmed")} · <b>Time:</b> ${esc(x.processingTime||"Not confirmed")}</p>`;
        if(x.officialUrl)html+=`<p><a href="${esc(x.officialUrl)}" target="_blank" rel="noopener">Open official website ↗</a></p>`;
        html+=`<p class="muted">Source: ${esc(x.sourceName||"Source not listed")} · ${esc(x.verifiedStatus||"Needs rechecking")} · ${esc(x.lastVerified||"")}</p></div>`;
      });
    }
    if(d.requestRef)html+=`<p><b>Your PAH reference:</b> ${esc(d.requestRef)}<br>Is number ko save kar lein aur Track Request section mein status check karein.</p>`;
    html+=`<p class="muted">PAH independent guidance platform hai. Apply karne se pehle official department se details verify karein.</p>`;
    result.innerHTML=html;
  }catch(err){result.innerHTML=`<p>${esc(err.message)}</p>`;}
  finally{btn.disabled=false;btn.textContent=lang==="ur"?"Mera hal dhoondein →":"Find my solution →";}
});
$("#trackForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#trackResult").textContent="Checking…";
  try{const r=await fetch("/api/track/"+encodeURIComponent($("#ref").value));const d=await r.json();if(!r.ok)throw new Error(d.error);$("#trackResult").textContent=`Status: ${d.status} — ${d.reply||""}`;}
  catch(err){$("#trackResult").textContent=err.message;}
});
