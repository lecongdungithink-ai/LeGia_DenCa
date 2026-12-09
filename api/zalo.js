// Bot trả lời khi có người hỏi (webhook của Zalo Bot). Ví dụ: "@Bot tháng này có sự kiện gì"
const gp=require('../lib/gp.js');
const seen=new Map();   // chống xử lý trùng khi Zalo gửi lại cùng một tin
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const HELP='Bạn có thể hỏi:\n• "tháng này có sự kiện gì"\n• "tháng sau có sự kiện gì"\n• "tháng 5 có sự kiện gì"';
module.exports=async(req,res)=>{
 const E=process.env;
 if(req.method!=='POST')return res.status(200).json({ok:true});
 if(!E.ZALO_WEBHOOK_SECRET||req.headers['x-bot-api-secret-token']!==E.ZALO_WEBHOOK_SECRET)return res.status(401).json({message:'Unauthorized'});
 try{
  const body=req.body||{},ev=body.result||body,msg=ev.message||{},chat=msg.chat||{},text=msg.text||'';
  if((ev.event_name&&ev.event_name!=='message.text.received')||!chat.id||!text)return res.json({ok:true});
  const key=(ev.event_name||'')+'|'+msg.message_id;
  if(msg.message_id){if(seen.has(key))return res.json({ok:true});seen.set(key,1);if(seen.size>200)seen.delete(seen.keys().next().value)}
  // Chỉ trả lời trong các nhóm/cuộc trò chuyện đã cấu hình ở ZALO_CHAT_ID (tránh lộ dữ liệu gia đình cho người lạ)
  if(!String(E.ZALO_CHAT_ID||'').split(',').map(s=>s.trim()).filter(Boolean).includes(String(chat.id)))return res.json({ok:true});
  const t=norm(text).replace(/@\S+/g,' '),vn=new Date(Date.now()+7*36e5),cy=vn.getUTCFullYear(),cm=vn.getUTCMonth()+1;
  let y=cy,m=cm,hoi=true;const n=/thang\s*(\d{1,2})\b/.exec(t);
  if(n&&+n[1]>=1&&+n[1]<=12){m=+n[1];if(m<cm)y=cy+1}                       // "tháng 5": lần gần nhất sắp tới
  else if(/thang\s*(sau|toi|ke tiep)/.test(t)){m=cm+1;if(m>12){m=1;y=cy+1}}
  else if(!/(thang nay|su kien|lich|gio|sinh nhat|nhac)/.test(t))hoi=false;
  let out=HELP;
  if(hoi){
   const r=await fetch(E.SUPABASE_URL+'/rest/v1/people?select=data',{headers:{apikey:E.SUPABASE_KEY,Authorization:'Bearer '+E.SUPABASE_KEY}});
   const rows=await r.json(),people=(Array.isArray(rows)?rows:[]).map(x=>x.data);
   out=gp.monthText(people,y,m,cy);
   if(!out){const nr=gp.nearest(people,y,m,cy);   // tháng không có sự kiện: chỉ nêu tháng gần nhất, không nêu tên
    out=`Tháng ${m}/${y} không có sự kiện nào.`+(nr?`\nTháng gần nhất có sự kiện là tháng ${nr.m}/${nr.y}.`:'\nChưa có giỗ hoặc sinh nhật nào trong gia phả.')}
  }
  await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat.id,text:out})});
 }catch(e){}
 res.json({ok:true});   // luôn trả 200 để Zalo không gửi lại liên tục
};
