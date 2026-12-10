# TODO — Sprout (`sprout-web`)

Danh sách các đầu việc còn lại, tính năng nâng cao và các vấn đề cần giải quyết cho dự án **Sprout**.

---

## 1. Giai đoạn 5: Kiểm thử & Triển khai (Ưu tiên tiếp theo)

- [ ] **Component Tests (Vitest + React Testing Library):**
  - Test `CareToolbar`: chuyển chế độ `Tự động` / `Chỉnh tay`, công tắc `Ngày / Đêm`, đổi tốc độ `1x–360x`, đổi thời tiết.
  - Test `StatsPanel`: hiển thị đúng tuổi thọ (`ageHours / maxLifespanHours`), cảnh báo đất khô `< 25%`, xác nhận 2 bước khi reset cây.
  - Test `PlantViewport`: click vào cây mở bảng chỉ số nhanh, phím `Esc` đóng bảng.
- [ ] **E2E Tests (Playwright):**
  - Luồng gieo hạt → tưới nước / bón phân → reload trang kiểm tra dữ liệu vẫn giữ nguyên trong IndexedDB.
  - Chuyển đổi loài cây (*Sun Moss* ↔ *Night Fern*) và kiểu chậu.
- [ ] **Build & Deploy:**
  - Chạy `npm run build` kiểm tra bundle production trên máy host.
  - Cấu hình deploy lên **Vercel** hoặc **Cloudflare Pages**.

---

## 2. Tính năng Floragen Engine chưa khai thác (Backlog)

- [ ] **Hệ thống Hạt giống Thế hệ sau (`offspringSpecies`):**
  - Lưu lại các hạt `offspringSpecies` sinh ra từ sự kiện `seed_produced` và `emergency_seed_produced` vào IndexedDB.
  - Cho phép người dùng chọn gieo hạt F2 (mang đột biến và thích nghi thừa kế từ cây mẹ) thay vì chỉ gieo 2 loài mặc định.
- [ ] **Hiển thị Tính cách cá thể (`PlantPersonality`):**
  - Hiển thị trực quan `stubbornness` (lì lợm), `sensitivity` (nhạy cảm), `laziness` (ưa nghỉ) của cây đang trồng.
- [ ] **Hiển thị Ký ức & Sự thích nghi (`PlantMemory` & `PlantAdaptation`):**
  - Hiển thị mức thích nghi nhiệt độ/ánh sáng (`adaptedTempOffset`, `adaptedLightOffset`) và chuỗi giờ phát triển tốt (`thrivingStreakHours`).
- [ ] **Âm thanh môi trường (`audioLevel`):**
  - Hiện đang cố định ở mức `25`; cân nhắc thêm tùy chọn bật Microphone (opt-in) hoặc thanh chỉnh tay để tác động thật đến loài ưa yên tĩnh (*Night Fern*).

---

## 3. Tích hợp Trình duyệt & Trải nghiệm người dùng (Backlog)

- [ ] **Phát hiện mất mạng (`navigator.onLine`):**
  - Tự động tạm hoãn gọi API thời tiết `Thực tế` (Open-Meteo) khi trình duyệt đang offline.
- [ ] **Thông báo trình duyệt (`Notification API`, opt-in):**
  - Nhắc nhẹ khi đất quá khô (`soilMoisture < 20%`), cây nảy mầm, ra hoa hoặc bắt đầu héo.
- [ ] **Mở rộng chất lượng đất / Môi trường phần cứng:**
  - Cân nhắc thêm loại đất (đất mùn giữ ẩm vs đất cát) hoặc kết nối `mapSystemMetricsToEnvironment()` nếu phát triển thêm bản Desktop (Electron / Tauri).
