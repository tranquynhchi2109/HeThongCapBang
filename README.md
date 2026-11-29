<div align="center">
  <img src="public/qnu.svg" width="80" alt="QNU Certificate"/>
  <h1>QNU Certificate</h1>
  <p><strong>Hệ thống cấp phát và xác thực chứng chỉ số bằng Blockchain</strong></p>

[![Certificate CI](https://github.com/tranquynhchi2109/HeThongCapBang/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tranquynhchi2109/HeThongCapBang/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?logo=solidity)
![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627EEA?logo=ethereum)

</div>

## Giới thiệu

Đồ án học phần Blockchain và Ứng dụng, mô phỏng cấp chứng chỉ khóa học, lưu bản ghi trên Ethereum và xác thực công khai. Phiên bản đơn giản hóa chỉ cần React/Vite, MetaMask và Smart Contract Sepolia: không cần backend riêng, database hay IPFS.

> [!IMPORTANT]
> Chỉ sử dụng dữ liệu giả lập. Họ tên, khóa học, xếp loại, ví nhận và lý do thu hồi được lưu công khai trên Blockchain. Đây không phải hệ thống cấp văn bằng chính thức.

## Tính năng

| Nhà trường | Sinh viên | Nhà tuyển dụng |
| --- | --- | --- |
| Kết nối ví quản trị | Kết nối ví nhận | Tra cứu không cần ví |
| Cấp đơn lẻ hoặc Excel | Xem chứng chỉ đang hiệu lực của mình | Xác thực Token ID/QR |
| Thống kê, tìm kiếm, lọc | Tải PDF/PNG | Kiểm tra chữ ký và trạng thái |
| Thu hồi và lịch sử | Thông báo, chia sẻ link | Chỉ hiển thị chứng chỉ hợp lệ; phân biệt lỗi RPC |

## Kiến trúc

```mermaid
flowchart TD
    A["Admin"] --> UI["React · Vite · Tailwind"]
    S["Sinh viên"] --> UI
    V["Verifier"] --> UI
    UI --> E["Ethers.js"]
    E -->|Đọc qua JSON-RPC| C["Ethereum Sepolia · Certificate V2"]
    E --> W["MetaMask"]
    W -->|Ký và gửi giao dịch| C
    UI --> D["Canvas · PDF · PNG · QR"]
```

Smart Contract là registry chứng chỉ không chuyển nhượng, không triển khai đầy đủ ERC-721. Issuer là ví deploy; chữ ký EIP-191 ràng buộc chain, contract, issuer, ví nhận, ID và metadata. Thu hồi giữ lịch sử, ID không được tái sử dụng. QR dẫn đến bản ghi để đối chiếu nội dung, không xác thực byte của tệp PDF/PNG.

## Cài đặt

Cần Node.js 22.12+, Git, npm và MetaMask cho người cấp/nhận.

```bash
git clone https://github.com/tranquynhchi2109/HeThongCapBang.git
cd HeThongCapBang
npm ci
```

Nếu đã có contract V2 trên Sepolia, dùng lại địa chỉ và block triển khai; không cần deploy lại. Nếu chưa có, dùng [Remix](https://remix.ethereum.org/) compile `code.sol` với Solidity 0.8.20, optimizer 200 và EVM Shanghai, rồi deploy bằng ví thử nghiệm trên Sepolia.

Tạo `.env.local` tại thư mục gốc (PowerShell: `Copy-Item .env.example .env.local`). Thay địa chỉ và block bằng thông tin giao dịch deploy thực tế:

```dotenv
VITE_CONTRACT_ADDRESS=
VITE_SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
VITE_DEPLOYMENT_BLOCK=0
VITE_PUBLIC_URL=
```

Không đặt private key hoặc seed phrase vào bất kỳ biến VITE nào. `VITE_PUBLIC_URL` có thể để trống để tạo QR theo origin website.

```bash
npm run dev
```

Mở http://127.0.0.1:5173, kết nối ví issuer và cấp chứng chỉ mẫu. Chuyển sang ví sinh viên để nhận và xem. Bên xác thực chỉ cần Token ID hoặc QR.

## Deploy Vercel

1. Import repository từ GitHub tại https://vercel.com/new.
2. Framework Vite, Install Command `npm ci`, Build Command `npm run build`, Output Directory `dist` (đã khai báo trong vercel.json).
3. Điền `VITE_CONTRACT_ADDRESS`, `VITE_SEPOLIA_RPC_URL`, `VITE_DEPLOYMENT_BLOCK` trong Environment Variables. Có thể đặt `VITE_PUBLIC_URL` là URL cố định của website nếu cần.
4. Deploy; khi sửa biến môi trường hãy redeploy. Người dùng truy cập bằng link HTTPS, không cần máy chủ local.

Chưa xác nhận một lần deploy Vercel thực tế. Nếu RPC công khai bị giới hạn, dùng RPC Sepolia đáng tin cậy khác; mọi URL VITE đều công khai.

## Kiểm thử

```bash
npm ci
npm run build
npm run lint
npm run test:documents
forge test -vv
```

Integration và browser E2E dùng Anvil (Foundry) với tài khoản giả lập. Terminal riêng chạy:

```bash
anvil --host 127.0.0.1 --chain-id 11155111
```

Sau đó trên Linux/macOS hoặc WSL:

```bash
forge build
node test/integration.mjs
npm install --prefix /tmp/qnu-playwright --no-save playwright@1.56.1
/tmp/qnu-playwright/node_modules/.bin/playwright install chromium
PLAYWRIGHT_MODULE=/tmp/qnu-playwright/node_modules/playwright/index.mjs node test/browser.mjs
```

[Xem GitHub Actions](https://github.com/tranquynhchi2109/HeThongCapBang/actions). Báo cáo 27/11/2026 (52 PASS, 8 BLOCKED) thuộc bản có IPFS trước khi đơn giản hóa, không phải kết quả nghiệm thu bản mới. [CI lịch sử](https://github.com/tranquynhchi2109/HeThongCapBang/actions/runs/46035989422).

## Cấu trúc

```text
code.sol                       Smart Contract (giữ nguyên ABI)
src/components/                Giao diện theo vai trò
src/service/ethereum.ts        Giao dịch và RPC
src/service/verification.ts    Link xác thực
src/service/documents.ts       PDF, PNG và QR
test/                          Solidity, tài liệu, integration, E2E
vercel.json                    Build frontend
.env.example                   Cấu hình công khai
```

## Giới hạn và nguồn gốc

- Cấp hàng loạt Excel gửi từng giao dịch; không phải atomic batch.
- Admin là một ví duy nhất; không sử dụng dữ liệu thật hoặc tiền Mainnet.
- Nếu đã broadcast nhưng chưa nhận receipt, đối chiếu chain trước khi cấp lại.
- Hồ sơ mã hóa từ bản cũ vẫn tồn tại trên chain, nhưng bản này chỉ hiển thị trạng thái, không giải mã hoặc xuất nội dung đó. Có thể dùng commit cũ để truy xuất với khóa và dữ liệu lưu trữ còn sẵn.
- Chưa có kiểm toán độc lập chuyên sâu; không khẳng định bảo mật tuyệt đối.
- [Kiến trúc](docs/ARCHITECTURE.md) · [Smart Contract](smart-contract-explanation.md) · [Use Case](usecare.md).
- [Mã nguồn gốc](https://github.com/NguyenNgocHai2811/blockchain-certificat) và [nhánh original-backup](https://github.com/tranquynhchi2109/HeThongCapBang/tree/original-backup) được giữ nguyên. Chưa có tệp LICENSE riêng.

## Trang chủ và SEO
Trang chủ public được thiết kế riêng theo phong cách cổng dịch vụ học thuật, có tra cứu nhanh, quy trình, FAQ và responsive. Build tạo HTML prerender để crawler đọc được nội dung trước JavaScript; hydration chỉ áp dụng trang chủ, các route xác thực dùng render client. Metadata, canonical, Open Graph, WebSite JSON-LD, robots.txt và sitemap.xml được cấu hình theo https://hethongcapbang.vercel.app/. Nếu đổi domain, cập nhật index.html và hai crawler files. Chạy `npm run build && npm run test:seo` để kiểm tra. Không bảo đảm thứ hạng tìm kiếm hoặc điểm Lighthouse khi chưa đo thực tế.

## Giao diện thống nhất
Toàn bộ portal, workspace quản trị, hồ sơ sinh viên, xác thực, lịch sử và thông báo sử dụng hệ màu xanh rêu và font Noto Sans Variable tự lưu trữ (OFL-1.1, hỗ trợ tiếng Việt). Font tải qua Vite, không phụ thuộc CDN. Xuất PDF/PNG chờ font và chuẩn hóa Unicode NFC. Kiểm tra font và responsive bằng CI; không bảo đảm mọi thiết bị hiển thị giống nhau.

## Chính sách hiển thị chứng chỉ đã thu hồi
Chỉ khu vực quản trị hiển thị bản ghi đã thu hồi, lý do và lịch sử. Tra cứu công khai (kể cả khi đã kết nối ví) trả cùng kết quả `Không tìm thấy chứng chỉ` cho ID chưa cấp và ID đã thu hồi. Hồ sơ người học, số liệu và thông báo không hiển thị các chứng chỉ đó; kiểm tra lại trạng thái trước khi mở, tải hoặc chia sẻ, cập nhật khi focus và định kỳ. Đây là chính sách hiển thị, không phải bảo mật dữ liệu trên chain: bất kỳ ai vẫn có thể truy vấn dữ liệu và event công khai bằng RPC/explorer. Không dùng thông tin cá nhân thật; không thể xóa bản ghi hoặc các bản PDF đã tải.
