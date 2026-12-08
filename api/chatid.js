// CÔNG CỤ TẠM: lấy chat_id của bot Zalo. Dùng xong hãy XÓA file này khỏi repo.
// Mở trên trình duyệt: https://<domain>/api/chatid?s=<CRON_SECRET>
// Trang tự chờ tin nhắn: cứ để trang mở rồi nhắn bot trên Zalo (trong nhóm thì @ tên bot).
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pg=(b,wait)=>`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${wait?'<meta http-equiv="refresh" content="1">':''}<body style="font:16px system-ui;padding:16px;max-width:640px;margin:auto">${b}</body>`;
module.exports=async(req,res)=>{
 const E=process.env,sec=E.CRON_SECRET;
 if(!sec||req.query.s!==sec){
  let loi='Sai khóa s trên địa chỉ.';
  if(!sec)loi='Bản triển khai này chưa có biến CRON_SECRET. Hãy kiểm tra Environment Variables (có tích Production) rồi Redeploy.';
  else if(sec.trim()===req.query.s)loi='CRON_SECRET trên Vercel có khoảng trắng hoặc dòng mới thừa ở đầu/cuối. Hãy nhập lại cho sạch rồi Redeploy.';
  return res.status(401).json({loi});
 }
 const t=Math.min(+req.query.t||8,9);
 const r=await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/getUpdates`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({timeout:t})});
 const j=await r.json().catch(()=>({ok:false,description:'Không đọc được phản hồi từ Zalo',error_code:r.status}));
 const found=[],seen={};
 const walk=o=>{if(o&&typeof o==='object'){
  if(o.chat&&o.chat.id&&!seen[o.chat.id]){seen[o.chat.id]=1;found.push({chat_id:o.chat.id,loai:o.chat.chat_type||o.chat.type||'',ten:o.chat.title||o.chat.display_name||(o.from&&o.from.display_name)||'',tin_nhan:o.text||''})}
  Object.values(o).forEach(walk)}};
 walk(j);
 const lamLoi=j&&j.ok===false&&j.error_code!==408;   // 408 = hết thời gian chờ, chưa có tin mới (bình thường)
 if(!(req.headers.accept||'').includes('text/html'))return res.json(found.length?{found}:{found,ghi_chu:lamLoi?'Zalo báo lỗi':'Chưa có tin mới. Hãy nhắn bot một tin rồi gọi lại.',phan_hoi_cua_zalo:j});
 res.setHeader('Content-Type','text/html; charset=utf-8');
 if(found.length)return res.end(pg(`<h2>✅ Đã thấy chat_id</h2>${found.map(f=>`<div style="border:1px solid #ccc;border-radius:10px;padding:12px;margin:10px 0"><div style="font:700 20px monospace;word-break:break-all">${esc(f.chat_id)}</div><div>Loại: ${esc(f.loai)||'?'} · Tên: ${esc(f.ten)||'?'}</div><div style="color:#666">Tin nhắn: ${esc(f.tin_nhan)}</div></div>`).join('')}<p><b>Sao chép chat_id ngay</b> (tải lại trang sẽ không còn hiện). Dán vào biến <code>ZALO_CHAT_ID</code> trên Vercel → Redeploy → xóa file <code>api/chatid.js</code>.</p>`));
 if(lamLoi)return res.end(pg(`<h2>⚠️ Zalo báo lỗi</h2><pre style="white-space:pre-wrap">${esc(JSON.stringify(j,null,1))}</pre><p>Kiểm tra lại <code>ZALO_BOT_TOKEN</code>. Nếu bot đang dùng webhook thì cần xóa webhook trước.</p>`));
 res.end(pg(`<h2>⏳ Đang chờ tin nhắn từ Zalo…</h2><p>Hãy <b>nhắn bot một tin ngay bây giờ</b> (trong nhóm thì @ tên bot). Trang tự làm mới, đừng đóng trang này.</p>`,true));
};
