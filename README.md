# Gia phả – triển khai Supabase + Vercel

1. **Supabase**: tạo project → SQL Editor → chạy `supabase.sql`. Vào Settings → API lấy *Project URL* và *anon key*. (Để thử nhanh, tắt "Confirm email" trong Authentication → Providers → Email.)
2. **index.html**: điền dòng `const CFG={url:'',key:''}` bằng URL và anon key. Để trống thì trang chạy chế độ cục bộ.
3. **Vercel**: đẩy cả thư mục này lên GitHub → Import vào Vercel (không cần build).
4. **Bot Zalo**: tạo bot tại bot.zaloplatforms.com, lấy token. Zalo không có API liệt kê `chat_id`: hãy đặt webhook, thêm bot vào nhóm, nhắn một câu và đọc `chat.id` trong dữ liệu webhook.
5. **Biến môi trường trên Vercel**: `SUPABASE_URL`, `SUPABASE_KEY` (anon key), `ZALO_BOT_TOKEN`, `ZALO_CHAT_ID`, `CRON_SECRET` (chuỗi ngẫu nhiên dài).

`vercel.json` đặt lịch gửi nhóm Zalo (luôn lúc 8h sáng giờ VN). Mỗi tin chia hai phần: **Giỗ trước, sinh nhật sau**, ngăn cách bằng dòng `___`; phần nào không có sự kiện thì bỏ, không có gì thì không gửi:
- **Mùng 1 hằng tháng**: thông báo giỗ và sinh nhật cả tháng.
- **Thứ 2 hằng tuần**: nhắc lại **giỗ của tuần sau** (tức nhắc vào thứ 2 của tuần trước tuần có giỗ) và **sinh nhật của tuần này**.

Thử không gửi: mở `/api/nhac?scope=month&dry=1` hoặc `/api/nhac?scope=week&force=1&dry=1` kèm header `Authorization: Bearer <CRON_SECRET>` để xem nội dung.

**Lưu ý bảo mật**: theo `supabase.sql`, ai cũng xem được dữ liệu, và mọi tài khoản đăng nhập đều sửa được toàn bộ. Muốn chặt hơn, đổi `using (true)` của chính sách `select` thành `to authenticated`, và thêm cột vai trò (admin) vào `profiles` để chỉ admin được ghi.

## Phân quyền (chạy `phan-quyen.sql`)
- **Thành viên**: thêm/sửa/xóa trong gia đình nhỏ của mình = chính mình + vợ/chồng + con. Không được sửa người đời 1.
- **Admin**: sửa toàn bộ, kể cả đời 1, và dùng được mục Sao lưu/Nhập. Cấp Admin bằng câu lệnh `update profiles ...` ở cuối file `phan-quyen.sql`.
- Quyền được kiểm tra ở cả giao diện lẫn cơ sở dữ liệu (RLS), nên không thể vượt quyền bằng cách gọi API trực tiếp.

## Bot trả lời khi được hỏi (webhook)
Người trong nhóm @ tên bot và hỏi, ví dụ "tháng này có sự kiện gì", "tháng sau có sự kiện gì", "tháng 5 có sự kiện gì". Bot liệt kê giỗ (trước), sinh nhật (sau), ngăn cách bằng `___`. Tháng không có sự kiện thì bot chỉ nêu tháng dương lịch gần nhất có sự kiện, không nêu tên sự kiện.

1. Thêm file: `lib/gp.js` (thư mục `lib` nằm ở gốc repo, cùng cấp với `api`), `api/zalo.js`, `api/setwebhook.js`, và thay `api/nhac.js` (bản mới dùng `lib/gp.js`, thiếu file này thì nhắc tự động sẽ lỗi). Xóa `api/chatid.js` (không dùng cùng lúc với webhook).
2. Vercel → Environment Variables: thêm `ZALO_WEBHOOK_SECRET` = chuỗi chữ và số dài 8–256 ký tự do bạn tự đặt. Redeploy.
3. Đăng ký webhook: mở `https://<domain>/api/setwebhook?s=<CRON_SECRET>&action=set`. Xem trạng thái: `&action=info`. Gỡ: `&action=delete`. (Hoặc đặt trong trang quản lý bot Zalo: Webhook URL `https://<domain>/api/zalo`, Secret Token trùng `ZALO_WEBHOOK_SECRET`, bật sự kiện `message.text.received`.)
4. Bot chỉ trả lời trong các nhóm/cuộc trò chuyện có mã nằm trong `ZALO_CHAT_ID`; nơi khác bị bỏ qua để không lộ dữ liệu gia đình.

### Xưng hô theo người hỏi
Bot gọi các thành viên theo vai vế của người hỏi (Cụ, Bố, Mẹ, Bác, Chú, Cô, Dì, Anh, Chị, Em, Con, Cháu…), giống tab "Nhắc lịch" trên trang web.
1. Supabase → SQL Editor → chạy `zalo-lien-ket.sql`.
2. Vercel → thêm biến `SUPABASE_SERVICE_KEY` = khóa **secret** của Supabase (Project Settings → API Keys, dạng `sb_secret_...`). Chỉ đặt ở Vercel, TUYỆT ĐỐI không đưa vào `index.html`. Rồi Redeploy.
3. Mỗi người nhắn bot một lần: `tôi là <họ tên đầy đủ>` (trùng tên thì thêm `sinh <năm>`). Bỏ liên kết: `hủy liên kết`.
4. Thử không gửi tin: `/api/zalo?s=<khóa>&q=thang%20nay%20co%20su%20kien%20gi&as=Nguyễn%20Văn%20Minh`

### Bot hiểu câu hỏi tự nhiên bằng AI (Gemini)
AI chỉ **hiểu câu hỏi**; ngày giỗ, sinh nhật, vai vế đều do mã tính từ dữ liệu của bạn. Dữ liệu gia đình không gửi cho AI, chỉ gửi câu hỏi của người dùng.
1. Lấy khóa miễn phí tại aistudio.google.com (Get API key).
2. Vercel → thêm biến `GEMINI_API_KEY` = khóa đó. (Tùy chọn: `GEMINI_MODEL`, mặc định `gemini-2.5-flash`; muốn nhanh hơn dùng `gemini-2.5-flash-lite`.) Redeploy.
3. Kiểm tra: `/api/zalo?s=<khóa>&diag=1` → mục `gemini` phải có `"ok": true`.
4. Thử không gửi tin: `/api/zalo?s=<khóa>&q=cuoi%20tuan%20nay%20co%20gi&as=Nguyễn%20Văn%20Minh`
Hỏi được: hôm nay / ngày mai / tuần này / tuần sau / cuối tuần / N ngày tới / tháng N; "giỗ ông nội bao giờ", "sinh nhật chú Dũng". Gemini lỗi hoặc hết hạn mức thì bot tự quay về cách cũ (tháng này / tháng sau / tháng N).

### Bot xưng hô như thành viên đời n-1
Tin gửi cả nhóm (đầu tháng, thứ 2) và câu trả lời cho người chưa liên kết gọi các thành viên theo vai vế của một người đại diện thuộc **đời n-1** (n = số đời hiện có): người lớn nhất theo vai vế (trưởng) của đời đó. Muốn chọn người khác làm đại diện, thêm biến `ZALO_BOT_NGUOI` = họ tên đầy đủ của người đó rồi Redeploy. Người đã liên kết vẫn được gọi theo vai vế của chính họ.

### Hỏi thông tin về từng người
Hỏi được: "Nguyễn Văn Hùng là ai", "chú Dũng là ai", "tôi là ai", "mẹ tôi sinh năm nào", "Hạnh bao nhiêu tuổi", "chú Dũng mất ngày nào", "bố của Hạnh là ai", "con của ông Hùng", "anh chị em của Hạnh", "tôi gọi Hạnh là gì", "sinh nhật mẹ ngày nào". Không có `GEMINI_API_KEY` thì bot vẫn hiểu các dạng "X là ai", "sinh nhật X", "giỗ X". Dùng vai vế ("mẹ", "chú Dũng", "ông nội") cần người hỏi đã nhắn "tôi là <họ tên>".

Đặt `ZALO_BOT_NGUOI` = `off` để tạm tắt cách xưng hô như đời n-1 (tin chung và người chưa liên kết chỉ ghi tên, người từ 70 tuổi trở lên ghi "Cụ").

### Chat riêng với bot
Bot chỉ trả lời chat riêng của người **đã liên kết** (nhắn "tôi là <họ tên>" trong nhóm gia đình trước). Người lạ nhắn riêng sẽ chỉ nhận một câu hướng dẫn và không xem được dữ liệu. Muốn cho một chat riêng cụ thể dùng ngay không cần liên kết, thêm mã chat đó vào `ZALO_CHAT_ID`.

### Thêm nhóm Zalo thứ 2 trở đi
- Thêm bot vào nhóm, @ bot và nhắn `mã nhóm` để bot trả về mã của nhóm đó.
- Muốn nhóm chỉ để hỏi đáp (không nhận tin nhắc tự động): thêm mã vào biến `ZALO_CHAT_HOI` (nhiều nhóm cách nhau dấu phẩy). Muốn nhóm vừa hỏi đáp vừa nhận nhắc lịch: thêm vào `ZALO_CHAT_ID`. Rồi Redeploy.
- Người đã nhắn "tôi là …" ở nhóm 1 không cần liên kết lại (liên kết gắn với tài khoản Zalo, không gắn với nhóm). Mọi thành viên trong nhóm được thêm đều hỏi được dữ liệu gia phả, nên chỉ thêm nhóm bạn tin tưởng.

### Khi bot không trả lời ở một nhóm
1. Nhắn `mã nhóm` trong nhóm đó. Bot trả "Mã của chat này: …" nghĩa là nhóm đã được phép; trả "Mã của nhóm này: … Quản trị viên thêm mã này…" nghĩa là mã chưa có (hoặc sai) trong `ZALO_CHAT_ID`/`ZALO_CHAT_HOI`, hoặc chưa Redeploy; không trả lời gì thì bot không nhận được tin của nhóm.
2. `/api/zalo?s=<khóa>&diag=1&chat=<mã nhóm>`: xem danh sách mã bot đang hiểu (`chat_cho_phep`) và nhóm đó có được phép không (`chat_nay_duoc_phep`).
3. Vercel → Logs: mỗi tin Zalo gửi tới đều ghi một dòng `zalo-webhook` (mã nhóm, loại chat); lỗi ghi `zalo-loi`.

### Tin nhắc thứ 2 hằng tuần
Gồm: LỊCH GIỖ tuần này, LỊCH GIỖ tuần sau, rồi `___`, rồi SINH NHẬT tuần này. Muốn bỏ phần "giỗ tuần này" (chỉ nhắc giỗ của tuần sau) đặt biến `NHAC_GIO_TUAN_NAY` = `0`. Xem thử một thứ 2 bất kỳ không gửi tin: `/api/nhac?scope=week&dry=1&ngay=2027-01-04&s=<khóa>`.

### Bot trả lời vui vẻ khi được tag
Câu ngoài gia phả (chào hỏi, cảm ơn, đùa vui, kiến thức phổ thông…) được Gemini trả lời ngắn, thân mật, không bịa thông tin gia đình. Cần `GEMINI_API_KEY`. Tắt bằng biến `ZALO_BOT_VUI` = `0` (khi đó bot gợi ý các câu hỏi mẫu như trước). Gemini chỉ nhận nội dung câu hỏi, không nhận dữ liệu gia phả.

### Chúc mừng sinh nhật đúng ngày lúc 15h
- `/api/nhac?scope=chuc` gửi lời chúc vào các nhóm trong `ZALO_CHAT_ID` cho những người có sinh nhật hôm nay (người còn sống, 29/02 thì chúc ngày 28/02 ở năm không nhuận). Ngày không ai sinh nhật thì không gửi gì.
- Bot xưng hô như **người thấp nhất (út) theo vai vế trong đời n-1** (n = số đời hiện có): với "Bác" thì xưng "Cháu kính chúc", với "Anh/Chị" thì "Em chúc", với "Bố/Mẹ" thì "Con xin chúc"… Muốn chọn người khác làm người nói, đặt `ZALO_BOT_NGUOI` = họ tên đầy đủ; đặt `off` thì chúc không có danh xưng.
- `vercel.json` có đúng 2 cron (gói Hobby chỉ cho 2): `scope=auto` lúc 8h (mùng 1 gửi tin tháng, thứ 2 gửi tin tuần) và `scope=chuc` lúc 15h (08:00 UTC). Gói Hobby chạy cron trong vòng 1 giờ quanh giờ đặt, nên lời chúc có thể đến từ 15:00 đến 15:59.
- Muốn đúng 15:00: bỏ dòng cron `scope=chuc` khỏi `vercel.json`, rồi dùng dịch vụ hẹn giờ ngoài (ví dụ cron-job.org, miễn phí) gọi `https://<domain>/api/nhac?scope=chuc&s=<CRON_SECRET>` mỗi ngày 15:00, múi giờ Asia/Ho_Chi_Minh. Đừng dùng cả hai cách cùng lúc, vì sẽ chúc hai lần.
- Xem thử không gửi: `/api/nhac?scope=chuc&dry=1&ngay=2027-03-05&s=<khóa>`. Gửi thử vào một nhóm: bỏ `dry=1`, thêm `&to=<mã nhóm>`.
