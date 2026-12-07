# Gia phả – triển khai Supabase + Vercel

1. **Supabase**: tạo project → SQL Editor → chạy `supabase.sql`. Vào Settings → API lấy *Project URL* và *anon key*. (Để thử nhanh, tắt "Confirm email" trong Authentication → Providers → Email.)
2. **index.html**: điền dòng `const CFG={url:'',key:''}` bằng URL và anon key. Để trống thì trang chạy chế độ cục bộ.
3. **Vercel**: đẩy cả thư mục này lên GitHub → Import vào Vercel (không cần build).
4. **Bot Zalo**: tạo bot tại bot.zaloplatforms.com, lấy token. Zalo không có API liệt kê `chat_id`: hãy đặt webhook, thêm bot vào nhóm, nhắn một câu và đọc `chat.id` trong dữ liệu webhook.
5. **Biến môi trường trên Vercel**: `SUPABASE_URL`, `SUPABASE_KEY` (anon key), `ZALO_BOT_TOKEN`, `ZALO_CHAT_ID`, `CRON_SECRET` (chuỗi ngẫu nhiên dài).

`vercel.json` đặt lịch: 8h sáng (giờ VN) hằng ngày nhắc sinh nhật/giỗ hôm nay và ngày mai; 8h sáng mùng 1 gửi tổng hợp cả tháng.

**Lưu ý bảo mật**: theo `supabase.sql`, ai cũng xem được dữ liệu, và mọi tài khoản đăng nhập đều sửa được toàn bộ. Muốn chặt hơn, đổi `using (true)` của chính sách `select` thành `to authenticated`, và thêm cột vai trò (admin) vào `profiles` để chỉ admin được ghi.

## Phân quyền (chạy `phan-quyen.sql`)
- **Thành viên**: thêm/sửa/xóa người thuộc "nhà" của mình = chính mình + con cháu + vợ/chồng của họ. Không được sửa người đời 1.
- **Admin**: sửa toàn bộ, kể cả đời 1, và dùng được mục Sao lưu/Nhập. Cấp Admin bằng câu lệnh `update profiles ...` ở cuối file `phan-quyen.sql`.
- Quyền được kiểm tra ở cả giao diện lẫn cơ sở dữ liệu (RLS), nên không thể vượt quyền bằng cách gọi API trực tiếp.
