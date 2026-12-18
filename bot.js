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
const queues=new Map();const histories=new Map();
function enqueue(jid,fn){const prev=queues.get(jid)||Promise.resolve();const next=prev.then(fn).catch(e=>console.log('QUEUE ERR',e.message));queues.set(jid,next);return next}
async function reply(sock,jid,text){
 const low=text.toLowerCase();
 const hist=histories.get(jid)||[];hist.push({role:'user',text});while(hist.length>12)hist.shift();histories.set(jid,hist);
 const lastProd=[...hist].reverse().map(h=>findProduct(h.text)).find(Boolean);
 if(/social|facebook|instagram|tiktok|youtube|telegram|pinterest|link dao|page link/.test(low)){await sock.sendMessage(jid,{text:SOCIAL});return}
 const prod=findProduct(text)||lastProd;
 const wantsMedia=/photo|pic|chobi|ছবি|video|ভিডিও|image/.test(low);
 if(prod&&wantsMedia){
  try{await sock.sendMessage(jid,{image:{url:'https://ahymart.com/assets/products/'+prod.img},caption:prod.n+' — ৳'+prod.p+'\n🛒 Order: https://ahymart.com/#product-'+prod.id+'\n🚚 Delivery Dhaka ৳70, bairer ৳120 advance, product er dam delivery te.'});return}catch(e){console.log('IMG ERR',e.message)}
 }
 if(/^(hi|hello|hey|assalamu|আসসালামু|হাই|হ্যালো)/.test(low)){await sock.sendMessage(jid,{text:'Assalamu alaikum! Ami Aira, AhyMart er salesman. Ki product lagbe bolun, ami dam ar details diye dicchi. Sob product: https://ahymart.com'});return}
 const negotiates=/kom|কম|discount|ছাড়|dam kom|price kom|aro kom|শেষ দাম|last price/.test(low);
 if(negotiates){
  const pn=prod?prod.n+' ৳'+prod.p:'amader product';
  await sock.sendMessage(jid,{text:'Bhaiya/Apu, bujhte parchi dam niye vabchen. '+pn+' — ei damer cheye kom dame onno jaygay duplicate product bikri hoy, kintu amra AhyMart-e 100% authentic product-i bikri kori, tai damta emon. Login kore order korle website-e discount-o paben. Order: https://ahymart.com'+(prod?'/#product-'+prod.id:'')+' Delivery Dhaka ৳70, bairer ৳120 advance, product er dam delivery te.'});
  return;
 }
 if(prod&&/চুল কাটা|chul kata|দাড়ি|dari|grooming|clipper/.test(low)){
  await sock.sendMessage(jid,{text:'Ji, bujhlam — chul kata / dari kata machine mane grooming kit-i khujchen. Amader kache '+prod.n+' ache, dam ৳'+prod.p+', 100% authentic. Chul, dari, nose hair sob kaj-i hobe. Order: https://ahymart.com/#product-'+prod.id+' Delivery Dhaka ৳70, bairer ৳120 advance, product er dam delivery te diben.'});
  try{await sock.sendMessage(jid,{image:{url:'https://ahymart.com/assets/products/'+prod.img},caption:prod.n+' — ৳'+prod.p})}catch(e){}
  return;
 }
 let answer='';
 try{
  const r=await fetch('https://ahymart.com/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:text,history:hist.slice(0,-1)})});
  const d=await r.json();answer=(d.reply||d.answer||'').replace(/<[^>]+>/g,'').trim();
 }catch(e){console.log('CHAT ERR',e.message)}
 if(!answer||/fallback/i.test(answer)){
  if(prod)answer='Ami Aira, AhyMart er salesman. '+prod.n+' er dam ৳'+prod.p+'. Order: https://ahymart.com/#product-'+prod.id+' Delivery Dhaka ৳70, bairer ৳120 advance, product er dam delivery te diben.';
  else if(/dam|price|product|order|delivery|কিন|দাম/.test(low))answer='Ami Aira, AhyMart er salesman. Amader product: Earbuds ৳1690, Neckband ৳990, Dryer ৳1690, Heater ৳1190, Baby Suit ৳790, Camera ৳890, Razor ৳850, Massage Comb ৳1790, Serum ৳690, Scalp Comb ৳590, Kemei Kit ৳1090, Straightener ৳850. Order: https://ahymart.com Delivery Dhaka ৳70, bairer ৳120 advance.';
  else answer='Ami Aira, AhyMart er salesman. Dukkhoito, ami shudhu AhyMart er product, dam ar order niye help korte pari. Product dekhte https://ahymart.com e jan, ba kon product lagbe bolun.';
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
 sock.ev.on('call',async calls=>{for(const c of calls){if(c.status==='offer'){try{await sock.rejectCall(c.id,c.from)}catch(e){} if(botOn)enqueue(c.from,async()=>{await sock.sendMessage(c.from,{text:'Ami Aira, AhyMart er salesman. Dukkhoito, ami cole kotha bolte pari na. Message e likhun, ami ekhanei reply dibo. Product/order: https://ahymart.com'})})}}});
 sock.ev.on('messages.upsert',async({messages})=>{
  for(const m of messages){
   if(!m.message)continue;
   const jid=m.key.remoteJid;if(!jid||jid.endsWith('@g.us')||jid==='status@broadcast')continue;
   const text=(m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||m.message.videoMessage?.caption||'').trim();
   if(m.key.fromMe){
    const cmd=text.toLowerCase();
    if(cmd==='on'||cmd==='off'){botOn=(cmd==='on');console.log('BOT',cmd);try{await sock.sendMessage(OWNER,{text:'AhyMart Bot '+(botOn?'ON ✅ ekhon customer reply dibo':'OFF 🔇 ekhon chup thakbo')})}catch(e){}}
    continue;
   }
   if(!botOn)continue;
   if(!text){enqueue(jid,async()=>{await sock.sendMessage(jid,{text:'Ami Aira, AhyMart er salesman. Ki product lagbe likhe bolun, ami dam ar details diye dicchi. https://ahymart.com'})});continue}
   console.log('MSG',jid,text);
   enqueue(jid,()=>reply(sock,jid,text));
  }
 });
}
start().catch(e=>console.log('START ERR',e.message));
