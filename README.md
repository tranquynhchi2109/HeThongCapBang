# HeThongCapBang — QNU Blockchain Certificate

Bản nâng cấp độc lập từ [blockchain-certificat](https://github.com/NguyenNgocHai2811/blockchain-certificat), commit gốc `fe45f50a78114c60046ca36041388907233dfbdf`. Nhánh `original-backup` giữ nguyên nội dung gốc.

## Phiên bản hiện tại
React/Vite, Ethers v6, Solidity 0.8.20+, Sepolia. Smart Contract V2 là registry chứng chỉ không chuyển nhượng, không tuyên bố tuân thủ đầy đủ ERC-721. Chữ ký bao phủ metadata, người nhận, issuer, chain ID và địa chỉ contract. Thu hồi giữ nguyên metadata và ID, không được cấp lại ID cũ. Tra cứu công khai bằng RPC chỉ đọc.

## Chạy thử
1. Dùng Node.js phù hợp với Vite 7 (Node 20.19+ hoặc 22.12+).
2. `npm ci`
3. Deploy **code.sol V2** bằng Remix trên Ethereum Sepolia, bằng ví quản trị. Không sử dụng địa chỉ contract cũ.
4. Sao chép `.env.example` thành `.env.local`, điền `VITE_CONTRACT_ADDRESS`, RPC Sepolia (tùy chọn) và `VITE_DEPLOYMENT_BLOCK` (block triển khai, để tối ưu lịch sử).
5. `npm run dev`; `npm run build` tạo thư mục dist.

## Giới hạn và việc cần tiếp tục
- Chưa biên dịch/kiểm thử V2 và chưa deploy; cần kiểm tra bằng Remix trước khi dùng.
- Vite build transpile TypeScript, chưa có bước kiểm tra kiểu riêng.
- Chỉ dùng dữ liệu giả: tên, khóa học và xếp loại đang lưu công khai trên Sepolia. Chưa hoàn thành thiết kế off-chain bảo vệ dữ liệu cá nhân.
- IPFS, PDF/QR, mở rộng bộ test tự động, indexer sự kiện và giao diện mới chưa hoàn thành.
- Các tài liệu smart-contract-explanation.md và usecare.md thuộc bản cũ, xem nhánh original-backup để đối chiếu.
- Cấp từ Excel vẫn gửi từng giao dịch, không phải atomic batch. Không lưu private key trong frontend.
- Cần xác minh thực tế các luồng mint, revoke, verify, lỗi RPC và đổi ví.

## Kiểm thử contract
Đã thêm bộ test Foundry không phụ thuộc forge-std trong `test/Certificate.t.sol`. Cài Foundry rồi chạy `forge test -vv`. Các test chưa được thực thi trong môi trường hiện tại. Trước khi deploy cần kiểm tra cả compile và test; dùng dữ liệu mẫu, không dùng dữ liệu sinh viên thật.
