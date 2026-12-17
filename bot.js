const express=require('express');const QRCode=require('qrcode');
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,fetchLatestBaileysVersion}=require('@whiskeysockets/baileys');
const app=express();let qrData='',status='starting',pairCode='';
app.get('/',async(req,res)=>{if(status==='open')return res.send('<h1>AhyMart WhatsApp Bot Connected</h1>');if(pairCode)return res.send(`<h1>Pairing Code: ${pairCode}</h1><p>WhatsApp > Linked Devices > Link with phone number instead</p>`);if(qrData){const img=await QRCode.toDataURL(qrData);return res.send(`<h1>WhatsApp QR Scan Koro</h1><img src="${img}" width="350"><p>WhatsApp > Linked Devices > Link a Device</p><script>setTimeout(()=>location.reload(),10000)</script>`)}res.send('<h1>QR asche...</h1><script>setTimeout(()=>location.reload(),3000)</script>')});
app.listen(process.env.PORT||3000);
setInterval(()=>{fetch('https://ahymart-whatsapp-bot.onrender.com/').catch(()=>{})},10000); // auto ping
async function start(){
 const {state,saveCreds}=await useMultiFileAuthState(__dirname+'/auth');
 const {version}=await fetchLatestBaileysVersion();const sock=makeWASocket({auth:state,version,browser:['Ubuntu','Chrome','20.0.04']});
 sock.ev.on('creds.update',saveCreds);if(!state.creds.registered){setTimeout(async()=>{try{pairCode=await sock.requestPairingCode('8801865185165')}catch(e){console.log('ERR',e.message)}},3000)}
 sock.ev.on('connection.update',u=>{if(u.qr)qrData=u.qr;if(u.connection==='open'){status='open';qrData=''}if(u.connection==='close'&&u.lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)setTimeout(start,3000)});
 sock.ev.on('messages.upsert',async({messages})=>{for(const m of messages){if(m.key.fromMe||!m.message)continue;const jid=m.key.remoteJid;if(jid.endsWith('@g.us')||jid==='status@broadcast')continue;const text=m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||'';console.log('MSG',jid,text);if(!text)continue;try{const r=await fetch('https://ahymart.com/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:text,history:[]})});const d=await r.json();const reply=d.reply||d.answer||'Ami Aira, AhyMart er salesman. Product, dam, order niye jante chan? https://ahymart.com';console.log('REPLY',reply);if(reply)await sock.sendMessage(jid,{text:reply})}catch(e){console.log('ERR',e.message)}}});
}
start();
