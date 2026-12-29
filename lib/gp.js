// Mã dùng chung cho api/nhac.js (nhắc lịch tự động) và api/zalo.js (bot trả lời khi được hỏi)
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
const p2=n=>String(n).padStart(2,'0'),DAY=864e5,fmt=dt=>p2(dt.getUTCDate())+'/'+p2(dt.getUTCMonth()+1);
const ld=dt=>convertSolar2Lunar(dt.getUTCDate(),dt.getUTCMonth()+1,dt.getUTCFullYear(),7);
// Đời (thế hệ) của một người: giống cách tính trên trang web
function mkGen(people){const M={};people.forEach(p=>M[p.id]=p);
 const g=(id,seen)=>{const p=M[id];seen=seen||{};if(!p||seen[id])return 1;seen[id]=1;
  const ps=[p.father,p.mother].filter(Boolean);if(ps.length)return 1+Math.max(...ps.map(x=>g(x,seen)));
  const sp=(p.spouses||[]).map(x=>M[x]).filter(x=>x&&(x.father||x.mother));return sp.length?g(sp[0].id,seen):1};return g}
// Sự kiện của một ngày dương lịch. cur = năm hiện tại (giờ VN): (cur − năm sinh) > 70 thì gọi là Cụ
function onDay(people,dt,cur,lab){const G=people.__G||(people.__G=mkGen(people)),d=dt.getUTCDate(),m=dt.getUTCMonth()+1,y=dt.getUTCFullYear(),L=ld(dt),last=ld(new Date(dt.getTime()+DAY))[0]===1,g=[],s=[];
 people.forEach(p=>{const b=dm(p.birth);if(b&&!p.death&&b[0]===d&&b[1]===m)s.push(`Sinh nhật ${lab?lab(p):p.name} (${y-b[2]} tuổi)`);
  const x=dm(p.death);if(x&&y>x[2]&&!L[3]){const l=p.__l||(p.__l=convertSolar2Lunar(x[0],x[1],x[2],7));
   if(l[1]===L[1]&&(l[0]===L[0]||(l[0]===30&&L[0]===29&&last))){const by=+((/\d{4}/.exec(p.birth||'')||[])[0]||0);
    let pre;   // Có người hỏi: gọi theo vai vế của họ. Chưa biết người hỏi: người từ 70 tuổi trở lên gọi là Cụ
    if(lab){const nm=lab(p);pre=/^(Cụ|Kỵ|Tiên tổ)/.test(nm)?`${nm} (đời thứ ${G(p.id)}, `:nm+' ('}
    else pre=by&&cur-by>70?`Cụ ${p.sex==='M'?'ông':'bà'} ${p.name} (đời thứ ${G(p.id)}, `:p.name+' (';
    g.push(`Giỗ ${pre}${l[0]}/${l[1]} ÂL, lần thứ ${L[2]-l[2]})`)}}});return{g,s}}
function scan(people,from,days,cur,lab){const G=[],S=[];for(let i=0;i<days;i++){const dt=new Date(from.getTime()+i*DAY),r=onDay(people,dt,cur,lab);r.g.forEach(t=>G.push(fmt(dt)+': '+t));r.s.forEach(t=>S.push(fmt(dt)+': '+t))}return{G,S}}
// Giỗ trước, sinh nhật sau, ngăn cách bằng ___ ; phần nào không có thì bỏ
const join=(a,b)=>[a,b].filter(Boolean).join('\n___\n');
const monthParts=(people,y,m,cur,lab)=>scan(people,new Date(Date.UTC(y,m-1,1)),new Date(Date.UTC(y,m,0)).getUTCDate(),cur,lab);
function monthText(people,y,m,cur,lab){const a=monthParts(people,y,m,cur,lab);
 const body=join(a.G.length?'🕯️ LỊCH GIỖ\n'+a.G.join('\n'):'',a.S.length?'🎂 SINH NHẬT\n'+a.S.join('\n'):'');return body?`📅 Gia phả – Tháng ${m}/${y}\n`+body:''}
// Tháng dương lịch gần nhất (trước hoặc sau) có sự kiện; ngang nhau thì ưu tiên tháng sau
function nearest(people,y,m,cur,kind){const ok=a=>(kind!=='sinh_nhat'&&a.G.length)||(kind!=='gio'&&a.S.length);
 for(let k=1;k<=6;k++)for(const sg of [1,-1]){const t=y*12+m-1+sg*k,yy=Math.floor(t/12),mm=t%12+1,a=monthParts(people,yy,mm,cur);if(ok(a))return{y:yy,m:mm}}return null}
// ---- Xưng hô theo vai vế: sao nguyên văn từ trang web (index.html) ----
function mkKin(people){
const S={people};
let LNc=null;
const P=id=>S.people.find(p=>p.id===id);
const kids=id=>S.people.filter(x=>x.father===id||x.mother===id).sort(sibCmp);
const sps=id=>((P(id)||{}).spouses||[]).map(P).filter(Boolean);
function gen(id,seen){seen=seen||{};const p=P(id);if(!p||seen[id])return 1;seen[id]=1;
 const ps=[p.father,p.mother].filter(Boolean);if(ps.length)return 1+Math.max(...ps.map(x=>gen(x,seen)));
 const s=sps(id).filter(x=>x.father||x.mother);if(s.length)return gen(s[0].id,seen);return 1}
const bkey=p=>{const d=dm(p.birth);if(d)return d[2]*10000+d[1]*100+d[0];const y=/\d{4}/.exec(p.birth||'');return y?+y[0]*10000:99999999};
const sur=p=>(p.name||'').trim().split(/\s+/)[0];
function lineage(){if(LNc!==null)return LNc;const g=S.people.filter(p=>p.sex==='M'&&gen(p.id)===1),c=g.filter(p=>kids(p.id).length),s=(c.length?c:g).sort((a,b)=>bkey(a)-bkey(b))[0];return LNc=s?sur(s):''}
const sibCmp=(a,b)=>bkey(a)-bkey(b)||a.name.localeCompare(b.name,'vi');
function isIn(p,LN){if(p.father||p.mother)return false;const s=sps(p.id);if(!s.length)return false;return s.some(x=>x.father||x.mother)||(gen(p.id)===1&&sur(p)!==LN)}
const bpar=p=>{const f=P(p.father),m=P(p.mother),LN=lineage();return f&&!isIn(f,LN)?f:(m&&!isIn(m,LN)?m:(f||m))};
function roots(){const LN=lineage();return S.people.filter(p=>!p.father&&!p.mother&&!isIn(p,LN)).sort(sibCmp)}
function skey(p,o){if(o[p.id])return o[p.id];o[p.id]=[9999];const LN=lineage();
 if(isIn(p,LN)){const b=sps(p.id).find(s=>!isIn(s,LN));return o[p.id]=b?skey(b,o):[9999]}
 const par=bpar(p),k=bkey(p)<99999999?0:1000;
 if(!par)return o[p.id]=[k+Math.max(0,roots().findIndex(x=>x.id===p.id))];
 const i=kids(par.id).findIndex(x=>x.id===p.id);return o[p.id]=skey(par,o).concat(i<0?9999:k+i)}
function kin(x,m){
 if(!m||x.id===m.id)return'';
 const LN=lineage(),M=x.sex==='M',d=gen(m.id)-gen(x.id);
 if(sps(m.id).some(s=>s.id===x.id))return M?'Chồng':'Vợ';
 const inl=isIn(x,LN),b=inl?(sps(x.id).find(s=>!isIn(s,LN))||x):x,dau=inl&&b.id!==x.id;
 const up=(id,s,o)=>{const q=P(id);if(!q||o[id])return;o[id]=s;up(q.father,s,o);up(q.mother,s,o)};
 const isA=(a,id,n)=>{n=n||0;const q=P(id);return !!q&&n<40&&(q.father===a||q.mother===a||(!!q.father&&isA(a,q.father,n+1))||(!!q.mother&&isA(a,q.mother,n+1)))};
 const A={};up(m.father,'P',A);up(m.mother,'M',A);
 const sd=A[x.id]||sps(x.id).map(s=>A[s.id]).find(Boolean);
 const sib=(a,c)=>!!a&&!!c&&((a.father&&a.father===c.father)||(a.mother&&a.mother===c.mother));
 const memo={},older=(a,c)=>{const u=skey(a,memo),v=skey(c,memo);for(let i=0;i<Math.max(u.length,v.length);i++){const x=u[i]??-1,y=v[i]??-1;if(x!==y)return(x>=1000||y>=1000)?null:x<y}return null};
 if(d>=2){const w=M?['Ông','ông']:['Bà','bà'];if(gen(x.id)===1)return 'Cụ '+w[1];return d===2?w[0]+(sd?' '+(sd==='P'?'nội':'ngoại'):''):d===3?'Cụ '+w[1]:d===4?'Kỵ '+w[1]:'Tiên tổ'}
 if(d===1){
  if(x.id===m.father||x.id===m.mother)return M?'Bố':'Mẹ';
  if(sps(x.id).some(s=>s.id===m.father||s.id===m.mother))return M?'Bố dượng':'Mẹ kế';
  const F=P(m.father),Mo=P(m.mother),AF={},AM={},AB={};
  if(F){AF[F.id]=1;up(F.father,1,AF);up(F.mother,1,AF)}
  if(Mo){AM[Mo.id]=1;up(Mo.father,1,AM);up(Mo.mother,1,AM)}
  up(b.father,1,AB);up(b.mother,1,AB);
  const k=Object.keys(AB),side=k.some(i=>AF[i])?'P':k.some(i=>AM[i])?'M':'',par=side==='P'?F:side==='M'?Mo:null,hoc=side&&!sib(b,par)?' họ':'',bm=b.sex==='M';
  let t=side==='P'?(bm?(older(b,F)===null?'Bác/Chú':older(b,F)?'Bác':'Chú'):'Cô'):side==='M'?(bm?'Cậu':'Dì'):(bm?'Bác/Chú':'Cô/Dì');
  if(dau)t=bm?({'Bác':'Bác gái','Chú':'Thím','Cậu':'Mợ','Bác/Chú':'Bác gái/Thím'}[t]||'Mợ'):'Dượng';
  return t+hoc}
 if(d===0){
  const hoc=sib(b,m)?'':' họ',old=older(b,m);
  if(!dau)return (old===null?(M?'Anh/Em':'Chị/Em'):old?(M?'Anh':'Chị'):'Em')+hoc;
  return (old===null?(M?'Anh rể/Em rể':'Chị dâu/Em dâu'):old?(M?'Anh rể':'Chị dâu'):(M?'Em rể':'Em dâu'))+hoc}
 const ch=y=>y.father===m.id||y.mother===m.id||sps(m.id).some(s=>y.father===s.id||y.mother===s.id);
 if(d===-1)return !dau?(ch(x)?'Con':'Cháu'):ch(b)?(M?'Con rể':'Con dâu'):(M?'Cháu rể':'Cháu dâu');
 if(d===-2){if(dau)return M?'Cháu rể':'Cháu dâu';return 'Cháu'+(b.father&&isA(m.id,b.father)?' nội':b.mother&&isA(m.id,b.mother)?' ngoại':'')}
 if(d===-3)return dau?(M?'Chắt rể':'Chắt dâu'):'Chắt';
 if(d===-4)return dau?(M?'Chít rể':'Chít dâu'):'Chít';
 return 'Hậu duệ'}
function rkN(p){const par=bpar(p);if(!par||bkey(p)>=99999999)return 0;return kids(par.id).findIndex(x=>x.id===p.id)+1}
function rk(p){const par=P(p.father)||P(p.mother);
 if(!par){const b=sps(p.id).find(x=>x.father||x.mother),n=b?rkN(b):0;return n?(p.sex==='F'?'Dâu ':'Rể ')+(n===1?'trưởng':'thứ '+n):''}
 const n=rkN(p);if(!n)return'';let t=n===1?'Con trưởng':'Con thứ '+n;const fm=kids(bpar(p).id).find(x=>x.sex==='M');if(p.sex==='M'&&fm&&fm.id===p.id&&n>1)t+=' · trưởng nam';return t}
kin.rk=rk;kin.kids=kids;kin.sps=sps;kin.gen=gen;
// Bot "thuộc đời n-1" (n = số đời hiện có): lấy người lớn nhất theo vai vế (trưởng) của đời n-1 làm người đại diện
kin.rep=function(last){const LN=lineage();let n=0;S.people.forEach(p=>{n=Math.max(n,gen(p.id))});if(n-1<1)return null;
 const memo={},cp=(u,v)=>{for(let i=0;i<Math.max(u.length,v.length);i++){const d=(u[i]??-1)-(v[i]??-1);if(d)return d}return 0};
 const arr=S.people.filter(p=>gen(p.id)===n-1&&!isIn(p,LN)).sort((a,b)=>cp(skey(a,memo),skey(b,memo))||bkey(a)-bkey(b));   // last=true: người thấp nhất (út) theo vai vế
 return (last?arr[arr.length-1]:arr[0])||S.people.find(p=>gen(p.id)===n-1)||null};
return kin}
// Hàm ghi tên có danh xưng đối với người hỏi (asker là một phần tử trong people)
function labeler(people,asker){const kin=mkKin(people);return p=>{if(p.id===asker.id)return p.name+' (bạn)';const t=kin(p,asker);return t?t+' '+p.name:p.name}}
const nz=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
// Cách gọi dùng chung cho tin gửi cả nhóm / người chưa liên kết: như một thành viên đời n-1 (hoặc người chỉ định theo tên)
function botLabeler(people,name){if(nz(name).trim()==='off')return null;   // ZALO_BOT_NGUOI=off: tắt cách xưng hô đời n-1
const K=mkKin(people);let rep=null;if(name){const s=nz(name).trim();rep=people.find(p=>nz(p.name)===s)||null}if(!rep)rep=K.rep();
 return rep?{rep,lab:p=>{if(p.id===rep.id)return p.name;const t=K(p,rep);return t?t+' '+p.name:p.name}}:null}
// Lời chúc sinh nhật đúng ngày. Bot xưng hô như người THẤP NHẤT (út) trong hàng n-1 (n = số đời hiện có), hoặc người chỉ định theo tên.
function loiChuc(people,dt,name){
 const y=dt.getUTCFullYear(),d=dt.getUTCDate(),m=dt.getUTCMonth()+1,leap=(y%4===0&&y%100!==0)||y%400===0;
 const hits=people.filter(p=>{if(p.death)return false;const b=dm(p.birth);return b&&((b[0]===d&&b[1]===m)||(!leap&&b[0]===29&&b[1]===2&&d===28&&m===2))});
 if(!hits.length)return '';
 const K=mkKin(people),off=nz(name).trim()==='off';let rep=null;
 if(!off){if(name){const s=nz(name).trim();rep=people.find(p=>nz(p.name)===s)||null}if(!rep)rep=K.rep(true)}
 const M=!!rep&&rep.sex==='M',has=(a,w)=>a.includes(w);
 return hits.map((p,i)=>{
  const age=y-dm(p.birth)[2],k=rep&&p.id!==rep.id?K(p,rep):'',w=nz(k).split(' ')[0],lab=k?`${k} ${p.name}`:p.name,pick=a=>a[(d+i+p.name.length)%a.length];
  let xung,wish;
  if(has(['cu','ky','tien','ong','ba'],w)){xung='Cháu kính chúc';wish=pick(['sinh nhật vui vẻ, mạnh khỏe, sống lâu trăm tuổi, con cháu sum vầy!','tuổi mới thật nhiều sức khỏe, bình an, con cháu quây quần hiếu thảo!'])}
  else if(has(['bo','me'],w)){xung='Con xin chúc';wish=pick(['sinh nhật vui vẻ, luôn mạnh khỏe, bình an và hạnh phúc bên gia đình!','tuổi mới nhiều sức khỏe, mọi sự như ý, cả nhà luôn đầm ấm!'])}
  else if(has(['bac','chu','co','di','cau','thim','mo','duong','cha'],w)){xung='Cháu xin chúc';wish=pick(['sinh nhật vui vẻ, mạnh khỏe, bình an và hạnh phúc bên gia đình!','tuổi mới thật nhiều niềm vui, sức khỏe dồi dào, gia đình êm ấm!'])}
  else if(has(['anh','chi'],w)){xung='Em chúc';wish=pick(['sinh nhật vui vẻ, luôn khỏe mạnh, công việc thuận lợi, gia đình êm ấm!','tuổi mới nhiều niềm vui và thật nhiều may mắn!'])}
  else if(w==='em'){xung=(M?'Anh':'Chị')+' chúc';wish=pick(['sinh nhật vui vẻ, luôn khỏe mạnh, học tập và công việc thuận lợi!','tuổi mới nhiều niềm vui và thật nhiều may mắn!'])}
  else if(has(['con','chau','chat','chit'],w)){xung=w==='con'?(M?'Bố':'Mẹ')+' chúc':'Mình chúc';wish=age<15?pick(['sinh nhật vui vẻ, ăn ngoan chóng lớn, chăm học và luôn khỏe mạnh!','tuổi mới thật nhiều niềm vui, ăn ngoan ngủ ngon, học giỏi!']):pick(['sinh nhật vui vẻ, luôn khỏe mạnh, học tập và công việc thuận lợi!','tuổi mới nhiều niềm vui và thật nhiều may mắn!'])}
  else{xung='Cả nhà xin chúc';wish=pick(['sinh nhật vui vẻ, luôn mạnh khỏe và hạnh phúc!','tuổi mới thật nhiều niềm vui, sức khỏe và may mắn!'])}
  return `🎂 Hôm nay là sinh nhật ${lab} (${age} tuổi)!\n${xung} ${lab} ${wish} 🎉`}).join('\n\n')}
module.exports={loiChuc,botLabeler,scan,join,fmt,DAY,monthText,monthParts,nearest,mkKin,labeler,mkGen,onDay,dm,convertSolar2Lunar,convertLunar2Solar};
