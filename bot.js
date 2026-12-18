const express=require('express');const QRCode=require('qrcode');const fs=require('fs');const path=require('path');
const SB_URL=process.env.SUPABASE_URL||'https://fungoqxjvmcpfqokqgaa.supabase.co';const SB_KEY=process.env.SUPABASE_SERVICE_KEY||'';
async function sbSyncDown(dir){if(!SB_KEY)return;try{const r=await fetch(SB_URL+'/rest/v1/wa_auth?select=name,data',{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});const rows=await r.json();if(Array.isArray(rows)&&rows.length){fs.mkdirSync(dir,{recursive:true});for(const row of rows)fs.writeFileSync(path.join(dir,row.name),row.data);console.log('AUTH DOWN',rows.length)}}catch(e){console.log('AUTH DOWN ERR',e.message)}}
async function sbSyncUp(dir){if(!SB_KEY||!fs.existsSync(dir))return;try{for(const f of fs.readdirSync(dir)){const data=fs.readFileSync(path.join(dir,f),'utf8');await fetch(SB_URL+'/rest/v1/wa_auth',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'content-type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({name:f,data})})}console.log('AUTH UP OK')}catch(e){console.log('AUTH UP ERR',e.message)}}
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,fetchLatestBaileysVersion}=require('@whiskeysockets/baileys');
const app=express();let qrData='',status='starting',pairCode='',botOn=true;
const OWNER='8801865185165@s.whatsapp.net';
const SOCIAL='AhyMart er sob social link:\n🌐 Website: https://ahymart.com\n📘 Facebook Page: https://www.facebook.com/profile.php?id=61597784124546\n📸 Instagram: https://www.instagram.com/ahymartbd/\n🎵 TikTok: https://www.tiktok.com/@ahymartbd\n▶️ YouTube: https://www.youtube.com/@AhyMartBD\n✈️ Telegram: https://t.me/ahymartbd\n📌 Pinterest: https://www.pinterest.com/ahymartbd/';
const PRODUCTS=[
 {k:['earbud','ইয়ারবাড','b72'],n:'B72 Wireless Earbuds (3 Pair)',p:1690,id:11,img:'earbuds-b72.webp'},
 {k:['neckband','নেকব্যান্ড'],n:'FRB N-26 Wireless Neckband',p:990,id:12,img:'neckband.webp'},
 {k:['dryer','ড্রায়ার','kapor'],n:'Portable Electric Clothes Dryer',p:1690,id:13,img:'clothes-dryer.webp'},
 {k:['heater','হিটার','room heater'],n:'Mini Room Heater',p:1190,id:14,img:'room-heater.webp'},
 {k:['baby','বেবি','suit'],n:'Baby Winter Suit',p:790,id:15,img:'baby-winter-suit.webp'},
 {k:['camera','ক্যামেরা','ip camera','a9'],n:'A9 IP Camera WiFi',p:890,id:16,img:'ip-camera-a9.webp'},
 {k:['razor','রেজার','trimmer','দাড়ি','dari','shaver','শেভ'],n:'Electric Razor Trimmer',p:850,id:17,img:'razor.webp'},
 {k:['massage comb','ম্যাসাজ'],n:'Electric Massage Comb',p:1790,id:18,img:'massage-comb.webp'},
 {k:['serum','সিরাম','teeth','hismile'],n:'Hismile V34 Teeth Serum',p:690,id:19,img:'hismile-serum.webp'},
 {k:['scalp','স্ক্যাল্প'],n:'Scalp Applicator Comb',p:590,id:20,img:'scalp-comb.webp'},
 {k:['kemei','grooming','কেমেই','চুল কাটা','chul kata','hair cut','clipper','ক্লিপার','চুল ছাঁটা','গ্রুমিং'],n:'Kemei KM-6330 Grooming Kit',p:1090,id:21,img:'kemei-grooming.webp'},
 {k:['straightener','স্ট্রেইটনার'],n:'Hair Straightener Comb',p:850,id:22,img:'hair-straightener-comb.webp'}];
function findProduct(t){t=t.toLowerCase();return PRODUCTS.find(x=>x.k.some(k=>t.includes(k)))}
app.get('/',async(req,res)=>{if(status==='open')return res.send('<h1>AhyMart WhatsApp Bot Connected</h1><p>Bot '+(botOn?'ON':'OFF')+'</p>');if(pairCode)return res.send(`<h1>Pairing Code: ${pairCode}</h1><p>WhatsApp > Linked Devices > Link with phone number instead</p><script>setTimeout(()=>location.reload(),15000)</script>`);if(qrData){const img=await QRCode.toDataURL(qrData);return res.send(`<h1>WhatsApp QR Scan Koro</h1><img src="${img}" width="350"><p>WhatsApp > Linked Devices > Link a Device</p><script>setTimeout(()=>location.reload(),10000)</script>`)}res.send('<h1>QR asche...</h1><script>setTimeout(()=>location.reload(),3000)</script>')});
app.listen(process.env.PORT||3000);
setInterval(()=>{fetch('https://ahymart-whatsapp-bot.onrender.com/').catch(()=>{})},10000);
const queues=new Map();const histories=new Map();const interested=new Map();const pendingReport=new Set();let knownIds=new Set([11,12,13,14,15,16,17,18,19,20,21,22]);
function enqueue(jid,fn){const prev=queues.get(jid)||Promise.resolve();const next=prev.then(fn).catch(e=>console.log('QUEUE ERR',e.message));queues.set(jid,next);return next}
async function reply(sock,jid,text,senderNum){
 const low=text.toLowerCase();
 let hist=histories.get(jid);
 if(!hist){hist=[];try{const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/aira_memory?chat_id=eq.'+encodeURIComponent(jid)+'&order=created_at.desc&limit=20',{headers:{apikey:process.env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_KEY}});const rows=await r.json();if(Array.isArray(rows))hist=rows.reverse().map(x=>({role:x.role,text:x.message}))}catch(e){}}
 hist.push({role:'user',text});while(hist.length>20)hist.shift();histories.set(jid,hist);
 const saveMem=(role,message)=>{try{fetch(process.env.SUPABASE_URL+'/rest/v1/aira_memory',{method:'POST',headers:{apikey:process.env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_KEY,'content-type':'application/json'},body:JSON.stringify({chat_id:jid,phone:senderNum||'',role,message})}).catch(()=>{})}catch(e){}};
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
 if(/^(ও+|আচ্ছা|হুম+|হ্যাঁ|হ্যা|ok|okay|ঠিক আছে|ধন্যবাদ|thanks|thank you|👍|❤️|😊|🙂|ভালো|বুঝলাম)[\s!.😊👍❤️]*$/i.test(text.trim())){
  await sock.sendMessage(jid,{text:prod?('জি, '+prod.n+' নিতে চাইলে এখান থেকে অর্ডার করুন: https://ahymart.com/#product-'+prod.id+' — ডেলিভারি চার্জ অগ্রিম, প্রোডাক্টের দাম ডেলিভারিতে। আর কোনো প্রোডাক্ট দেখবেন?'):'জি, ধন্যবাদ। আর কোনো প্রোডাক্ট লাগলে বলুন, আমি আইরা সাহায্য করছি। সব প্রোডাক্ট: https://ahymart.com'});return;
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
 if(/সবথেকে ভালো|সবচেয়ে ভালো|best|কোনটা ভালো|সাজেস্ট|suggest/.test(low)){await sock.sendMessage(jid,{text:'আমাদের সবচেয়ে বেশি চলা প্রোডাক্টগুলো হলো — B72 Earbuds ৳১৬৯০, Mini Room Heater ৳১১৯০, Clothes Dryer ৳১৬৯০ আর Kemei Grooming Kit ৳১০৯০। সবই ১০০% অথেনটিক। কোনটা লাগবে বলুন, ছবি পাঠিয়ে দিচ্ছি। সব প্রোডাক্ট: https://ahymart.com'});return}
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
  else if(/dam|price|product|order|delivery|কিন|দাম/.test(low))answer='আমি আইরা, AhyMart-এর সেলসম্যান। আমাদের প্রোডাক্ট: Earbuds ৳১৬৯০, Neckband ৳৯৯০, Dryer ৳১৬৯০, Heater ৳১১৯০, Baby Suit ৳৭৯০, Camera ৳৮৯০, Razor ৳৮৫০, Massage Comb ৳১৭৯০, Serum ৳৬৯০, Scalp Comb ৳৫৯০, Kemei Kit ৳১০৯০, Straightener ৳৮৫০। অর্ডার: https://ahymart.com';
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
 sock.ev.on('connection.update',u=>{if(u.qr)qrData=u.qr;if(u.connection==='open'){status='open';qrData='';pairCode='';console.log('OPEN botOn='+botOn)}if(u.connection==='close'){status='close';if(u.lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)setTimeout(start,3000)}});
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
