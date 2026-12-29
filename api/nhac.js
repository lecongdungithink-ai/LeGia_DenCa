const gp=require('../lib/gp.js');
module.exports=async(req,res)=>{
 const E=process.env,sec=E.CRON_SECRET;
 // Cron của Vercel gửi header Authorization; khi thử bằng trình duyệt có thể thêm ?s=<CRON_SECRET>
 if(!sec||!(req.headers.authorization==='Bearer '+sec||req.query.s===sec)){
  let loi='Sai khóa s trên địa chỉ (không gõ dấu < > và khoảng trắng).';
  if(!sec)loi='Bản triển khai này chưa có biến CRON_SECRET. Hãy kiểm tra Environment Variables (có tích Production) rồi Redeploy.';
  else if(req.query.s&&sec.trim()===req.query.s)loi='CRON_SECRET trên Vercel có khoảng trắng hoặc dòng mới thừa ở đầu/cuối. Hãy nhập lại cho sạch rồi Redeploy.';
  return res.status(401).json({loi});
 }
 // ZALO_CHAT_ID có thể là nhiều mã, cách nhau bằng dấu phẩy (gửi lần lượt từng nơi)
 const send=async(t,to)=>{const out={};for(const id of String(to||E.ZALO_CHAT_ID||'').split(/[\s,;|]+/).map(x=>x.replace(/^["'“”‘’]+|["'“”‘’]+$/g,'')).filter(Boolean)){const z=await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:id,text:t})});out[id]=await z.json().catch(()=>({status:z.status}))}return out};
 if(req.query.test)return res.json({test:true,chat_id_dang_dung:String(req.query.to||E.ZALO_CHAT_ID||'')||null,co_token:!!E.ZALO_BOT_TOKEN,zalo:await send('✅ Bot Gia phả đã kết nối thành công. Từ nay bot sẽ nhắc giỗ và sinh nhật vào nhóm này.',req.query.to)});   // ?to=<mã> để thử một mã chat khác
 const r=await fetch(E.SUPABASE_URL+'/rest/v1/people?select=data',{headers:{apikey:E.SUPABASE_KEY,Authorization:'Bearer '+E.SUPABASE_KEY}});
 const rows=await r.json();if(!Array.isArray(rows))return res.status(500).json(rows);
 const people=rows.map(x=>x.data),vn=(ng=>ng&&req.query.dry?new Date(Date.UTC(+ng[1],+ng[2]-1,+ng[3],5)):new Date(Date.now()+7*36e5))(/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(req.query.ngay||''))),   // ?ngay=2027-01-04&dry=1: xem thử một ngày bất kỳ
  T=new Date(Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate())),y=T.getUTCFullYear(),m=T.getUTCMonth()+1,cur=y,DAY=gp.DAY,fmt=gp.fmt,bot=gp.botLabeler(people,E.ZALO_BOT_NGUOI),lab=bot?bot.lab:null;
 const dom=T.getUTCDate(),isMon=T.getUTCDay()===1,sc=req.query.scope;
 const thang=()=>gp.monthText(people,y,m,cur,lab);
 const chuc=()=>gp.loiChuc(people,T,E.ZALO_BOT_NGUOI);   // lời chúc sinh nhật đúng ngày
 const tuan=()=>{
  const nx=new Date(T.getTime()+7*DAY),a=gp.scan(people,nx,7,cur,lab),b=gp.scan(people,T,7,cur,lab);   // giỗ: tuần sau · sinh nhật: tuần này
  // Giỗ: tuần này (nếu chưa tắt bằng NHAC_GIO_TUAN_NAY=0) và tuần sau; sinh nhật: tuần này
  const gNay=E.NHAC_GIO_TUAN_NAY!=='0'&&b.G.length?`🕯️ LỊCH GIỖ tuần này (${fmt(T)}–${fmt(new Date(T.getTime()+6*DAY))})\n`+b.G.join('\n'):'',gSau=a.G.length?`🕯️ LỊCH GIỖ tuần sau (${fmt(nx)}–${fmt(new Date(nx.getTime()+6*DAY))})\n`+a.G.join('\n'):'';
  const body=gp.join([gNay,gSau].filter(Boolean).join('\n\n'),b.S.length?`🎂 SINH NHẬT tuần này (${fmt(T)}–${fmt(new Date(T.getTime()+6*DAY))})\n`+b.S.join('\n'):'');
  return body?'📅 Nhắc lịch gia phả\n'+body:''};
 let texts;
 if(sc==='month')texts=[thang()];
 else if(sc==='chuc')texts=[chuc()];
 else if(sc==='auto'){texts=[];if(dom===1)texts.push(thang());if(isMon)texts.push(tuan())}   // cron hằng ngày 8h: tự chọn tin của ngày (mùng 1 → tháng, thứ 2 → tuần)
 else{if(!isMon&&!req.query.force)return res.json({sent:0,note:'Chỉ gửi vào thứ 2 (thêm ?force=1 để thử)'});texts=[tuan()]}
 texts=texts.filter(Boolean);
 if(req.query.dry)return res.json({text:texts.join('\n=====\n')});
 const zalo=[];for(const t of texts)zalo.push(await send(t,req.query.to));   // ?to=<mã nhóm>: chỉ gửi vào nhóm đó (để thử)
 res.json({sent:texts.length,zalo:zalo.length?(zalo.length===1?zalo[0]:zalo):null})};
