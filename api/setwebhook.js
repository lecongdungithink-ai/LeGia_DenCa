// CÔNG CỤ ĐĂNG KÝ WEBHOOK cho bot Zalo (chỉ chạy bằng khóa CRON_SECRET).
//   .../api/setwebhook?s=<khóa>&action=set      đăng ký webhook trỏ về /api/zalo
//   .../api/setwebhook?s=<khóa>&action=info     xem trạng thái hiện tại
//   .../api/setwebhook?s=<khóa>&action=delete   gỡ webhook
module.exports=async(req,res)=>{
 const E=process.env;
 if(!E.CRON_SECRET||req.query.s!==E.CRON_SECRET)return res.status(401).json({loi:'Sai khóa s.'});
 const call=async(m,b)=>{const r=await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/${m}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})});return r.json().catch(()=>({status:r.status}))};
 const a=req.query.action||'info';
 if(a==='set'){
  const sc=E.ZALO_WEBHOOK_SECRET||'';
  if(sc.length<8||sc.length>256)return res.json({loi:'Cần biến ZALO_WEBHOOK_SECRET dài 8–256 ký tự (chỉ chữ và số) trên Vercel, rồi Redeploy.'});
  return res.json(await call('setWebhook',{url:`https://${req.headers['x-forwarded-host']||req.headers.host}/api/zalo`,secret_token:sc}));
 }
 if(a==='delete')return res.json(await call('deleteWebhook'));
 return res.json(await call('getWebhookInfo'));
};
