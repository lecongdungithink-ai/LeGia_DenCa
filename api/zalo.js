// Bot trả lời khi có người hỏi (webhook của Zalo Bot). Ví dụ: "@Bot tháng này có sự kiện gì"
// Thử không gửi tin vào nhóm: /api/zalo?s=<CRON_SECRET>&q=thang%20nay%20co%20su%20kien%20gi&as=Nguyễn%20Văn%20Minh
const gp=require('../lib/gp.js');
const seen=new Map();   // chống xử lý trùng khi Zalo gửi lại cùng một tin
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const HELP='Bạn có thể hỏi:\n• "tháng này có sự kiện gì"\n• "tháng sau có sự kiện gì"\n• "tháng 5 có sự kiện gì"\nĐể bot xưng hô đúng vai vế, nhắn: "tôi là <họ tên đầy đủ>" (trùng tên thì thêm "sinh <năm>").';
const hd=E=>({apikey:E.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+E.SUPABASE_SERVICE_KEY,'Content-Type':'application/json'});
async function getPeople(E){const r=await fetch(E.SUPABASE_URL+'/rest/v1/people?select=data',{headers:{apikey:E.SUPABASE_KEY,Authorization:'Bearer '+E.SUPABASE_KEY}});const j=await r.json();return(Array.isArray(j)?j:[]).map(x=>x.data)}
// Liên kết Zalo ↔ thành viên lưu trong bảng zalo_links (chỉ khóa service đọc/ghi được)
async function getLink(E,zid){if(!E.SUPABASE_SERVICE_KEY||!zid)return null;try{const r=await fetch(`${E.SUPABASE_URL}/rest/v1/zalo_links?zalo_id=eq.${encodeURIComponent(zid)}&select=person_id`,{headers:hd(E)});const j=await r.json();return Array.isArray(j)&&j[0]?j[0].person_id:null}catch(e){return null}}
async function setLink(E,zid,pid){const r=await fetch(`${E.SUPABASE_URL}/rest/v1/zalo_links?on_conflict=zalo_id`,{method:'POST',headers:{...hd(E),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({zalo_id:String(zid),person_id:pid})});if(r.ok)return{ok:true};let t='';try{t=(await r.text()).slice(0,300)}catch(e){}return{ok:false,status:r.status,t}}
async function delLink(E,zid){const r=await fetch(`${E.SUPABASE_URL}/rest/v1/zalo_links?zalo_id=eq.${encodeURIComponent(zid)}`,{method:'DELETE',headers:hd(E)});return r.ok}
// Tìm thành viên theo họ tên đầy đủ (không phân biệt dấu/hoa thường), có thể kèm năm sinh
function tim(people,name,year){const s=norm(name).trim();return people.filter(p=>norm(p.name)===s&&(!year||(/\d{4}/.exec(p.birth||'')||[])[0]==year))}
// Lệnh liên kết: "tôi là <tên> [sinh <năm>]" · "hủy liên kết"
function lenh(t){if(/(huy|bo|xoa)\s*lien ket/.test(t))return{huy:true};
 const m=/(?:lien ket|toi la|minh la)\s+(.+)$/.exec(t);if(!m)return null;let s=m[1].trim(),y=null;const k=/\s+sinh\s+(\d{4})$/.exec(s);if(k){y=k[1];s=s.slice(0,k.index).trim()}return s?{ten:s,nam:y}:null}
// Soạn câu trả lời về sự kiện (asker = người hỏi, có thể null)
async function traLoi(E,people,text,asker){
 const t=norm(text).replace(/@\S+/g,' '),vn=new Date(Date.now()+7*36e5),cy=vn.getUTCFullYear(),cm=vn.getUTCMonth()+1;
 let y=cy,m=cm,hoi=true;const n=/thang\s*(\d{1,2})\b/.exec(t);
 if(n&&+n[1]>=1&&+n[1]<=12){m=+n[1];if(m<cm)y=cy+1}                       // "tháng 5": lần gần nhất sắp tới
 else if(/thang\s*(sau|toi|ke tiep)/.test(t)){m=cm+1;if(m>12){m=1;y=cy+1}}
 else if(!/(thang nay|su kien|lich|gio|sinh nhat|nhac)/.test(t))hoi=false;
 if(!hoi)return{out:HELP,help:true};
 const lab=asker?gp.labeler(people,asker):null;
 let out=gp.monthText(people,y,m,cy,lab);
 if(!out){const nr=gp.nearest(people,y,m,cy);   // tháng không có sự kiện: chỉ nêu tháng gần nhất, không nêu tên
  out=`Tháng ${m}/${y} không có sự kiện nào.`+(nr?`\nTháng gần nhất có sự kiện là tháng ${nr.m}/${nr.y}.`:'\nChưa có giỗ hoặc sinh nhật nào trong gia phả.')}
 return{out}}
// Chẩn đoán kết nối bảng zalo_links (không lộ giá trị khóa)
async function diag(E){const k=E.SUPABASE_SERVICE_KEY||'';let kieu='(chưa đặt biến SUPABASE_SERVICE_KEY)';
 if(k){if(k.startsWith('sb_secret_'))kieu='sb_secret (đúng loại)';else if(k.startsWith('sb_publishable_'))kieu='sb_publishable (SAI: đây là khóa công khai, cần khóa secret)';
  else if(k.startsWith('eyJ')){let role='?';try{role=JSON.parse(Buffer.from(k.split('.')[1],'base64').toString()).role}catch(e){}kieu='JWT, role='+role+(role==='service_role'?' (đúng loại)':' (SAI: cần service_role)')}else kieu='không nhận ra định dạng'}
 const o={khoa_service:kieu,co_khoang_trang_thua:k!==k.trim(),SUPABASE_URL:E.SUPABASE_URL||null};if(!k)return o;
 const w=await setLink(E,'__chuan_doan__','x');o.ghi_thu=w.ok?'OK':w;
 const g=await getLink(E,'__chuan_doan__');o.doc_lai=g==='x'?'OK':g;await delLink(E,'__chuan_doan__');return o}
module.exports=async(req,res)=>{
 const E=process.env;
 if(req.method!=='POST'&&req.query&&req.query.diag!==undefined){
  if(!E.CRON_SECRET||req.query.s!==E.CRON_SECRET)return res.status(401).json({loi:'Sai khóa s.'});
  return res.json(await diag(E));
 }
 if(req.method!=='POST'){
  if(req.query&&req.query.q!==undefined){   // chế độ thử: chỉ trả về câu trả lời, KHÔNG gửi tin vào Zalo
   if(!E.CRON_SECRET||req.query.s!==E.CRON_SECRET)return res.status(401).json({loi:'Sai khóa s.'});
   const people=await getPeople(E),as=req.query.as?tim(people,String(req.query.as))[0]:null,r=await traLoi(E,people,String(req.query.q),as||null);
   return res.json({cau_hoi:String(req.query.q),xung_ho_theo:as?as.name:null,tra_loi:r.out,da_gui:false});
  }
  return res.status(200).json({ok:true});
 }
 if(!E.ZALO_WEBHOOK_SECRET||req.headers['x-bot-api-secret-token']!==E.ZALO_WEBHOOK_SECRET)return res.status(401).json({message:'Unauthorized'});
 try{
  const body=req.body||{},ev=body.result||body,msg=ev.message||{},chat=msg.chat||{},text=msg.text||'',zid=msg.from&&msg.from.id;
  if((ev.event_name&&ev.event_name!=='message.text.received')||!chat.id||!text)return res.json({ok:true});
  const key=(ev.event_name||'')+'|'+msg.message_id;
  if(msg.message_id){if(seen.has(key))return res.json({ok:true});seen.set(key,1);if(seen.size>200)seen.delete(seen.keys().next().value)}
  // Chỉ trả lời trong các nhóm/cuộc trò chuyện đã cấu hình ở ZALO_CHAT_ID (tránh lộ dữ liệu gia đình cho người lạ)
  if(!String(E.ZALO_CHAT_ID||'').split(',').map(s=>s.trim()).filter(Boolean).includes(String(chat.id)))return res.json({ok:true});
  const people=await getPeople(E),t=norm(text).replace(/@\S+/g,' '),cmd=lenh(t);let out;
  if(cmd){
   if(!E.SUPABASE_SERVICE_KEY||!zid)out='Chưa bật tính năng ghi nhớ người hỏi (thiếu biến SUPABASE_SERVICE_KEY trên máy chủ).';
   else if(cmd.huy)out=(await delLink(E,zid))?'Đã hủy liên kết. Bot sẽ gọi tên các thành viên không kèm danh xưng.':'Chưa hủy được liên kết, bạn thử lại sau.';
   else{const c=tim(people,cmd.ten,cmd.nam),raw=/(?:liên kết|tôi là|mình là)\s+(.+)$/i.exec(text.replace(/@\S+/g,' ')),hien=raw?raw[1].replace(/\s+sinh\s+\d{4}$/i,'').trim():cmd.ten;
    if(!c.length)out=`Mình không tìm thấy "${hien}" trong gia phả. Bạn nhắn đúng họ tên đầy đủ, ví dụ: tôi là Nguyễn Văn A.`;
    else if(c.length>1)out=`Có ${c.length} người tên "${c[0].name}". Bạn thêm năm sinh, ví dụ: tôi là ${c[0].name} sinh ${(/\d{4}/.exec(c[0].birth||'')||['1980'])[0]}.`;
    else{const w=await setLink(E,zid,c[0].id);out=w.ok?`Đã ghi nhận bạn là ${c[0].name}. Từ nay mình sẽ xưng hô theo vai vế của bạn (nhắn "hủy liên kết" để bỏ).`:`Chưa lưu được liên kết (mã lỗi ${w.status}). Quản trị viên kiểm tra bảng zalo_links và SUPABASE_SERVICE_KEY (mở /api/zalo?diag=1).`}}
  }else{
   const pid=await getLink(E,zid),asker=pid?people.find(p=>p.id===pid):null,r=await traLoi(E,people,text,asker);out=r.out;
   if(!asker&&!r.help&&E.SUPABASE_SERVICE_KEY)out+='\n💡 Nhắn "tôi là <họ tên>" để bot xưng hô đúng vai vế với bạn.';
  }
  await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat.id,text:out})});
 }catch(e){}
 res.json({ok:true});   // luôn trả 200 để Zalo không gửi lại liên tục
};
