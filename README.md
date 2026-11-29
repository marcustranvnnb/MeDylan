# MeDylan — Puzzle & Arcade Game Gallery

MeDylan là thư viện game giải đố & arcade song ngữ (Tiếng Việt / English) xây dựng bằng **Next.js App Router (Next.js 16)**, **React 19**, **TypeScript**, **Tailwind CSS**, và **Supabase**, sẵn sàng triển khai trên **Vercel**.

## Living Brain & Kiến trúc Tách Bạch

- **Living Brain (`brain/`)**: Đọc [`brain/INDEX.md`](./brain/INDEX.md) để nắm toàn bộ bản đồ hệ thống, quy tắc kiến trúc và theo dõi thay đổi qua `brain/TRACKER.md` + `brain/MANIFEST.json` (tự động đồng bộ qua `npm run brain:sync`).
- **Tách bạch Design System (`src/design/`)**: Toàn bộ CSS tokens, 5 theme palettes, SVG artwork, backdrop tối ưu GPU và các UI primitives dùng chung nằm riêng trong `src/design/` với **0 dependency** vào game engines hay Supabase.
- **Tối ưu Performance**: Code-splitting từng game bằng `next/dynamic`, `ThemeBackdropVisual` dùng `radial-gradient` + `contain: strict`, virtualized rows (`content-visibility: auto`) cho BXH & Lịch sử.

## Trò chơi tích hợp (7 Games)

1. **Sudoku Trí Tuệ** (`/games/sudoku`):
   - Sinh bảng 9×9 có nghiệm duy nhất theo 4 độ khó (`Dễ`, `Trung bình`, `Khó`, `Chuyên gia`).
   - Ghi chú ứng viên (Notes), Hoàn tác, phát hiện xung đột, và **Gợi ý thông minh** (Naked Single / Hidden Single / Kiểm tra lỗi).
2. **Tetris Arcade** (`/games/tetris`):
   - Cơ chế chuẩn SRS wall-kick, giữ khối Hold (`C`), bóng chiếu Ghost, 4 độ khó, điều khiển phím + cảm ứng.
   - **AI Best-Move Hint** (`H`) tính toán vị trí đặt khối tối ưu theo điểm xóa hàng và độ phẳng.
3. **Xếp Gạch Chiến Dịch** (`/games/block-blast`):
   - Lưới 8×8 với **15 màn Chiến dịch** (mục tiêu Điểm, Hàng, Ngọc Gem, Băng Ice, Đá Stone) + chế độ **Vô tận**.
   - Cửa hàng nâng cấp bằng Xu: **Búa phá ô**, **Xoay khối 90°**, **Bom 3×3**, **Đổi khay**, **Nam châm Xu**, kèm **Gợi ý nước đi tối ưu**.
4. **Bắn Gạch Chiến Dịch** (`/games/brick-breaker`):
   - **15 màn Chiến dịch** với gạch Thường, Giáp, TNT nổ dây chuyền, Gạch Xu, Thép và Boss Lõi + chế độ **Vô tận**.
   - Xưởng nâng cấp: **Thanh đỡ mở rộng**, **Lõi bóng sức mạnh**, **Pháo Laser (Q)**, **Lõi Đa bóng (E)**, **Khiên & Sinh mệnh (W)**, cùng **Tia ngắm gợi ý chiến thuật (H)**.
5. **2048 Hợp Nhất** (`/games/2048`):
   - Lưới 4×4 theo 4 mốc mục tiêu (`1024`, `2048`, `2048+`, `4096`), Hoàn tác theo độ khó, vuốt cảm ứng + phím, chế độ chơi tiếp vô tận sau khi đạt mốc, và **AI Best-Direction Hint** (`H`).
6. **Dò Mìn Chiến Thuật** (`/games/minesweeper`):
   - 4 kích thước lưới (`9×9`, `12×12`, `16×16/45`, `16×16/62`), bảo vệ vùng an toàn 3×3 ở lượt mở đầu, mở loang BFS, mở nhanh Chord, chế độ cắm cờ cho mobile, và **Gợi ý suy luận chắc chắn** (`H`).
7. **Lật Thẻ Trí Nhớ 3D** (`/games/memory-match`):
   - 4 kích thước bảng (`6` đến `12` cặp thẻ 3D), đếm ngược ghi nhớ ban đầu, nhân điểm Combo liên hoàn, đo độ chính xác, và **Gợi ý cặp thẻ trùng** (`H`).

## Giao diện & Tính năng Hệ thống

- **5 Theme nền chuyển mượt**: `Midnight Arcade`, `Cozy Paper` (sáng), `Synthwave Sunset`, `Forest Zen`, `Deep Ocean`.
- **Xác thực Email & Google (Gmail) OAuth** qua Supabase Auth.
- **Chơi Khách + Đồng bộ Đám mây**: Lưu lịch sử chơi, tiến trình chiến dịch, nâng cấp và bản lưu tạm giữa ván ở chế độ Khách và đồng bộ lên Supabase khi đăng nhập.
- **Bảng xếp hạng chia theo Game & Độ khó** (`/leaderboard`).

---

## Cấu hình, Kiểm tra & Deploy lên Vercel

1. Cài đặt dependencies:
   ```bash
   npm install
   ```
2. Biến môi trường trong `.env.local` (xem mẫu `.env.example`).
3. Chạy kiểm tra toàn diện trước khi push/deploy:
   ```bash
   npm run verify
   ```
4. Deploy lên Vercel:
   - Kết nối repo GitHub với Vercel hoặc chạy `npx vercel --prod`.
   - Thêm các biến môi trường `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, và (tuỳ chọn) `NEXT_PUBLIC_SITE_URL` trong **Vercel Project Settings → Environment Variables**.
   - Thêm domain Vercel (`https://<your-domain>.vercel.app/**`) vào **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
