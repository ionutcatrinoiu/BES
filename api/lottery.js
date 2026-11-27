const crypto=require('crypto');
const {getFirestore,admin}=require('../lib/admin/firebase');
const {readSession,noStore}=require('../lib/admin/auth');
const {sendWithBrevo}=require('../lib/reminder');
const prizes=require('../lib/lottery-prizes');
const COLLECTION='bes_registrations';
const STATE='bes_lottery_2026/main';
const isPresent=x=>x.checkedIn===true||!!x.checkedInAt;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titleCase=v=>String(v||'').trim().toLocaleLowerCase('ro-RO').replace(/(^|[\s\-’'])(\p{L})/gu,(_,sep,ch)=>sep+ch.toLocaleUpperCase('ro-RO'));
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||''));
function voucherEmail(w,prize){
 const name=[w.firstName,w.lastName].filter(Boolean).map(titleCase).join(' ');
 const institution=titleCase(w.institution);
 const partners=[['sd-royal-white.png','Royal Optic'],['emy-mono.png','Emy Optic'],['totalmed-mono.png','Totalmed'],['avvero-mono.png','Avvero'],['rooft-mono.png','ROOFT']];
 const logos=partners.map(([file,brand])=>`<td align="center" valign="middle" style="padding:8px 4px"><img src="https://bes-event.vercel.app/assets/${file}" alt="${brand}" width="86" style="display:block;width:100%;max-width:86px;height:auto;border:0"></td>`).join('');
 const title='Voucher nominal BES 2026 · '+prize.title;
 const html=`<!doctype html><html lang="ro"><head><meta charset="utf-8"></head><body style="margin:0;background:#f1f3f0;font-family:Arial,sans-serif;color:#173036"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:30px 12px"><table role="presentation" width="600" style="width:100%;max-width:600px;background:white;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:35px 35px 20px;background:#0b2930;color:#f4e2b7;border-radius:16px 16px 0 0"><div style="font-size:12px;letter-spacing:3px">BRAND EXPERIENCE SUMMIT · CHIȘINĂU</div><h1 style="color:white;font-size:32px;margin:16px 0 0">Felicitări!</h1><p style="color:#d3e2e2">Ai câștigat un premiu la tombola BES 2026.</p></td></tr><tr><td style="padding:32px 35px"><p style="font-size:12px;color:#71817d;letter-spacing:2px">VOUCHER NOMINAL</p><h2 style="margin:8px 0 22px;font-size:27px">${esc(name)}</h2><p style="margin:-10px 0 22px;color:#60716f;font-size:15px">${esc(institution)}</p><div style="padding:20px;border:1px solid #d9e1dc;border-radius:12px"><p style="font-size:12px;color:#667b79">PREMIUL CÂȘTIGAT</p><p style="font-size:19px;font-weight:bold;line-height:1.4">${esc(prize.detail)}</p><p style="font-size:13px;color:#526e6b">Oferit de ${esc(prize.brand)}</p></div><p style="font-size:12px;color:#71817d;margin:27px 0 5px">CODUL VOUCHERULUI</p><p style="font-size:27px;font-weight:bold;letter-spacing:2px;color:#0d4b52">${esc(w.voucherCode)}</p><p style="font-size:13px;color:#60716f">Cod participant: ${esc(w.participationCode)}</p><p style="font-size:13px;line-height:1.6;color:#60716f">Prezintă acest e-mail organizatorilor pentru revendicarea premiului. Voucherul este nominal și poate fi utilizat o singură dată.</p></td></tr><tr><td style="background:#000000;padding:20px 13px;border-radius:0 0 16px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${logos}</tr></table><p style="text-align:center;color:#bdc9c6;font-size:10px;letter-spacing:1px;margin:12px 0 0">MORE BRANDS. MORE KNOWLEDGE. MORE BUSINESS.</p></td></tr></table></td></tr></table></body></html>`;
 return {subject:title,html,text:`Felicitări, ${name}!\nAi câștigat: ${prize.detail}\nOferit de ${prize.brand}\nVoucher nominal: ${w.voucherCode}\nCod BES: ${w.participationCode}\nPrezintă acest e-mail organizatorilor pentru revendicarea premiului.`};
}
async function deliverVoucher(db,prizeId){
 const prize=prizes.find(p=>p.id===prizeId);if(!prize)throw new Error('INVALID_PRIZE');
 const ref=db.doc(STATE);let claimed;
 await db.runTransaction(async tx=>{
  const snap=await tx.get(ref);const w=snap.data()?.winners?.[prizeId];
  if(!w)throw new Error('WINNER_NOT_FOUND');
  if(!w.confirmedAt)throw new Error('WINNER_NOT_CONFIRMED');
  const state=w.emailStatus?.state||'pending';
  if(state==='sent'||state==='sending'){claimed=null;return}
  // A failed or ambiguous response requires manual review, not automatic duplicate sending.
  if(state==='review'){claimed=null;return}
  claimed=w;
  tx.update(ref,{[`winners.${prizeId}.emailStatus`]:{state:'sending',claimedAt:new Date().toISOString()}});
 });
 if(!claimed)return {state:'not-sent',reason:'ALREADY_PROCESSED_OR_REVIEW'};
 try{
  if(process.env.BES_EMAILS_ENABLED!=='true')throw new Error('EMAIL_DISABLED');
  if(process.env.BES_LOTTERY_LIVE_EMAILS==='true'&&!validEmail(claimed.email))throw new Error('EMAIL_NOT_AVAILABLE');
  const content=voucherEmail(claimed,prize);
  // TEST MODE: never send to a real winner until explicitly enabled in Vercel.
  const testMode=process.env.BES_LOTTERY_LIVE_EMAILS!=='true';
  const recipient=testMode?(process.env.BES_LOTTERY_TEST_RECIPIENT||'ionut.catrinoiu@avvero.ro'):claimed.email;
  if(!validEmail(recipient))throw new Error('INVALID_VOUCHER_RECIPIENT');
  const out=await sendWithBrevo({to:recipient,name:testMode?'Organizator BES':[claimed.firstName,claimed.lastName].join(' '),...content,subject:testMode?'[TEST BES] '+content.subject:content.subject,key:'bes-2026-voucher-'+prizeId+'-'+claimed.registrationId});
  await ref.update({[`winners.${prizeId}.emailStatus`]:{state:'sent',testMode,sentTo:recipient,sentAt:new Date().toISOString(),messageId:out.messageId||null}});
  return {state:'sent'};
 }catch(e){
  console.error('BES voucher delivery',prizeId,e.message);
  await ref.update({[`winners.${prizeId}.emailStatus`]:{state:'review',at:new Date().toISOString(),error:String(e.message||e).slice(0,180)}}).catch(()=>{});
  return {state:'review',reason:String(e.message||e).slice(0,100)};
 }
}
function publicWinner(w){const {email,requestId,registrationId,...safe}=w;return safe}
module.exports=async(req,res)=>{
 noStore(res);
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'METHOD_NOT_ALLOWED'});
 if(!readSession(req))return res.status(401).json({error:'UNAUTHORIZED'});
 try{
  const db=getFirestore(),stateRef=db.doc(STATE);
  if(req.method==='GET'){
   const [ss,rs]=await Promise.all([stateRef.get(),db.collection(COLLECTION).get()]);
   const winners=ss.data()?.winners||{};
   const used=new Set(Object.values(winners).map(x=>x.registrationId));
   const checked=rs.docs.filter(d=>isPresent(d.data()));
   return res.status(200).json({prizes,winners:Object.fromEntries(Object.entries(winners).map(([k,v])=>[k,publicWinner(v)])),checkedIn:checked.length,remaining:checked.filter(d=>!used.has(d.id)).length,totalRegistered:rs.size,maxRegistrationNumber:rs.docs.reduce((m,d)=>Math.max(m,Number(String(d.data().participationCode||'').match(/^BES-(\d+)$/i)?.[1]||0)),0)});
  }
  const requestedPrizeId=String(req.body?.prizeId||'');
  if(req.body?.action==='confirm-winner'){
   if(!prizes.some(p=>p.id===requestedPrizeId))return res.status(400).json({error:'INVALID_PRIZE'});
   let confirmed;
   await db.runTransaction(async tx=>{
    const snap=await tx.get(stateRef),w=snap.data()?.winners?.[requestedPrizeId];
    if(!w)throw new Error('WINNER_NOT_FOUND');
    confirmed=!!w.confirmedAt;
    if(!confirmed)tx.update(stateRef,{[`winners.${requestedPrizeId}.confirmedAt`]:new Date().toISOString()});
   });
   const email=await deliverVoucher(db,requestedPrizeId);
   return res.status(200).json({ok:true,confirmed:true,email});
  }
  if(req.body?.action==='send-voucher'){
   const prizeId=requestedPrizeId;
   if(!prizes.some(p=>p.id===prizeId))return res.status(400).json({error:'INVALID_PRIZE'});
   const status=await deliverVoucher(db,prizeId);
   return res.status(200).json({ok:true,email:status});
  }
  const requestId=String(req.body?.requestId||'');
  if(!/^[a-zA-Z0-9_-]{12,100}$/.test(requestId))return res.status(400).json({error:'INVALID_REQUEST'});
  const rs=await db.collection(COLLECTION).get();
  const candidates=rs.docs.filter(d=>isPresent(d.data())&&/^BES-\d+$/i.test(String(d.data().participationCode||'')));
  if(!candidates.length)return res.status(409).json({error:'NO_ELIGIBLE_PARTICIPANTS'});
  const result=await db.runTransaction(async tx=>{
   const ss=await tx.get(stateRef),winners=ss.data()?.winners||{};
   const unawarded=prizes.filter(p=>!winners[p.id]);
   if(!unawarded.length)return {error:'ALL_PRIZES_AWARDED'};
   const prizeId=requestedPrizeId ? unawarded.find(p=>p.id===requestedPrizeId)?.id : unawarded[crypto.randomInt(unawarded.length)].id;
   if(!prizeId)return {error:'PRIZE_ALREADY_DRAWN'};
   const used=new Set(Object.values(winners).map(w=>w.registrationId));
   const available=candidates.filter(c=>!used.has(c.id));
   if(!available.length)return {error:'NO_ELIGIBLE_PARTICIPANTS'};
   // Read all candidates before writing. The final draw uses only fresh, checked-in records.
   const fresh=await Promise.all(available.map(c=>tx.get(c.ref)));
   const pool=available.filter((c,i)=>fresh[i].exists&&isPresent(fresh[i].data())&&!used.has(c.id));
   if(!pool.length)return {error:'NO_ELIGIBLE_PARTICIPANTS'};
   const i=crypto.randomInt(pool.length),chosen=pool[i],data=fresh[available.findIndex(c=>c.id===chosen.id)].data();
   const winner={registrationId:chosen.id,participationCode:String(data.participationCode),firstName:String(data.firstName||''),lastName:String(data.lastName||''),institution:String(data.opticalStore||data.institution||''),email:String(data.email||''),prizeId,drawnAt:new Date().toISOString(),requestId,voucherCode:'BES-V-'+crypto.randomBytes(6).toString('hex').toUpperCase(),confirmedAt:new Date().toISOString(),emailStatus:{state:'pending'}};
   if(ss.exists)tx.update(stateRef,{[`winners.${prizeId}`]:winner,updatedAt:admin.firestore.FieldValue.serverTimestamp()});
   else tx.set(stateRef,{winners:{[prizeId]:winner},updatedAt:admin.firestore.FieldValue.serverTimestamp()});
   return {winner,prizeId};
  },{maxAttempts:5});
  if(result.error)return res.status(409).json({error:result.error});
  const email=await deliverVoucher(db,result.prizeId);
  const winner={...result.winner,emailStatus:email.state==='sent'?{state:'sent',testMode:process.env.BES_LOTTERY_LIVE_EMAILS!=='true'}:{state:email.state}};
  return res.status(200).json({ok:true,prizeId:result.prizeId,winner:publicWinner(winner),already:!!result.already,email});
 }catch(e){console.error('BES lottery failed',e.message);return res.status(500).json({error:'LOTTERY_FAILED'})}
};
