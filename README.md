# QNU Certificate — HeThongCapBang

Hệ thống cấp phát, quản lý và xác thực chứng chỉ Blockchain dành cho đồ án học phần. Bản nâng cấp độc lập từ [blockchain-certificat](https://github.com/NguyenNgocHai2811/blockchain-certificat); bản gốc tại nhánh `original-backup`.

## Chạy ứng dụng
Yêu cầu Node 22.12+, npm, MetaMask cho admin/sinh viên, ETH thử nghiệm Sepolia. Không dùng khóa hoặc tiền Mainnet.
```sh
npm ci
npm run dev
```
1. Compile và deploy **code.sol (V2)** bằng Remix, Solidity 0.8.20, optimizer 200, mạng Sepolia.
2. Sao chép `.env.example` thành `.env.local`. Điền địa chỉ contract, block triển khai thực tế và RPC phù hợp. Khởi động lại Vite.
3. Kết nối ví đã deploy để cấp phát, ví sinh viên để xem, hoặc mở trang xác thực không cần ví.

## Hồ sơ riêng tư trên IPFS
Mặc định form cấp phát chọn hồ sơ riêng tư. Chạy IPFS Kubo cục bộ: cài Kubo, chạy `ipfs init` (lần đầu), `ipfs daemon`. Kubo API mặc định ở 127.0.0.1:5001, gateway 127.0.0.1:8080. Không mở RPC ra internet. Vite dev/preview có middleware local-only POST /api/ipfs; không cần đưa API key lên frontend. Thiết lập `VITE_IPFS_GATEWAY=/api/ipfs/` khi demo offline. Nếu cần chia sẻ bên ngoài, duy trì node pin, cấu hình gateway truy cập được và `VITE_PUBLIC_URL` là địa chỉ verifier đã triển khai. Có thể host dist dưới HTTPS để xác thực đọc; upload private chỉ hoạt động qua bridge local được cung cấp, chưa có dịch vụ phát hành công khai.

AES-256-GCM mã hóa họ tên, khóa học, xếp loại trong trình duyệt. Blob mã hóa pin trên IPFS, CID và SHA-256 được đưa vào dữ liệu đã ký trên chain; khóa 256 bit chỉ có ở trình duyệt và file recovery. AAD ràng buộc chain, contract, Token ID. Không lưu dữ liệu rõ trên chain trong chế độ private. Ví nhận, timestamp, ID và CID vẫn công khai. Khóa truy cập là bearer secret: chỉ gửi riêng, lưu file recovery an toàn; mất khóa không thể phục hồi, đã chia sẻ không thể thu lại nội dung đã đọc. Không có cơ chế key escrow hoặc phân phối tự động. Bản ghi công khai cũ vẫn công khai. Việc thu hồi ngăn xác thực hợp lệ nhưng không xóa lịch sử hay ciphertext đã phát tán.

Chế độ công khai chỉ dùng dữ liệu giả để chạy demo không cần Kubo. Cấp hàng loạt Excel là tuần tự từng giao dịch, có kiểm tra ID và retry dòng lỗi; cần giữ các file khóa và đối chiếu giao dịch trước khi retry nếu mất RPC.

## Chức năng
- Admin: thống kê, tìm kiếm, lọc, cấp đơn / Excel, thu hồi có lý do, lịch sử.
- Sinh viên: tra cứu, mở hồ sơ bằng khóa, tải PDF/PNG có QR, chia sẻ link công khai hoặc chủ động chia sẻ khóa, thông báo đã đọc lưu trên thiết bị.
- Verifier: link/QR ràng buộc chain + contract + ID, phân biệt thiếu bản ghi, thu hồi, lỗi RPC, xác thực chữ ký; nếu có khóa thì kiểm tra hash và giải mã nội dung. QR chỉ xác thực bản ghi, không xác minh byte của tài liệu PDF/PNG đã chỉnh sửa; cần đối chiếu nội dung.
- Smart Contract V2 không chuyển nhượng, chống tái sử dụng ID, giữ trạng thái thu hồi. Không tuyên bố tuân thủ ERC-721.

## Kiểm thử
```sh
forge test -vv
npm ci
npm run build
node --test test/privacy.test.mjs test/documents.test.mjs
```
CI chạy compile, unit test, build và tích hợp service với Anvil. Xem tab Actions để biết kết quả từng commit. Chưa xác nhận triển khai Sepolia hoặc kiểm toán bảo mật chuyên sâu. Job browser-ipfs chạy trình duyệt Chromium và Kubo cục bộ; xem log của commit hiện tại để biết kết quả.
Tài liệu cũ trong original-backup chỉ mô tả phiên bản ban đầu; xem docs/ARCHITECTURE.md cho thiết kế hiện tại.

## Dependency security
SheetJS uses the official pinned 0.20.3 tarball (https://docs.sheetjs.com/docs/getting-started/installation/frameworks/) instead of the outdated npm xlsx 0.18.5. Review npm audit findings independently; upgrading one library is not a complete security audit. Only import trusted spreadsheets in this demo.
