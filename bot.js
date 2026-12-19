const express=require('express');const QRCode=require('qrcode');const fs=require('fs');const path=require('path');
const SB_URL=process.env.SUPABASE_URL||'https://fungoqxjvmcpfqokqgaa.supabase.co';const SB_KEY=process.env.SUPABASE_SERVICE_KEY||'';
const CF_ACCOUNT_ID=process.env.CF_ACCOUNT_ID||'';const CF_D1_ID=process.env.CF_D1_ID||'';const CF_API_TOKEN=process.env.CF_API_TOKEN||'';
const USE_D1=Boolean(CF_ACCOUNT_ID&&CF_D1_ID&&CF_API_TOKEN);
const crypto=require('crypto');const authHashes=new Map();
const hashData=d=>crypto.createHash('sha256').update(d).digest('hex');
async function d1Query(sql,params){const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+CF_ACCOUNT_ID+'/d1/database/'+CF_D1_ID+'/query',{method:'POST',headers:{Authorization:'Bearer '+CF_API_TOKEN,'content-type':'application/json'},body:JSON.stringify({sql,params:params||[]})});const j=await r.json().catch(()=>null);if(!r.ok||!j||!j.success)throw new Error('D1 HTTP '+r.status+' '+JSON.stringify(j&&j.errors||'').slice(0,200));return (j.result&&j.result[0]&&j.result[0].results)||[]}
async function sbSyncDown(dir){try{let all=[];if(USE_D1){let off=0;while(true){const rows=await d1Query("SELECT name,data FROM wa_auth WHERE name NOT LIKE 'verify:%' ORDER BY name LIMIT 1000 OFFSET ?",[off]);if(!rows.length)break;all=all.concat(rows);if(rows.length<1000)break;off+=1000}}else if(SB_KEY){let off=0;while(true){const r=await fetch(SB_URL+'/rest/v1/wa_auth?select=name,data&order=name&limit=1000&offset='+off+'&name=not.like.'+encodeURIComponent('verify:%'),{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});const rows=await r.json();if(!Array.isArray(rows)||!rows.length)break;all=all.concat(rows);if(rows.length<1000)break;off+=1000}}else return;if(all.length){fs.mkdirSync(dir,{recursive:true});let n=0;for(const row of all){const name=String(row.name||'');if(!name||name.startsWith('verify:')||name.includes('/')||name.includes('\\')||name.includes('..'))continue;const data=String(row.data||'');fs.writeFileSync(path.join(dir,name),data);authHashes.set(name,hashData(data));n++}console.log('AUTH DOWN',n,USE_D1?'(D1)':'(Supabase)')}}catch(e){console.log('AUTH DOWN ERR',e.message)}}
async function sbSyncUp(dir){if(!fs.existsSync(dir))return;try{const changed=[];for(const f of fs.readdirSync(dir)){const full=path.join(dir,f);if(!fs.statSync(full).isFile())continue;const data=fs.readFileSync(full,'utf8');const h=hashData(data);if(authHashes.get(f)!==h)changed.push({name:f,data,h})}if(!changed.length)return;if(USE_D1){for(let i=0;i<changed.length;i+=25){const chunk=changed.slice(i,i+25);await d1Query('INSERT INTO wa_auth(name,data,updated_at) VALUES '+chunk.map(()=>"(?,?,datetime('now'))").join(',')+' ON CONFLICT(name) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at',chunk.flatMap(c=>[c.name,c.data]))}}else if(SB_KEY){const r=await fetch(SB_URL+'/rest/v1/wa_auth',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'content-type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(changed.map(c=>({name:c.name,data:c.data})))});if(!r.ok)throw new Error('Supabase upload HTTP '+r.status)}else return;for(const c of changed)authHashes.set(c.name,c.h);console.log('AUTH UP OK',changed.length,'changed',USE_D1?'(D1)':'(Supabase)')}catch(e){console.log('AUTH UP ERR',e.message)}}
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,fetchLatestBaileysVersion}=require('@whiskeysockets/baileys');
const app=express();let qrData='',status='starting',pairCode='',botOn=true;
const OWNER='8801865185165@s.whatsapp.net';
const SOCIAL='AhyMart er sob social link:\n🌐 Website: https://ahymart.com\n📘 Facebook Page: https://www.facebook.com/profile.php?id=61597784124546\n📸 Instagram: https://www.instagram.com/ahymartbd/\n🎵 TikTok: https://www.tiktok.com/@ahymartbd\n▶️ YouTube: https://www.youtube.com/@AhyMartBD\n✈️ Telegram: https://t.me/ahymartbd\n📌 Pinterest: https://www.pinterest.com/ahymartbd/';
let PRODUCTS=[];async function loadProducts(){try{const r=await fetch('https://ahymart.com/products.json');const j=await r.json();PRODUCTS=j.products.map(p=>({id:p.id,n:p.name,p:p.price,k:p.keys}))}catch(e){}}loadProducts();setInterval(loadProducts,3600000);
function findProduct(t){t=t.toLowerCase();return PRODUCTS.find(x=>x.k.some(k=>t.includes(k)))}
app.get('/',async(req,res)=>{if(status==='open')return res.send('<h1>AhyMart WhatsApp Bot Connected</h1><p>Bot '+(botOn?'ON':'OFF')+'</p>');if(pairCode)return res.send(`<h1>Pairing Code: ${pairCode}</h1><p>WhatsApp > Linked Devices > Link with phone number instead</p><script>setTimeout(()=>location.reload(),15000)</script>`);if(qrData){const img=await QRCode.toDataURL(qrData);return res.send(`<h1>WhatsApp QR Scan Koro</h1><img src="${img}" width="350"><p>WhatsApp > Linked Devices > Link a Device</p><script>setTimeout(()=>location.reload(),10000)</script>`)}res.send('<h1>QR asche...</h1><script>setTimeout(()=>location.reload(),3000)</script>')});
let globalSock=null;
app.use(express.json());
app.post('/receipt',async(req,res)=>{
 try{const {whatsapp,reference,amount,verified}=req.body||{};
  if(!globalSock||!whatsapp)return res.json({ok:false});
  const jid='880'+String(whatsapp).replace(/\D/g,'').replace(/^880/,'').replace(/^0/,'')+'@s.whatsapp.net';
  const card='🧾 AhyMart Payment Receipt\n━━━━━━━━━━━━━━\nরেফারেন্স: '+reference+'\nপরিমাণ: ৳'+amount+'\nঅবস্থা: '+(verified?'✅ Verified':'⏳ Verification Pending')+'\n━━━━━━━━━━━━━━\nhttps://ahymart.com';
  const text=verified?('আলহামদুলিল্লাহ! আপনার AhyMart অর্ডার ও পেমেন্ট verified হয়েছে ✅\n\n'+card+'\n\nশীঘ্রই ডেলিভারি পেয়ে যাবেন ইনশাআল্লাহ। ধন্যবাদ AhyMart-এ কেনাকাটার জন্য!'):
   ('আপনার AhyMart-এ অর্ডার ও Payment সফল হয়েছে, তবে পেমেন্ট এখনো verified হয়নি।\n\n'+card+'\n\nখুব জলদি আমাদের অটো সিস্টেম অথবা অ্যাডমিন প্যানেল দ্বারা পেমেন্ট verified হলে আরেকটি Money + Order Confirmation Receipt পাঠিয়ে দেওয়া হবে।');
  await globalSock.sendMessage(jid,{text});
  res.json({ok:true});
 }catch(e){res.json({ok:false,error:e.message})}
});
app.listen(process.env.PORT||3000);
setInterval(()=>{fetch('https://ahymart-whatsapp-bot.onrender.com/').catch(()=>{})},10000);
const queues=new Map();const histories=new Map();const interested=new Map();const pendingReport=new Set();let knownIds=new Set([11,12,13,14,15,16,17,18,19,20,21,22]);
function enqueue(jid,fn){const prev=queues.get(jid)||Promise.resolve();const next=prev.then(fn).catch(e=>console.log('QUEUE ERR',e.message));queues.set(jid,next);return next}
async function reply(sock,jid,text,senderNum){
 const low=text.toLowerCase();
 let hist=histories.get(jid);
 if(!hist){hist=[];try{let rows;if(USE_D1){rows=await d1Query('SELECT role,message FROM aira_memory WHERE chat_id=? ORDER BY id DESC LIMIT 20',[jid])}else{const r=await fetch(SB_URL+'/rest/v1/aira_memory?chat_id=eq.'+encodeURIComponent(jid)+'&order=created_at.desc&limit=20',{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});rows=await r.json()}if(Array.isArray(rows))hist=rows.reverse().map(x=>({role:x.role,text:x.message}))}catch(e){}}
 hist.push({role:'user',text});while(hist.length>20)hist.shift();histories.set(jid,hist);
 const saveMem=(role,message)=>{try{if(USE_D1){d1Query('INSERT INTO aira_memory(chat_id,phone,role,message,created_at) VALUES (?,?,?,?,datetime(\'now\'))',[jid,senderNum||'',role,message]).catch(()=>{})}else{fetch(SB_URL+'/rest/v1/aira_memory',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'content-type':'application/json'},body:JSON.stringify({chat_id:jid,phone:senderNum||'',role,message})}).catch(()=>{})}}catch(e){}};
 saveMem('user',text);
 const lastProd=[...hist].reverse().map(h=>findProduct(h.text)).find(Boolean);
 if(/social|facebook|instagram|tiktok|youtube|telegram|pinterest|link dao|page link/.test(low)){await sock.sendMessage(jid,{text:SOCIAL});return}
 const prod=findProduct(text)||lastProd;if(prod)interested.set(jid,prod.n);
 const wantsMedia=/photo|pic|chobi|ছবি|video|ভিডিও|image/.test(low);
 if(prod&&wantsMedia){
  try{await sock.sendMessage(jid,{image:{url:'https://ahymart.com/assets/products/'+prod.img},caption:prod.n+' — ৳'+prod.p+'\n🛒 Order: https://ahymart.com/#product-'+prod.id+'\n🚚 ডেলিভারি ঢাকায় ৳৭০, বাইরে ৳১২০ অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে দিবেন।'});return}catch(e){console.log('IMG ERR',e.message)}
 }
 if(/^(hi|hello|hey|assalamu|আসসালামু|হাই|হ্যালো)/.test(low)){await sock.sendMessage(jid,{text:'আসসালামু আলাইকুম! আমি আইরা, AhyMart-এর সেলসম্যান। কোন প্রোডাক্ট লাগবে বলুন, দাম আর বিস্তারিত বলে দিচ্ছি। সব প্রোডাক্ট: https://ahymart.com'});return}
 const _send=sock.sendMessage.bind(sock);sock={...sock,sendMessage:async(j,m)=>{if(j===jid&&m.text)saveMem('model',m.text);return _send(j,m)}};
 const ADMIN='8801821530064@s.whatsapp.net';
 if(pendingReport.has(jid)){
  pendingReport.delete(jid);
  try{await sock.sendMessage(ADMIN,{text:'📩 AhyMart রিপোর্ট/অভিযোগ\nনম্বর: +'+(senderNum||jid.split('@')[0])+'\nমেসেজ: '+text})}catch(e){}
  await sock.sendMessage(jid,{text:'ধন্যবাদ জানানোর জন্য। আপনার রিপোর্টটি অ্যাডমিন টিমের কাছে পাঠিয়ে দেওয়া হলো, তারা দেখে ব্যবস্থা নিবেন। আর কিছু লাগলে বলুন, আমি আইরা আছি।'});return;
 }
 if(/অভিযোগ|রিপোর্ট|complain|report|সাজেশন|suggestion|পরামর্শ/.test(low)){
  if(text.trim().length<25){pendingReport.add(jid);await sock.sendMessage(jid,{text:'জি, বলুন তো কী রিপোর্ট আছে? বিস্তারিত লিখে পাঠান, আমি অ্যাডমিন টিমের কাছে পৌঁছে দিচ্ছি।'});return}
  try{await sock.sendMessage(ADMIN,{text:'📩 AhyMart রিপোর্ট/অভিযোগ\nনম্বর: +'+(senderNum||jid.split('@')[0])+'\nমেসেজ: '+text})}catch(e){}
  await sock.sendMessage(jid,{text:'ধন্যবাদ জানানোর জন্য। আপনার রিপোর্টটি অ্যাডমিন টিমের কাছে পাঠিয়ে দেওয়া হলো, তারা দেখে ব্যবস্থা নিবেন।'});return;
 }
 if(/রাজনীতি|নির্বাচন|সরকার|দল|ধর্ম|ইসলাম|হিন্দু|খ্রিস্টান|নামাজ|মসজিদ|মন্দির|গালি|শালা|বোকা/.test(low)){
  await sock.sendMessage(jid,{text:'আমি আইরা, AhyMart-এর সেলসম্যান — আমি শুধু আমাদের প্রোডাক্ট আর অর্ডার নিয়ে সাহায্য করতে পারি। কোন প্রোডাক্ট লাগবে বলুন, দাম বলে দিচ্ছি। https://ahymart.com'});return;
 }
 if(/অর্ডার করব|কিনব|নিবো|order korbo|kinbo/.test(low)){
  await sock.sendMessage(jid,{text:prod?('খুব ভালো সিদ্ধান্ত! '+prod.n+' ৳'+prod.p+' অর্ডার করতে এখানে যান: https://ahymart.com/#product-'+prod.id+' — নাম, মোবাইল, ঠিকানা দিয়ে অর্ডার করুন, ডেলিভারি চার্জ বিকাশ/নগদ/রকেটে অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে।'):'অর্ডার করতে https://ahymart.com এ গিয়ে পছন্দের প্রোডাক্টে ক্লিক করুন, নাম-মোবাইল-ঠিকানা দিয়ে অর্ডার করুন। ডেলিভারি চার্জ অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে।'});return;
 }
 if(/কতদিন|কবে পাব|delivery time|ডেলিভারি কবে/.test(low)){await sock.sendMessage(jid,{text:'ঢাকায় সাধারণত ১-২ দিন, ঢাকার বাইরে ২-৪ দিনে ডেলিভারি পেয়ে যাবেন ইনশাআল্লাহ। অর্ডার: https://ahymart.com'});return}
 if(/পেমেন্ট|বিকাশ|নগদ|রকেট|payment|bkash/.test(low)){await sock.sendMessage(jid,{text:'পেমেন্ট বিকাশ, নগদ, রকেটে করা যাবে। ক্যাশ অন ডেলিভারিতে শুধু ডেলিভারি চার্জ (ঢাকা ৳৭০, বাইরে ৳১২০) অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে দিবেন।'});return}
 if(/রিটার্ন|ফেরত|return|refund|টাকা ফেরত/.test(low)){await sock.sendMessage(jid,{text:'প্রোডাক্টে সমস্যা থাকলে ডেলিভারির সময় চেক করে জানাবেন, আমরা বদলে দেওয়ার ব্যবস্থা করবো। বিস্তারিত ওয়েবসাইটে: https://ahymart.com'});return}
 if(/দোকান কোথায়|ঠিকানা|location|কোথায় আপনারা/.test(low)){await sock.sendMessage(jid,{text:'আমরা রাজশাহী থেকে সারাদেশে অনলাইনে ডেলিভারি দিই। অর্ডার করুন: https://ahymart.com'});return}
 if(/মানুষ|এজেন্ট|মালিক|human|agent/.test(low)){
  try{await sock.sendMessage(ADMIN,{text:'📩 Customer মানুষের সাথে কথা বলতে চায়\nনম্বর: +'+(senderNum||jid.split('@')[0])+'\nমেসেজ: '+text})}catch(e){}
  await sock.sendMessage(jid,{text:'আপনার মেসেজ অ্যাডমিন টিমের কাছে পাঠিয়ে দিলাম, তারা যোগাযোগ করবেন। ততক্ষণে প্রোডাক্ট নিয়ে কিছু জানতে চাইলে আমাকে বলুন।'});return;
 }
 if(/সবথেকে ভালো|সবচেয়ে ভালো|best|কোনটা ভালো|সাজেস্ট|suggest/.test(low)){await sock.sendMessage(jid,{text:'আমাদের সবচেয়ে বেশি চলা প্রোডাক্টগুলো হলো — B72 Earbuds ৳১৬৯০, Mini Room Clothes Dryer ৳১৬৯০ আর Kemei Grooming Kit ৳১০৯০। সবই ১০০% অথেনটিক। কোনটা লাগবে বলুন, ছবি পাঠিয়ে দিচ্ছি। সব প্রোডাক্ট: https://ahymart.com'});return}
 const negotiates=/kom|কম|discount|ছাড়|dam kom|price kom|aro kom|শেষ দাম|last price/.test(low);
 if(negotiates){
  const pn=prod?prod.n+' ৳'+prod.p:'amader product';
  await sock.sendMessage(jid,{text:'ভাইয়া/আপু, বুঝতে পারছি দাম নিয়ে ভাবছেন। '+pn+' — এই দামের চেয়ে কম দামে অন্য জায়গায় ডুপ্লিকেট প্রোডাক্ট বিক্রি হয়, কিন্তু আমরা AhyMart-এ ১০০% অথেনটিক প্রোডাক্টই বিক্রি করি, তাই দামটা এমন। লগইন করে অর্ডার করলে ওয়েবসাইটে ডিসকাউন্টও পাবেন। অর্ডার: https://ahymart.com'+(prod?'/#product-'+prod.id:'')+' ডেলিভারি ঢাকায় ৳৭০, বাইরে ৳১২০ অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে দিবেন।'});
  return;
 }
 if(prod&&/চুল কাটা|chul kata|দাড়ি|dari|grooming|clipper/.test(low)){
  await sock.sendMessage(jid,{text:'জি, বুঝলাম — চুল কাটা / দাড়ি কাটা মেশিন মানে গ্রুমিং কিটই খুঁজছেন। আমাদের কাছে '+prod.n+' আছে, দাম ৳'+prod.p+', ১০০% অথেনটিক। চুল, দাড়ি, নাকের লোম সব কাজই হবে। অর্ডার: https://ahymart.com/#product-'+prod.id+' ডেলিভারি ঢাকায় ৳৭০, বাইরে ৳১২০ অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে দিবেন।'});
  try{await sock.sendMessage(jid,{image:{url:'https://ahymart.com/assets/products/'+prod.img},caption:prod.n+' — ৳'+prod.p})}catch(e){}
  return;
 }
 let answer='';
 try{
  const r=await fetch('https://ahymart.com/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:text,history:hist.slice(0,-1)})});
  const d=await r.json();answer=(d.reply||d.answer||'').replace(/<[^>]+>/g,'').trim();
 }catch(e){console.log('CHAT ERR',e.message)}
 if(!answer||/fallback/i.test(answer)){
  if(prod)answer='Ami Aira, AhyMart er salesman. '+prod.n+' er dam ৳'+prod.p+'. Order: https://ahymart.com/#product-'+prod.id+' ডেলিভারি ঢাকায় ৳৭০, বাইরে ৳১২০ অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে দিবেন।';
  else if(/dam|price|product|order|delivery|কিন|দাম/.test(low))answer='আমি আইরা, AhyMart-এর সেলসম্যান। আমাদের প্রোডাক্ট: Earbuds ৳১৬৯০, Neckband ৳৯৯০, Dryer ৳১৬৯০, Baby Suit ৳৭৯০, Camera ৳৮৯০, Razor ৳৮৫০, Massage Comb ৳১৭৯০, Serum ৳৬৯০, Scalp Comb ৳৫৯০, Kemei Kit ৳১০৯০, Straightener ৳৮৫০। অর্ডার: https://ahymart.com';
  else answer='আমি আইরা, AhyMart-এর সেলসম্যান। আমি শুধু আমাদের প্রোডাক্ট, দাম আর অর্ডার নিয়ে সাহায্য করতে পারি। কোন প্রোডাক্ট লাগবে বলুন, ছবিসহ দাম বলে দিচ্ছি। https://ahymart.com';
 }
 // kokhono nijeke AI bolbe na
 answer=answer.replace(/\bAI\b/g,'auto bot').replace(/artificial intelligence/gi,'auto bot');
 await sock.sendMessage(jid,{text:answer});
 if(prod&&!wantsMedia&&/dam|price|koto|দাম/.test(low)){
  try{await sock.sendMessage(jid,{image:{url:'https://ahymart.com/assets/products/'+prod.img},caption:prod.n+' — ৳'+prod.p})}catch(e){}
 }
}
async function start(){
 await sbSyncDown(__dirname+'/auth');
 const {state,saveCreds}=await useMultiFileAuthState(__dirname+'/auth');
 setInterval(()=>sbSyncUp(__dirname+'/auth'),30000);
 const {version}=await fetchLatestBaileysVersion();
 const sock=makeWASocket({auth:state,version,browser:['Ubuntu','Chrome','20.0.04']});
 sock.ev.on('creds.update',async()=>{await saveCreds();sbSyncUp(__dirname+'/auth')});
 if(!state.creds.registered){setTimeout(async()=>{try{pairCode=await sock.requestPairingCode('8801865185165');console.log('PAIR',pairCode)}catch(e){console.log('PAIR ERR',e.message)}},3000)}
 globalSock=sock;sock.ev.on('connection.update',u=>{if(u.qr)qrData=u.qr;if(u.connection==='open'){status='open';qrData='';pairCode='';console.log('OPEN botOn='+botOn)}if(u.connection==='close'){status='close';if(u.lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)setTimeout(start,3000)}});
 setInterval(async()=>{try{const r=await fetch('https://ahymart.com/sitemap.xml');const x=await r.text();const ids=[...x.matchAll(/product-(\d+)/g)].map(m=>+m[1]);for(const id of ids){if(!knownIds.has(id)){knownIds.add(id);for(const [j,pn] of interested){try{await sock.sendMessage(j,{text:'আসসালামু আলাইকুম! আপনি আগে '+pn+' খুঁজেছিলেন — AhyMart-এ নতুন প্রোডাক্ট এসেছে, দেখুন: https://ahymart.com/#product-'+id})}catch(e){}}}}}catch(e){}},6*60*60*1000);
 sock.ev.on('call',async calls=>{for(const c of calls){if(c.status==='offer'){try{await sock.rejectCall(c.id,c.from)}catch(e){} if(botOn)enqueue(c.from,async()=>{await sock.sendMessage(c.from,{text:'আমি আইরা, AhyMart-এর সেলসম্যান। দুঃখিত, আমি কলে কথা বলতে পারি না। মেসেজে লিখুন, এখানেই উত্তর দিবো। প্রোডাক্ট/অর্ডার: https://ahymart.com'})})}}});
 sock.ev.on('messages.upsert',async({messages})=>{
  for(const m of messages){
   if(!m.message)continue;
   const jid=m.key.remoteJid;if(!jid||jid.endsWith('@g.us')||jid==='status@broadcast')continue;
   const text=(m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||m.message.videoMessage?.caption||'').trim();
   if(m.key.fromMe){
    const cmd=text.toLowerCase();
    if(cmd==='on'||cmd==='off'){botOn=(cmd==='on');console.log('BOT',cmd);try{await sock.sendMessage(OWNER,{text:'AhyMart Bot '+(botOn?'ON ✅ এখন customer-কে reply দিবো':'OFF 🔇 এখন চুপ থাকবো')})}catch(e){}}
    continue;
   }
   if(!botOn)continue;
   if(!text){enqueue(jid,async()=>{await sock.sendMessage(jid,{text:'আমি আইরা, AhyMart-এর সেলসম্যান। কোন প্রোডাক্ট লাগবে লিখে বলুন, দাম আর বিস্তারিত বলে দিচ্ছি। https://ahymart.com'})});continue}
   console.log('MSG',jid,text);
   const senderNum=((m.key.remoteJidAlt||m.key.participantAlt||'').split('@')[0])||jid.split('@')[0];enqueue(jid,()=>reply(sock,jid,text,senderNum));
  }
 });
}
start().catch(e=>console.log('START ERR',e.message));
