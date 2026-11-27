const crypto=require('crypto');
const {readSession,noStore}=require('../lib/admin/auth');
const {sendWithBrevo}=require('../lib/reminder');
const prizes=require('../lib/lottery-prizes');
const TO='ionut.catrinoiu@avvero.ro';
const esc=v=>String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
module.exports=async(req,res)=>{
 noStore(res);
 if(req.method!=='POST')return res.status(405).json({error:'METHOD_NOT_ALLOWED'});
 if(!readSession(req))return res.status(401).json({error:'UNAUTHORIZED'});
 if(process.env.BES_EMAILS_ENABLED!=='true')return res.status(409).json({error:'EMAIL_DISABLED'});
 const prize=prizes[0];
 const code='BES-TEST-'+crypto.randomBytes(4).toString('hex').toUpperCase();
 const subject='[TEST] Voucher nominal BES 2026 · '+prize.title;
 const html=`<!doctype html><html lang="ro"><head><meta charset="utf-8"></head><body style="margin:0;background:#edf1ef;font-family:Arial,sans-serif;color:#173036"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="600" style="width:100%;max-width:600px;background:white;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:30px;background:#0b2930;color:white"><div style="color:#e6c48d;font-size:12px;letter-spacing:2px">BRAND EXPERIENCE SUMMIT · CHIȘINĂU</div><h1>Voucher demonstrativ</h1><p>Acesta este un test. Nu reprezintă un premiu câștigat.</p></td></tr><tr><td style="padding:30px"><p style="font-size:12px;letter-spacing:2px;color:#71817d">VOUCHER NOMINAL · TEST</p><h2>Ionuț Catrinoiu</h2><p style="font-size:13px;color:#71817d">Avvero</p><p style="font-size:12px;color:#71817d">PREMIUL EXEMPLU</p><p style="font-size:19px;font-weight:bold;line-height:1.4">${esc(prize.detail)}</p><p style="font-size:13px">Oferit de ${esc(prize.brand)}</p><p style="font-size:13px;color:#71817d">COD VOUCHER DEMONSTRATIV</p><p style="font-size:25px;font-weight:bold;color:#0d4b52">${code}</p><p style="color:#a24545;font-weight:bold">TEST. Fără valoare de revendicare.</p></td></tr><tr><td style="padding:18px 30px;background:#edf2f0;color:#58706b;font-size:12px">BES · 28 noiembrie 2026 · Capitoles Park, Chișinău</td></tr></table></td></tr></table></body></html>`;
 try{
  const out=await sendWithBrevo({to:TO,name:'Ionuț Catrinoiu',subject,html,text:`TEST voucher BES 2026\nDestinatar: Ionuț Catrinoiu\nPremiu exemplu: ${prize.detail}\nCod test: ${code}\nAcest voucher nu are valoare de revendicare.`,key:'bes-voucher-test-'+code});
  return res.status(200).json({ok:true,recipient:TO,messageId:out.messageId||null});
 }catch(e){console.error('BES voucher test failed:',e.message);return res.status(502).json({error:'BREVO_TEST_FAILED'})}
};
