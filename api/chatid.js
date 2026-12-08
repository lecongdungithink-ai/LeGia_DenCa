// CÔNG CỤ TẠM: lấy chat_id của bot Zalo. Dùng xong hãy XÓA file này khỏi repo.
// Gọi: https://<domain>/api/chatid?s=<CRON_SECRET>   (nhắn bot một tin ngay trước khi gọi)
module.exports=async(req,res)=>{
 const E=process.env;
 if(!E.CRON_SECRET||req.query.s!==E.CRON_SECRET)return res.status(401).end();
 const r=await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/getUpdates`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({timeout:3})});
 const j=await r.json().catch(()=>({error:'Không đọc được phản hồi từ Zalo',status:r.status}));
 const found=[],seen={};
 const walk=o=>{if(o&&typeof o==='object'){
  if(o.chat&&o.chat.id&&!seen[o.chat.id]){seen[o.chat.id]=1;found.push({chat_id:o.chat.id,loai:o.chat.chat_type||o.chat.type||'',ten:o.chat.title||o.chat.display_name||(o.from&&o.from.display_name)||'',tin_nhan:o.text||''})}
  Object.values(o).forEach(walk)}};
 walk(j);
 res.json(found.length?{found}:{found,ghi_chu:'Chưa thấy tin nào. Hãy nhắn bot một tin (trong nhóm thì @ tên bot) rồi gọi lại.',phan_hoi_cua_zalo:j});
};
