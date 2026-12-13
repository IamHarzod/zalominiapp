# Z-Attend SaaS — Hệ thống Điểm danh Thông minh trên Zalo Mini App

**Z-Attend SaaS** là nền tảng quản lý điểm danh sinh viên tích hợp **Zalo Mini App**, **Web Dashboard cho Giảng viên** và **AI (Google Gemini 2.5 Flash)**. Hệ thống giải quyết triệt để tình trạng điểm danh hộ thông qua cơ chế **chống gian lận 3 lớp** (QR động xoay mỗi 10 giây, xác thực khoảng cách GPS Haversine, khóa cứng định danh thiết bị) và tự động hóa quy trình duyệt đơn xin nghỉ phép.

---

## Tính năng nổi bật

### 1. Zalo Mini App (Sinh viên)
- **Định danh chống điểm danh hộ**: Đăng nhập bằng tài khoản Zalo, khóa cứng tam giác định danh `Zalo User ID + MSSV + SĐT`.
- **Điểm danh QR động + GPS**: Quét mã QR trên màn chiếu giảng viên, tự động xác thực tọa độ GPS trong bán kính phòng học và phân loại `Đúng giờ` / `Đi muộn`.
- **Quản lý lớp học phần**: Tìm kiếm, đăng ký lớp học phần và xem danh sách lớp đã ghi danh.
- **Lịch sử chuyên cần & cảnh báo AI**: Xem tỷ lệ tham gia theo từng môn học, thanh tiến độ đa đoạn (`Có mặt` / `Đi muộn` / `Vắng`) và mức cảnh báo nguy cơ cấm thi.
- **Đơn xin nghỉ phép thông minh**: Nộp đơn kèm ảnh giấy khám bệnh/minh chứng (tự động nén ảnh phía client) để Gemini 2.5 Flash OCR và hỗ trợ giảng viên duyệt nhanh.
- **Hồ sơ cá nhân**: Cập nhật ảnh đại diện, trường, lớp hành chính, khóa học.

### 2. Web Dashboard (Giảng viên)
- **Màn chiếu QR động Realtime**: Mở/đóng phiên điểm danh, phát mã QR tự động đổi mới mỗi 10 giây (cửa sổ trễ 5 giây trên Redis TTL 15s) qua Socket.IO.
- **Theo dõi điểm danh trực tiếp**: Cập nhật tức thì sinh viên vừa quét mã kèm khoảng cách GPS; hỗ trợ điểm danh thủ công và Import/Export danh sách lớp bằng file Excel (`.xlsx`).
- **Dự báo cấm thi bằng AI**: Phân tích chuyên cần toàn lớp bằng Gemini 2.5 Flash, chấm điểm rủi ro (`SAFE` / `WARNING` / `CRITICAL`) và soạn sẵn tin nhắn nhắc nhở.
- **Duyệt đơn xin nghỉ phép**: Đối chiếu ảnh minh chứng gốc với dữ liệu trích xuất tự động (cơ sở y tế, tên bệnh nhân, chẩn đoán, ngày khám, độ tin cậy) và duyệt/từ chối 1 chạm.

### 3. Backend API (NestJS)
- **Chống gian lận & spam**: Redis Distributed Lock (3 giây), kiểm tra ghi danh lớp, xác thực QR Token trên Redis, công thức Haversine kiểm tra khoảng cách, chống điểm danh trùng.
- **Mở khóa thiết bị**: Hỗ trợ giảng viên/admin mở khóa liên kết Zalo khi sinh viên đổi điện thoại.

---

## Kiến trúc & Công nghệ

| Thành phần | Công nghệ chính | Cổng mặc định |
| :--- | :--- | :--- |
| **Backend API & WebSocket** | NestJS, TypeORM, Socket.IO, JWT, `@google/genai` | `http://localhost:4000/api/v1` |
| **Lecturer Web Dashboard** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide, SheetJS (`xlsx`) | `http://localhost:5173` |
| **Student Zalo Mini App** | React 18, TypeScript, Vite, ZaUI (`zmp-ui`), `zmp-sdk`, Jotai, Tailwind CSS | `http://localhost:3000` |
| **Cơ sở dữ liệu** | MySQL 8.0 (Docker) | `localhost:3306` |
| **Cache & Distributed Lock** | Redis 7 Alpine (Docker) | `localhost:6379` |

---

## Cấu trúc thư mục

```text
zalominiapp/
├── start-z-attend.bat                 # Script khởi chạy nhanh toàn bộ stack trên Windows
├── .agents/skills/                    # Workspace skills (dev workflow, ZaUI design, deploy, NestJS)
└── z-attend-saas/
    ├── docker-compose.yml             # MySQL 8.0 & Redis 7
    ├── .env.example                   # Mẫu biến môi trường dùng chung
    ├── backend/                       # NestJS REST API + Socket.IO + Gemini AI
    │   └── src/
    │       ├── entities/              # 8 TypeORM entities
    │       └── modules/               # auth, zalo, classrooms, attendance, leave-requests, ai-assistant, redis
    ├── lecturer-dashboard/            # Web Dashboard cho Giảng viên (React + Vite)
    └── student-mini-app/
        └── z-attend/                  # Zalo Mini App cho Sinh viên (ZaUI + zmp-sdk)
```

---

## Mô hình cơ sở dữ liệu (ERD)

```mermaid
erDiagram
    users ||--o{ classrooms : "quản lý (lecturer_id)"
    users ||--o{ class_enrollments : "đăng ký (student_id)"
    classrooms ||--o{ class_enrollments : "có sinh viên"
    classrooms ||--o{ attendance_sessions : "tổ chức buổi học"
    attendance_sessions ||--o{ attendance_records : "ghi nhận điểm danh"
    users ||--o{ attendance_records : "điểm danh"
    users ||--o{ leave_requests : "gửi đơn"
    users |o--o{ leave_requests : "duyệt đơn (reviewer_id)"
    classrooms ||--o{ leave_requests : "thuộc lớp"
    users ||--o{ transactions : "thanh toán"
    subscription_plans ||--o{ transactions : "gói dịch vụ"
```

---

## Hướng dẫn cài đặt & Khởi chạy

### Yêu cầu môi trường
- **Node.js** `>= 20` và **npm**
- **Docker Desktop** (chạy MySQL 8.0 & Redis 7)
- **ZMP CLI** (`npm i -g zmp-cli`) nếu deploy lên Zalo Mini App Center
- **Ngrok** (hoặc Cloudflare Tunnel) nếu test trên điện thoại Zalo thật

### Bước 1: Cấu hình biến môi trường
1. Sao chép file mẫu cấu hình tại thư mục `z-attend-saas/`:
   ```powershell
   Copy-Item z-attend-saas\.env.example z-attend-saas\.env
   ```
2. Cập nhật các thông số trong `z-attend-saas/.env` (`PORT=4000`, `JWT_SECRET`, `ZALO_APP_ID`, `ZALO_APP_SECRET`, `GEMINI_API_KEY`).
3. Kiểm tra file `z-attend-saas/student-mini-app/z-attend/.env`:
   ```env
   APP_ID=<ZALO_MINI_APP_ID>
   VITE_API_URL=http://localhost:4000/api/v1
   ```
   *(Khi test trên điện thoại thật, đổi `VITE_API_URL` sang domain HTTPS của Ngrok/Tunnel và khai báo vào **Request Domain** trên `mini.zalo.me`.)*

### Bước 2: Cài đặt dependencies
```powershell
cd z-attend-saas/backend; npm install
cd ../lecturer-dashboard; npm install
cd ../student-mini-app/z-attend; npm install
```

### Bước 3: Khởi chạy nhanh trên Windows (1-Click)
Mở Docker Desktop, sau đó nháy đúp file **`start-z-attend.bat`** ở thư mục gốc để tự động bật MySQL, Redis, Backend (`4000`), Lecturer Dashboard (`5173`), Student Mini App (`3000`) và Ngrok.

### Hoặc khởi chạy thủ công từng dịch vụ
```powershell
# 1. Hạ tầng Docker (MySQL & Redis)
cd z-attend-saas
docker compose up -d

# 2. NestJS Backend (Port 4000)
cd z-attend-saas/backend
npm run start:dev

# 3. Lecturer Web Dashboard (Port 5173)
cd z-attend-saas/lecturer-dashboard
npm run dev

# 4. Student Zalo Mini App (Port 3000)
cd z-attend-saas/student-mini-app/z-attend
npm start
```

---

## Kiểm thử & Build

```powershell
# Unit tests & build Backend
cd z-attend-saas/backend
npm run build; npm test

# Build Lecturer Dashboard
cd z-attend-saas/lecturer-dashboard
npm run build

# Build & Deploy Zalo Mini App lên kênh Testing
cd z-attend-saas/student-mini-app/z-attend
npm run build
npm run deploy
```
