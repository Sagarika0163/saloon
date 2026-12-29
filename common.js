const $=s=>document.querySelector(s);
const db=supabase.createClient(CONFIG.url,CONFIG.key);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const when=d=>new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
function say(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>t.hidden=true,4000)}
async function run(q){const {data,error}=await q;if(error){say(error.message);throw error}return data}
const opts=(a,sel)=>a.map(x=>`<option value="${x.id}" ${x.id==sel?'selected':''}>${esc(x.name)}${x.price!=null?' (₹'+x.price+')':''}</option>`).join('');
const table=(head,rows)=>rows.length?`<div class="scroll"><table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p>Nothing here yet.</p>';
const form=e=>Object.fromEntries(new FormData(e.target));
