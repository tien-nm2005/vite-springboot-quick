# US-14 Edit todo title directly from UI

## Original requirement and business rules

- Nguồn: issue #14 ("US-002: Edit todo title directly from UI"; body chỉ một dòng, không có comment) và `docs/backlogs.md` (US-002: FE ✅, BE "có API sẵn", E2E ✅, Low).
- Người dùng sửa tiêu đề todo ngay trên danh sách, không cần rời trang.
- Ràng buộc hiện có (từ code):
  - Backend: `PATCH /api/todos/{id}` đã hỗ trợ `title` (tối đa 200 ký tự, không rỗng/chỉ khoảng trắng); trường null = giữ nguyên. Id không tồn tại -> 404.
  - Frontend: `updateTodo(id, changes)` trong `frontend/src/api/todos.js` đã có; `App.jsx` hiển thị lỗi qua `role="alert"` và có bộ lọc ALL/ACTIVE/COMPLETED.
- Phạm vi: chủ yếu frontend (target `app`); không đổi API contract, không migration dữ liệu.

## Acceptance criteria (AC-01, Given / When / Then)

- **AC-01 Vào chế độ sửa**: Given danh sách có todo "Buy milk"; When người dùng nhấn đúp vào tiêu đề hoặc nút "✎"; Then tiêu đề chuyển thành ô nhập chứa "Buy milk", được focus, tối đa 200 ký tự.
- **AC-02 Lưu bằng Enter**: Given đang sửa; When đổi thành "Buy oat milk" và nhấn Enter; Then gọi `PATCH /api/todos/{id}` với `{title}`, ô nhập đóng và danh sách hiển thị tiêu đề mới không cần tải lại trang.
- **AC-03 Lưu khi mất focus**: Given đang sửa với nội dung hợp lệ đã thay đổi; When ô nhập mất focus; Then hành vi như AC-02.
- **AC-04 Hủy bằng Esc**: Given đang sửa; When nhấn Esc; Then thoát chế độ sửa, giữ tiêu đề cũ, không gọi API.
- **AC-05 Tiêu đề rỗng**: Given đang sửa; When xóa hết hoặc chỉ nhập khoảng trắng rồi lưu; Then không gọi API, hiển thị lỗi validation, giữ chế độ sửa và tiêu đề cũ không bị đổi.
- **AC-06 Không thay đổi**: Given đang sửa; When lưu mà nội dung (sau trim) bằng tiêu đề cũ; Then thoát chế độ sửa, không gọi API.
- **AC-07 Trim**: Given nhập "  Buy tea  "; When lưu; Then tiêu đề gửi đi và hiển thị là "Buy tea".
- **AC-08 Lỗi từ server**: Given PATCH thất bại (validation, 404, mạng); When lưu; Then hiển thị lỗi trong vùng `role="alert"` hiện có và danh sách không hiển thị tiêu đề sai.
- **AC-09 Giữ trạng thái khác**: Given todo đã completed hoặc đang ở bộ lọc ACTIVE/COMPLETED; When sửa tiêu đề; Then trạng thái completed không đổi và todo vẫn hiển thị đúng theo bộ lọc.
- **AC-10 Không hồi quy**: Toggle, xóa, thêm todo và bộ lọc hoạt động như trước; nhấn checkbox không kích hoạt chế độ sửa.
- **AC-11 Truy cập**: Ô nhập có aria-label và chế độ sửa dùng được bằng bàn phím.

## Edge cases, test scenarios and exclusions

- Edge: tiêu đề đúng 200 ký tự (hợp lệ), >200 bị chặn bởi `maxLength`; todo đã bị xóa ở nơi khác (404); nhấn Enter nhanh nhiều lần (chỉ một request); chỉ một todo được sửa tại một thời điểm.
- Kiểm thử đề xuất: component/E2E cho AC-01..AC-11; backend bổ sung test PATCH title rỗng/quá dài/404 nếu `TodoControllerTest` chưa có.
- Ngoại lệ (không làm): sửa trường khác, thay đổi API, undo/redo, sửa hàng loạt, lịch sử chỉnh sửa.

## Quyết định nghiệp vụ (PO đã đồng ý với đề xuất)

- Q1: Kích hoạt sửa bằng cả nhấn đúp và nút "✎" riêng.
- Q2: Mất focus (blur) tự lưu.
- Q3: Tiêu đề rỗng: hiện lỗi, giữ chế độ sửa, không gọi API.
