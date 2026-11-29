# Use Case — QNU Certificate
- Admin: kết nối ví issuer; cấp đơn lẻ hoặc Excel; quản lý, tìm kiếm, lọc; thu hồi và xem lịch sử.
- Sinh viên: kết nối ví; xem chứng chỉ đang hiệu lực thuộc ví; chia sẻ link QR; tải PDF/PNG đối với chứng chỉ hiệu lực; xem thông báo.
- Verifier: không cần ví; nhập Token ID hoặc mở link/QR, chỉ hiển thị chứng chỉ đang hiệu lực có chữ ký hợp lệ; đối chiếu thông tin với hồ sơ.
- Cấp phát: nhập dữ liệu giả lập → ký thông điệp → xác nhận giao dịch Sepolia → đợi receipt. Excel xử lý từng dòng, có kiểm tra và retry.
- Thu hồi: issuer nhập lý do không chứa dữ liệu cá nhân, xác nhận giao dịch; giữ nguyên bản ghi, không tái sử dụng ID.
- Không dùng dịch vụ lưu trữ ngoài chuỗi. Dữ liệu công khai; chỉ demo. Hồ sơ mã hóa cũ không hỗ trợ đọc nội dung trong phiên bản hiện tại.

- Bản ghi đã thu hồi chỉ hiện trong quản trị; tra cứu công khai trả cùng thông báo như ID không tồn tại; sinh viên không thấy hồ sơ, thống kê hay thông báo của bản ghi đó. Dữ liệu trên chain vẫn công khai.
