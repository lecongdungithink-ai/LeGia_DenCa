function jdn(d,m,y){const a=Math.floor((14-m)/12),y2=y+4800-a,m2=m+12*a-3;return d+Math.floor((153*m2+2)/5)+365*y2+Math.floor(y2/4)-Math.floor(y2/100)+Math.floor(y2/400)-32045}
function jd2d(jd){const a=jd+32044,b=Math.floor((4*a+3)/146097),c=a-Math.floor(146097*b/4),d=Math.floor((4*c+3)/1461),e=c-Math.floor(1461*d/4),m=Math.floor((5*e+2)/153);return[e-Math.floor((153*m+2)/5)+1,m+3-12*Math.floor(m/10),100*b+d-4800+Math.floor(m/10)]}
function newMoon(k){const T=k/1236.85,T2=T*T,T3=T2*T,r=Math.PI/180,s=x=>Math.sin(x*r);
 let J=2415020.75933+29.53058868*k+0.0001178*T2-0.000000155*T3+0.00033*s(166.56+132.87*T-0.009173*T2);
 const M=359.2242+29.10535608*k-0.0000333*T2-0.00000347*T3,Mp=306.0253+385.81691806*k+0.0107306*T2+0.00001236*T3,F=21.2964+390.67050646*k-0.0016528*T2-0.00000239*T3;
 const C=(0.1734-0.000393*T)*s(M)+0.0021*s(2*M)-0.4068*s(Mp)+0.0161*s(2*Mp)-0.0004*s(3*Mp)+0.0104*s(2*F)-0.0051*s(M+Mp)-0.0074*s(M-Mp)+0.0004*s(2*F+M)-0.0004*s(2*F-M)-0.0006*s(2*F+Mp)+0.001*s(2*F-Mp)+0.0005*s(2*Mp+M);
 const dt=T<-11?0.001+0.000839*T+0.0002261*T2-0.00000845*T3-0.000000081*T*T3:-0.000278+0.000265*T+0.000262*T2;return J+C-dt}
function sunLong(j,tz){const T=(j-2451545.5-tz/24)/36525,T2=T*T,r=Math.PI/180,M=357.5291+35999.0503*T-0.0001559*T2-0.00000048*T*T2,L0=280.46645+36000.76983*T+0.0003032*T2;
 const DL=(1.9146-0.004817*T-0.000014*T2)*Math.sin(r*M)+(0.019993-0.000101*T)*Math.sin(2*r*M)+0.00029*Math.sin(3*r*M);let L=(L0+DL)*r;L-=2*Math.PI*Math.floor(L/(2*Math.PI));return Math.floor(L/Math.PI*6)}
const nmd=(k,tz)=>Math.floor(newMoon(k)+0.5+tz/24);
function m11(y,tz){const k=Math.floor((jdn(31,12,y)-2415021)/29.530588853);let n=nmd(k,tz);if(sunLong(n,tz)>=9)n=nmd(k-1,tz);return n}
function leapOff(a,tz){const k=Math.floor((a-2415021.076998695)/29.530588853+0.5);let i=1,last,arc=sunLong(nmd(k+i,tz),tz);do{last=arc;i++;arc=sunLong(nmd(k+i,tz),tz)}while(arc!==last&&i<14);return i-1}
function convertSolar2Lunar(dd,mm,yy,tz){tz=tz||7;const dn=jdn(dd,mm,yy),k=Math.floor((dn-2415021.076998695)/29.530588853);let ms=nmd(k+1,tz);if(ms>dn)ms=nmd(k,tz);
 let a=m11(yy,tz),b=a,ly;if(a>=ms){ly=yy;a=m11(yy-1,tz)}else{ly=yy+1;b=m11(yy+1,tz)}
 const ld=dn-ms+1,diff=Math.floor((ms-a)/29);let lm=diff+11,leap=0;
 if(b-a>365){const lo=leapOff(a,tz);if(diff>=lo){lm=diff+10;if(diff===lo)leap=1}}
 if(lm>12)lm-=12;if(lm>=11&&diff<4)ly-=1;return[ld,lm,ly,leap]}
function convertLunar2Solar(ld,lm,ly,leap,tz){tz=tz||7;let a,b;if(lm<11){a=m11(ly-1,tz);b=m11(ly,tz)}else{a=m11(ly,tz);b=m11(ly+1,tz)}
 const k=Math.floor(0.5+(a-2415021.076998695)/29.530588853);let off=lm-11;if(off<0)off+=12;
 if(b-a>365){const lo=leapOff(a,tz);let lmn=lo-2;if(lmn<0)lmn+=12;if(leap&&lm!==lmn)return null;if(leap||off>=lo)off+=1}
 return jd2d(nmd(k+off,tz)+ld-1)}

const dm=s=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((s||'').trim());return m?[+m[1],+m[2],+m[3]]:null};
const p2=n=>String(n).padStart(2,'0'),fmt=dt=>p2(dt.getUTCDate())+'/'+p2(dt.getUTCMonth()+1),DAY=864e5;
const ld=dt=>convertSolar2Lunar(dt.getUTCDate(),dt.getUTCMonth()+1,dt.getUTCFullYear(),7);
let CUR=0;   // năm hiện tại (giờ VN), đặt trong handler
// Đời (thế hệ) của một người: giống cách tính trên trang web
function mkGen(people){const M={};people.forEach(p=>M[p.id]=p);
 const g=(id,seen)=>{const p=M[id];seen=seen||{};if(!p||seen[id])return 1;seen[id]=1;
  const ps=[p.father,p.mother].filter(Boolean);if(ps.length)return 1+Math.max(...ps.map(x=>g(x,seen)));
  const sp=(p.spouses||[]).map(x=>M[x]).filter(x=>x&&(x.father||x.mother));return sp.length?g(sp[0].id,seen):1};return g}
function onDay(people,dt){const G=mkGen(people),d=dt.getUTCDate(),m=dt.getUTCMonth()+1,y=dt.getUTCFullYear(),L=ld(dt),last=ld(new Date(dt.getTime()+DAY))[0]===1,g=[],s=[];
 people.forEach(p=>{const b=dm(p.birth);if(b&&!p.death&&b[0]===d&&b[1]===m)s.push(`Sinh nhật ${p.name} (${y-b[2]} tuổi)`);
  const x=dm(p.death);if(x&&y>x[2]&&!L[3]){const l=convertSolar2Lunar(x[0],x[1],x[2],7);
   if(l[1]===L[1]&&(l[0]===L[0]||(l[0]===30&&L[0]===29&&last))){const by=+((/\d{4}/.exec(p.birth||'')||[])[0]||0);   // (năm hiện tại − năm sinh) > 70 thì gọi là Cụ
    g.push(`Giỗ ${by&&CUR-by>70?`Cụ ${p.sex==='M'?'ông':'bà'} ${p.name} (đời thứ ${G(p.id)}, `:p.name+' ('}${l[0]}/${l[1]} ÂL, lần thứ ${L[2]-l[2]})`)}}});return{g,s}}
function scan(people,from,days){const G=[],S=[];for(let i=0;i<days;i++){const dt=new Date(from.getTime()+i*DAY),r=onDay(people,dt);r.g.forEach(t=>G.push(fmt(dt)+': '+t));r.s.forEach(t=>S.push(fmt(dt)+': '+t))}return{G,S}}
// Giỗ trước, sinh nhật sau, ngăn cách bằng ___ ; phần nào không có thì bỏ
const join=(a,b)=>[a,b].filter(Boolean).join('\n___\n');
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
 const send=async(t,to)=>{const out={};for(const id of String(to||E.ZALO_CHAT_ID||'').split(',').map(s=>s.trim()).filter(Boolean)){const z=await fetch(`https://bot-api.zaloplatforms.com/bot${E.ZALO_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:id,text:t})});out[id]=await z.json().catch(()=>({status:z.status}))}return out};
 if(req.query.test)return res.json({test:true,chat_id_dang_dung:String(req.query.to||E.ZALO_CHAT_ID||'')||null,co_token:!!E.ZALO_BOT_TOKEN,zalo:await send('✅ Bot Gia phả đã kết nối thành công. Từ nay bot sẽ nhắc giỗ và sinh nhật vào nhóm này.',req.query.to)});   // ?to=<mã> để thử một mã chat khác
 const r=await fetch(E.SUPABASE_URL+'/rest/v1/people?select=data',{headers:{apikey:E.SUPABASE_KEY,Authorization:'Bearer '+E.SUPABASE_KEY}});
 const rows=await r.json();if(!Array.isArray(rows))return res.status(500).json(rows);
 const people=rows.map(x=>x.data),vn=new Date(Date.now()+7*36e5),T=new Date(Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate())),y=T.getUTCFullYear(),m=T.getUTCMonth()+1;
 CUR=vn.getUTCFullYear();
 let text='';
 if(req.query.scope==='month'){
  const a=scan(people,new Date(Date.UTC(y,m-1,1)),new Date(Date.UTC(y,m,0)).getUTCDate());
  const body=join(a.G.length?'🕯️ LỊCH GIỖ\n'+a.G.join('\n'):'',a.S.length?'🎂 SINH NHẬT\n'+a.S.join('\n'):'');
  if(body)text=`📅 Gia phả – Tháng ${m}/${y}\n`+body}
 else{
  if(T.getUTCDay()!==1&&!req.query.force)return res.json({sent:0,note:'Chỉ gửi vào thứ 2 (thêm ?force=1 để thử)'});
  const nx=new Date(T.getTime()+7*DAY),a=scan(people,nx,7),b=scan(people,T,7);   // giỗ: tuần sau · sinh nhật: tuần này
  const body=join(a.G.length?`🕯️ LỊCH GIỖ tuần sau (${fmt(nx)}–${fmt(new Date(nx.getTime()+6*DAY))})\n`+a.G.join('\n'):'',
                  b.S.length?`🎂 SINH NHẬT tuần này (${fmt(T)}–${fmt(new Date(T.getTime()+6*DAY))})\n`+b.S.join('\n'):'');
  if(body)text='📅 Nhắc lịch gia phả\n'+body}
 if(req.query.dry)return res.json({text});
 const zalo=text?await send(text):null;
 res.json({sent:text?1:0,zalo})}
