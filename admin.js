let tab='day',day=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
const fields={services:['name','price','minutes'],staff:['name','specialty'],coupons:['code','percent']};
const btn=(a,id,v,label)=>`<button data-a="${a}" data-id="${esc(id)}" data-v="${v}">${label}</button>`;
async function show(){const v=$('#view');let h='';
 if(tab==='day'){const b=await run(db.from('bookings').select('*,services(name),staff(name)').gte('starts_at',day+'T00:00:00+05:30').lte('starts_at',day+'T23:59:59+05:30').order('starts_at'));
  h=`<input type="date" id="day" value="${day}">`+table(['Time','Customer','Service','Stylist','₹','Status','Actions'],b.map(x=>[when(x.starts_at),esc(x.name)+'<br>'+esc(x.phone)+'<br>'+esc(x.note),esc(x.services.name),esc(x.staff.name),x.price,x.status+(x.paid?', paid':''),
   x.status==='confirmed'?btn('status',x.id,'completed','Complete')+btn('status',x.id,'no_show','No show')+btn('status',x.id,'cancelled','Cancel'):x.status==='completed'&&!x.paid?btn('paid',x.id,true,'Mark paid'):'']));}
 else if(fields[tab]){const key=tab==='coupons'?'code':'id',d=await run(db.from(tab).select('*').order(key));
  h=`<form id="add">${fields[tab].map(f=>`<input name="${f}" placeholder="${f}" required>`).join('')}<button>Add</button></form>`+table([...fields[tab],'Active','Actions'],d.map(x=>[...fields[tab].map(f=>esc(x[f])),x.active?'Yes':'No',btn('active',x[key],!x.active,x.active?'Disable':'Enable')+(tab==='services'?btn('price',x.id,x.price,'Change price'):'')]));}
 else if(tab==='customers'){const d=await run(db.from('profiles').select('*').eq('role','customer'));h=table(['Name','Phone'],d.map(x=>[esc(x.name),esc(x.phone)]));}
 else if(tab==='revenue'){const d=await run(db.from('bookings').select('starts_at,price').eq('paid',true).order('starts_at',{ascending:false}).limit(1000)),m={};
  d.forEach(x=>{const k=new Date(x.starts_at).toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'Asia/Kolkata'});m[k]=(m[k]||0)+Number(x.price)});
  h=table(['Month','Revenue (latest 1000 paid visits)'],Object.entries(m).map(([k,n])=>[k,'₹'+n]));}
 else{const d=await run(db.from('reviews').select('*').order('created_at',{ascending:false}));h=table(['Customer','Service','Stylist','Feedback',''],d.map(x=>[esc(x.author),x.service_rating,x.stylist_rating,esc(x.comment),btn('hidden',x.id,!x.hidden,x.hidden?'Unhide':'Hide')]));}
 v.innerHTML=h;
 if($('#day'))$('#day').onchange=e=>{day=e.target.value;show()};
 if($('#add'))$('#add').onsubmit=async e=>{e.preventDefault();const f=form(e);if(f.code)f.code=f.code.trim().toUpperCase();await run(db.from(tab).insert(f));show()};
}
$('#tabs').onclick=e=>{if(e.target.dataset.t){tab=e.target.dataset.t;show()}};
$('#view').onclick=async e=>{const {a,id,v}=e.target.dataset;if(!a)return;
 let val=v;
 if(a==='price'){val=prompt('New price in ₹',v);if(!val)return}
 else if(v==='cancelled'&&!confirm('Cancel this booking?'))return;
 const t=a==='status'||a==='paid'?'bookings':a==='hidden'?'reviews':a==='price'?'services':tab;
 await run(db.from(t).update({[a]:val}).eq(t==='coupons'?'code':'id',id));show()};
(async()=>{const {data}=await db.rpc('is_admin');if(data){$('#gate').hidden=true;$('#panel').hidden=false;show()}})();
