let user,services=[],team=[];
const bf=$('#bf'),el=bf.elements;
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
el.date.min=el.date.value=today();el.date.max=new Date(Date.now()+60*864e5).toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
async function slots(){
 const s=services.find(x=>x.id==el.service.value);if(!s||!el.staff.value||!el.date.value)return;
 const busy=await run(db.rpc('busy',{p_staff:+el.staff.value,p_date:el.date.value}));
 const mins=t=>{const [h,m]=t.split(':');return h*60+ +m},now=Date.now();let o='';
 for(let m=600;m+s.minutes<=1200;m+=30){const t=String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  if(new Date(`${el.date.value}T${t}:00+05:30`)>now&&!busy.some(b=>m<mins(b.e)&&m+s.minutes>mins(b.s)))o+=`<option>${t}</option>`}
 el.time.innerHTML=o||'<option value="">No free slots, try another date</option>';
}
['service','staff','date'].forEach(n=>el[n].addEventListener('change',slots));
bf.addEventListener('reset',()=>setTimeout(()=>{el.date.value=today();slots()}));
bf.onsubmit=async e=>{e.preventDefault();if(!user){say('Log in first');location.hash='account';return}
 const f=form(e),btn=e.submitter;btn.disabled=true;
 try{const id=await run(db.rpc('book',{p_service:+f.service,p_staff:+f.staff,p_date:f.date,p_time:f.time,p_name:f.name,p_phone:f.phone,p_note:f.note,p_coupon:f.coupon}));
  say('Booking #'+id+' confirmed');bf.reset();await dash();location.hash='account'}finally{btn.disabled=false;slots()}};
$('#login').onsubmit=async e=>{e.preventDefault();const f=form(e),c={email:f.email,password:f.password};
 if(e.submitter.value==='up'){if(!f.name||!f.phone)return say('Enter name and phone to sign up');
  const d=await run(db.auth.signUp({...c,options:{data:{name:f.name,phone:f.phone},emailRedirectTo:location.origin}}));
  if(!d.session)return say('Check your email to confirm, then log in')}
 else await run(db.auth.signInWithPassword(c));location.reload()};
$('#out').onclick=async()=>{await db.auth.signOut();location.reload()};
async function dash(){
 const [p,b,c,r]=await Promise.all([run(db.from('profiles').select('*').eq('id',user.id).single()),
  run(db.from('bookings').select('*,services(name),staff(name),reviews(id)').eq('user_id',user.id).order('starts_at',{ascending:false})),
  run(db.from('coupons').select('*').eq('active',true)),Promise.resolve()]);
 el.name.value=el.name.value||p.name||'';el.phone.value=el.phone.value||p.phone||'';
 const up=b.filter(x=>x.status==='confirmed'&&new Date(x.starts_at)>new Date()),past=b.filter(x=>!up.includes(x));
 const row=x=>[when(x.starts_at),esc(x.services.name),esc(x.staff.name),x.status,'₹'+x.price,
  up.includes(x)?`<button data-cancel="${x.id}">Cancel</button>`:x.status==='completed'&&!x.reviews?.length&&!x.reviews?.id?`<button data-review="${x.id}">Review</button>`:''];
 const h=['When','Service','Stylist','Status','Price',''];
 $('#dash').innerHTML=`<h2>Hello, ${esc(p.name)}</h2><h3>Upcoming appointments</h3>${table(h,up.map(row))}<h3>Previous appointments</h3>${table(h,past.map(row))}
 <form id="rf" hidden><input type="hidden" name="id"><label>Service rating<select name="s"><option>5<option>4<option>3<option>2<option>1</select></label><label>Stylist rating<select name="t"><option>5<option>4<option>3<option>2<option>1</select></label><label>Feedback<input name="c" maxlength="500" required></label><label>Photo (optional, max 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><button>Submit review</button></form>
 <h3>Payment history</h3>${table(['Visit','Amount','Method'],b.filter(x=>x.paid).map(x=>[when(x.starts_at),'₹'+x.price,'Paid at salon']))}
 <h3>Available coupons</h3><p>${c.map(x=>`<b>${esc(x.code)}</b>: ${x.percent}% off`).join(', ')||'None right now.'}</p>
 <h3>Profile and favourites</h3><form id="pf"><label>Name<input name="name" value="${esc(p.name)}" required></label><label>Phone<input name="phone" value="${esc(p.phone)}" required></label><label>Favourite service<select name="fav_service"><option value="">None</option>${opts(services,p.fav_service)}</select></label><label>Favourite stylist<select name="fav_staff"><option value="">None</option>${opts(team,p.fav_staff)}</select></label><button>Save profile</button></form>`;
 if(p.fav_service&&services.some(x=>x.id==p.fav_service))el.service.value=p.fav_service;
 if(p.fav_staff&&team.some(x=>x.id==p.fav_staff))el.staff.value=p.fav_staff;
 $('#pf').onsubmit=async e=>{e.preventDefault();const f=form(e);f.fav_service=f.fav_service||null;f.fav_staff=f.fav_staff||null;await run(db.from('profiles').update(f).eq('id',user.id));say('Profile saved')};
 $('#rf').onsubmit=async e=>{e.preventDefault();const f=form(e);let path=null;
  if(f.photo.size){path=`${user.id}/${crypto.randomUUID()}.${f.photo.type.split('/')[1]}`;await run(db.storage.from('review-photos').upload(path,f.photo))}
  await run(db.rpc('add_review',{p_booking:+f.id,p_service:+f.s,p_stylist:+f.t,p_comment:f.c,p_photo:path}));say('Review submitted');await dash();await reviews()};
}
$('#dash').onclick=async e=>{const {cancel,review}=e.target.dataset;
 if(cancel&&confirm('Cancel this booking?')){await run(db.rpc('cancel_booking',{p_id:+cancel}));say('Booking cancelled');await dash();await slots()}
 if(review){const f=$('#rf');f.hidden=false;f.elements.id.value=review;f.scrollIntoView()}};
async function reviews(){const r=await run(db.from('reviews').select('author,service_rating,stylist_rating,comment,photo_path').eq('hidden',false).order('created_at',{ascending:false}).limit(9));
 $('#reviews').innerHTML=r.map(x=>`<article><b>${esc(x.author)}</b><p>Service ${stars(x.service_rating)}<br>Stylist ${stars(x.stylist_rating)}</p><p>${esc(x.comment)}</p>${x.photo_path?`<img alt="Customer's service photo" src="${esc(db.storage.from('review-photos').getPublicUrl(x.photo_path).data.publicUrl)}">`:''}</article>`).join('')||'<p>No reviews yet. Be the first after your visit.</p>'}
(async()=>{
 [services,team]=await Promise.all([run(db.from('services').select('*').eq('active',true).order('id')),run(db.from('staff').select('*').eq('active',true).order('id'))]);
 $('#services').innerHTML=services.map(s=>`<article><b>${esc(s.name)}</b><p>₹${s.price}, ${s.minutes} min</p></article>`).join('');
 $('#team').innerHTML=team.map(s=>`<article><b>${esc(s.name)}</b><p>${esc(s.specialty)}</p></article>`).join('');
 el.service.innerHTML=opts(services);el.staff.innerHTML=opts(team);
 user=(await db.auth.getSession()).data.session?.user;
 if(user){$('#auth').hidden=true;$('#dash').hidden=$('#out').hidden=false;await dash()}
 await slots();await reviews();
})();
