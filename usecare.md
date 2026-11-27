# Đặc tả use case — QNU Certificate
| Tác nhân | Chức năng |
|---|---|
| Admin | Kết nối ví issuer, thống kê, cấp đơn / Excel, tìm kiếm và thu hồi, lịch sử |
| Sinh viên | Kết nối ví, tra cứu theo chủ sở hữu, mở hồ sơ riêng tư, tải PDF/PNG, chia sẻ, thông báo |
| Verifier | Tra cứu không cần ví, kiểm tra trạng thái/chữ ký, mở hồ sơ được chia sẻ |

## UC1: Cấp đơn
Admin kết nối MetaMask Sepolia → nhập dữ liệu hợp lệ và ID chưa dùng → chọn private hoặc public demo → với private mã hóa tại browser, lưu ciphertext trên Kubo, tải file recovery → ký metadata và gửi giao dịch → chờ xác nhận → chia sẻ khóa riêng cho người nhận. Lỗi IPFS, ID trùng, ví sai, mạng sai hoặc chữ ký bị từ chối: báo lỗi, không thông báo thành công.
## UC2: Cấp nhiều
Tải Excel mẫu → nhập 1–500 dòng, kiểm tra định dạng, ví, ID trùng → chọn chế độ → ký từng giao dịch → báo kết quả từng dòng, tải danh sách link riêng tư. Thành công không rollback, retry chỉ các dòng chưa thành công; đối chiếu chain nếu trạng thái giao dịch không rõ.
## UC3: Thu hồi
Admin lọc và chọn bản ghi Active → nhập lý do không chứa dữ liệu cá nhân → ký giao dịch → bản ghi chuyển Revoked, lưu lịch sử, không cấp lại ID.
## UC4: Xác thực
Nhập ID hoặc mở QR/link ràng buộc contract và chain → đọc RPC độc lập → phân biệt hợp lệ, không tồn tại, thu hồi, chữ ký lỗi, RPC lỗi. Nếu private, nhập khóa để tải ciphertext, đối chiếu SHA-256 và giải mã. Không dùng QR để khẳng định file tài liệu không bị chỉnh sửa; đối chiếu nội dung.
## UC5: Hồ sơ sinh viên
Kết nối ví → đọc ID theo owner → lọc trạng thái → mở chi tiết → nhập khóa riêng tư nếu cần → kiểm tra lại trạng thái trước khi xuất PDF/PNG. Link công khai không chứa khóa; link có khóa chỉ chia sẻ chủ động.
## UC6: Thông báo
Đọc event cấp/thu hồi theo địa chỉ sinh viên, đánh dấu đã đọc trên thiết bị; không phải push notification phía server.
## Giới hạn
Dùng dữ liệu giả. IPFS bridge chỉ local; không cung cấp dịch vụ upload công khai. Không có key recovery tập trung, không có nhiều issuer, chưa hỗ trợ xác thực byte-for-byte PDF. Xem README và docs/ARCHITECTURE.md.
