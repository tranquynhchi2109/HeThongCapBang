<div align="center">
  <img src="public/qnu.svg" width="88" height="88" alt="QNU Certificate project mark" />
  <h1>QNU Certificate</h1>
  <p><strong>Hệ thống cấp phát, quản lý và xác thực chứng chỉ số bằng Blockchain</strong></p>
  <p>HeThongCapBang · Đồ án Blockchain và Ứng dụng · Trường Đại học Quy Nhơn</p>

  [![Certificate CI](https://github.com/tranquynhchi2109/HeThongCapBang/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tranquynhchi2109/HeThongCapBang/actions/workflows/ci.yml)
  ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
  ![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?logo=solidity)
  ![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627EEA?logo=ethereum)
  ![IPFS](https://img.shields.io/badge/IPFS-Kubo-65C2CB?logo=ipfs&logoColor=white)
  ![Node](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=node.js&logoColor=white)

  [Giới thiệu](#giới-thiệu) · [Tính năng](#tính-năng) · [Kiến trúc](#kiến-trúc) · [Cài đặt](#cài-đặt) · [Kiểm thử](#kiểm-thử)
</div>

---

## Giới thiệu

QNU Certificate là ứng dụng phi tập trung (DApp) mô phỏng quy trình cấp chứng chỉ khóa học, quản lý trạng thái và xác minh thông tin do đơn vị cấp phát công bố. Smart Contract là nguồn dữ liệu về quyền cấp, chữ ký, chủ sở hữu và trạng thái chứng chỉ; IPFS hỗ trợ lưu hồ sơ đã mã hóa ngoài chuỗi.

**Mục tiêu:** giảm phụ thuộc vào xác minh thủ công, phát hiện dữ liệu hồ sơ bị sửa, bảo toàn lịch sử cấp/thu hồi và cho phép bên thứ ba tra cứu mà không cần ví Ethereum.

> [!NOTE]
> Đây là đồ án học phần, không phải cổng cấp văn bằng chính thức của trường. Chỉ sử dụng dữ liệu giả lập. Luồng demo đã nghiệm thu trên Anvil và Kubo cục bộ; triển khai Sepolia công khai và MetaMask extension thật vẫn cần xác nhận.

## Tính năng

| Nhà trường / Admin | Sinh viên | Nhà tuyển dụng / Verifier |
| :--- | :--- | :--- |
| Kết nối ví issuer | Kết nối ví sở hữu chứng chỉ | Tra cứu không cần ví |
| Dashboard thống kê | Danh sách và chi tiết hồ sơ | Xác thực bằng Token ID hoặc QR |
| Cấp đơn lẻ hoặc nhập Excel | Giải mã hồ sơ bằng khóa được chia sẻ | Kiểm tra chữ ký và trạng thái |
| Cấp công khai hoặc riêng tư | Tải PDF, PNG kèm QR | Giải mã và đối chiếu hồ sơ riêng tư |
| Tìm kiếm, lọc, phân trang | Chia sẻ link có/không có khóa | Phân biệt thu hồi, không tồn tại, lỗi RPC |
| Thu hồi có lý do, lịch sử giao dịch | Thông báo cấp/thu hồi, đánh dấu đã đọc | Kiểm tra đúng contract và chain của link |

### Trạng thái chứng chỉ

```mermaid
stateDiagram-v2
    state "Chưa cấp" as Missing
    state "Đang hiệu lực" as Active
    state "Đã thu hồi" as Revoked
    [*] --> Missing
    Missing --> Active: Issuer cấp và ký
    Active --> Revoked: Issuer thu hồi
```

Token ID không được tái sử dụng sau khi cấp. Chứng chỉ không chuyển nhượng; thu hồi giữ lại bản ghi và lịch sử, không xóa thông tin đã xuất hiện trên Blockchain.

## Kiến trúc

```mermaid
flowchart TD
    A["Admin / Issuer"] --> UI["React · TypeScript · Vite"]
    S["Sinh viên"] --> UI
    V["Verifier không cần ví"] --> UI
    UI --> E["Ethers.js"]
    E --> W["Ví EIP-1193 / MetaMask"]
    W -->|Ký và gửi giao dịch| BC["Ethereum · Certificate V2"]
    E -->|JSON-RPC chỉ đọc| BC
    UI -->|AES-256-GCM| ENC["Hồ sơ mã hóa"]
    ENC --> BR["Vite IPFS bridge cục bộ"]
    BR --> K["IPFS Kubo · Pin"]
    K -->|CID| UI
    UI -->|CID + SHA-256 trong dữ liệu ký| E
    K -->|Gateway: ciphertext| UI
```

### Công nghệ sử dụng

| Lớp | Công nghệ | Vai trò |
| :--- | :--- | :--- |
| Giao diện | React 19, TypeScript, Tailwind CSS 4 | Portal quản trị, sinh viên và xác thực |
| Build | Vite / Rolldown | Dev server và production build |
| Smart Contract | Solidity 0.8.20, EVM | Cấp, xác thực và thu hồi |
| Blockchain | Ethereum Sepolia, Anvil, Remix VM | Testnet và môi trường mô phỏng |
| Web3 | Ethers.js 6, MetaMask / EIP-1193 | Đọc dữ liệu, ký và gửi giao dịch |
| Lưu trữ | IPFS Kubo, Node.js/Vite middleware | Pin và truy xuất ciphertext |
| Mật mã | AES-256-GCM, SHA-256, Keccak-256, EIP-191 | Bảo mật, toàn vẹn và chữ ký |
| Tài liệu | SheetJS 0.20.3, QRCode Generator, Canvas, PDF writer | Excel, QR, PDF và PNG |
| QA & CI | Foundry, Node Test Runner, Playwright, GitHub Actions | Unit, fuzz, integration và browser E2E |

### Luồng cấp phát riêng tư

```mermaid
sequenceDiagram
    actor A as Admin
    participant U as Trình duyệt
    participant I as IPFS Kubo
    participant C as Smart Contract
    actor S as Sinh viên
    A->>U: Nhập thông tin và ví nhận
    U->>U: Sinh khóa AES, IV và mã hóa hồ sơ
    U->>I: Gửi ciphertext qua bridge
    I-->>U: Trả CID đã pin
    U-->>A: Tải file recovery chứa link riêng tư
    A->>U: Ký dữ liệu và xác nhận giao dịch
    U->>C: safeMint với marker, CID và SHA-256
    C-->>U: Receipt và CertificateIssued
    A-->>S: Chia sẻ khóa riêng qua kênh an toàn
    S->>U: Mở hồ sơ bằng khóa
    U->>C: Kiểm tra chữ ký và trạng thái
    U->>I: Tải ciphertext qua gateway
    U->>U: Kiểm tra SHA-256 và giải mã AES-GCM
    U-->>S: Hiển thị hồ sơ
```

### Dữ liệu on-chain và off-chain

| Thành phần | Công khai (demo) | Riêng tư (mặc định) |
| :--- | :--- | :--- |
| Họ tên, khóa học, xếp loại | Ghi trực tiếp on-chain | Mã hóa AES-256-GCM trước khi đưa lên IPFS |
| Token ID, ví nhận, thời điểm, trạng thái | On-chain | On-chain |
| Tham chiếu hồ sơ | Metadata trực tiếp | Marker `PRIVATE_IPFS_V1`, CID và SHA-256 |
| Chữ ký issuer | On-chain | On-chain |
| Khóa giải mã | Không áp dụng | Link riêng tư và file recovery; không ghi on-chain |

Chữ ký EIP-191 ràng buộc chain ID, địa chỉ contract, issuer, ví nhận, Token ID và hash metadata. AES-GCM sử dụng khóa 256 bit, IV 96 bit và AAD gắn chain/contract/Token ID. SHA-256 kiểm tra ciphertext, khác với Keccak-256 dùng trong digest Ethereum.

## Smart Contract

File chính: [`code.sol`](code.sol) · Giải thích: [`smart-contract-explanation.md`](smart-contract-explanation.md).

| Hàm / nhóm hàm | Mục đích |
| :--- | :--- |
| `safeMint` | Chỉ issuer được cấp, kiểm tra dữ liệu và chữ ký |
| `certificateHash` | Tạo digest ràng buộc ngữ cảnh chứng chỉ |
| `verifyCertificate` | Kiểm tra chữ ký và trạng thái đang hiệu lực |
| `revokeCertificate` | Thu hồi, giữ lý do và thời điểm |
| `certificateDetails`, `certificateStatus` | Đọc hồ sơ và trạng thái |
| `getCertificateIds`, `getCertificateIdsByOwner` | Đọc danh sách ID theo trang |
| `ownerOf`, `balanceOf`, `totalSupply`, `totalIssued` | Tra cứu chủ sở hữu, số đang hiệu lực và tổng đã cấp |
| `transferFrom`, `approve`, `setApprovalForAll` | Từ chối chuyển nhượng và phê duyệt |

Contract V2 là **registry chứng chỉ không chuyển nhượng**, không phải triển khai đầy đủ chuẩn ERC-721. Admin là ví đã deploy contract.

## Cấu trúc thư mục

```text
HeThongCapBang/
├── code.sol                     # Smart Contract Certificate V2
├── contracts/Certificate.sol    # Entrypoint Foundry
├── foundry.toml                  # Solidity 0.8.20 / optimizer 200
├── src/
│   ├── App.tsx                  # Điều hướng và phân vai
│   ├── components/             # Admin, sinh viên, xác thực, thông báo
│   ├── service/
│   │   ├── ethereum.ts           # RPC, ký, giao dịch và đọc event
│   │   ├── privacy.mjs           # AES-GCM và SHA-256
│   │   ├── privateCertificate.ts # IPFS, recovery và link riêng tư
│   │   ├── documents.ts          # Canvas, QR, xuất PDF/PNG
│   │   └── pdf.mjs               # Tạo PDF từ ảnh JPEG
│   ├── constrait.ts             # ABI, địa chỉ contract và chain
│   ├── types.ts
│   └── index.css
├── server/ipfs.mjs               # Bridge IPFS local-only
├── test/                        # Solidity, integration, privacy, PDF/QR, E2E
├── docs/ARCHITECTURE.md
├── .github/workflows/ci.yml
├── .env.example
├── smart-contract-explanation.md
├── usecare.md
└── README.md
```

## Cài đặt

### 1. Chuẩn bị

| Công cụ | Yêu cầu |
| :--- | :--- |
| [Node.js](https://nodejs.org/) | 22.12 trở lên |
| Git, npm | Clone và cài dependency |
| [Foundry](https://getfoundry.sh/) | `forge`, `cast`, `anvil` cho demo local và test |
| [IPFS Kubo](https://docs.ipfs.tech/install/command-line/) | Lưu hồ sơ riêng tư |
| [Remix IDE](https://remix.ethereum.org/) | Triển khai contract qua trình duyệt |
| [MetaMask](https://metamask.io/) | Ví thử nghiệm riêng cho Admin và sinh viên |

```bash
git clone https://github.com/tranquynhchi2109/HeThongCapBang.git
cd HeThongCapBang
npm ci
```

### 2. Chọn môi trường Blockchain

<details open>
<summary><strong>A. Anvil cục bộ — khuyến nghị cho demo và kiểm thử</strong></summary>

Terminal 1:

```bash
anvil --host 127.0.0.1 --chain-id 11155111
```

Terminal khác:

```bash
forge build
forge create code.sol:Certificate --rpc-url http://127.0.0.1:8545 --from <ANVIL_ADMIN_ADDRESS> --unlocked --broadcast
```

Thay `<ANVIL_ADMIN_ADDRESS>` bằng địa chỉ tài khoản thử nghiệm Anvil. Ghi lại địa chỉ contract và số block triển khai từ receipt.

Dùng hồ sơ ví thử nghiệm riêng, trỏ RPC đến `http://127.0.0.1:8545`, chain ID `11155111`. Anvil dùng cùng chain ID với Sepolia để tương thích cấu hình frontend; đây vẫn là Blockchain cục bộ độc lập, không phải Sepolia công khai. Tránh cấu hình hai RPC cùng chain ID trong một hồ sơ ví.

</details>

<details>
<summary><strong>B. Remix + Ethereum Sepolia — triển khai thử nghiệm công khai</strong></summary>

1. Mở Remix, tạo file `Certificate.sol` và sao chép nội dung [`code.sol`](code.sol).
2. Chọn Solidity `0.8.20`, EVM Shanghai, bật optimizer với 200 runs rồi compile.
3. Kết nối MetaMask qua Injected Provider trên Sepolia. Dùng ví thử nghiệm có test ETH; không dùng Mainnet.
4. Chọn contract `Certificate`, deploy và ghi lại địa chỉ cùng block triển khai.
5. Ví deploy trở thành issuer. Dùng chính địa chỉ này để vào trang Admin.

**Trạng thái nghiệm thu:** đã compile/deploy trên Remix VM; chưa kiểm chứng deploy Sepolia công khai với MetaMask thật. Remix VM không tự cung cấp JSON-RPC cho website bên ngoài.

</details>

### 3. Khởi động IPFS

Terminal 2 (sau khi cài Kubo):

```bash
ipfs init
ipfs daemon
```

Chỉ chạy `ipfs init` lần đầu. Kubo RPC mặc định ở `127.0.0.1:5001`, gateway ở `127.0.0.1:8080`. Giữ cả hai trên loopback. Vite cung cấp bridge `/api/ipfs` cho thao tác phát hành cục bộ. Nếu chỉ demo chế độ công khai bằng dữ liệu giả thì không cần Kubo.

### 4. Cấu hình biến môi trường

Linux / macOS / Git Bash:

```bash
cp .env.example .env.local
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Mở `.env.local` và cấu hình theo địa chỉ/block đã deploy. Ví dụ cấu hình Anvil (thay hai giá trị mẫu):

```dotenv
VITE_CONTRACT_ADDRESS=<DEPLOYED_CONTRACT_ADDRESS>
VITE_DEPLOYMENT_BLOCK=<DEPLOYMENT_BLOCK_NUMBER>
VITE_SEPOLIA_RPC_URL=http://127.0.0.1:8545
VITE_IPFS_GATEWAY=/api/ipfs/
VITE_PUBLIC_URL=
```

| Biến | Ý nghĩa |
| :--- | :--- |
| `VITE_CONTRACT_ADDRESS` | Địa chỉ contract V2 đã triển khai |
| `VITE_DEPLOYMENT_BLOCK` | Block triển khai thật, giới hạn phạm vi truy vấn event |
| `VITE_SEPOLIA_RPC_URL` | RPC Anvil local hoặc `https://ethereum-sepolia-rpc.publicnode.com` cho Sepolia |
| `VITE_IPFS_GATEWAY` | `/api/ipfs/` cho local bridge; gateway HTTPS tin cậy cho bản đọc công khai |
| `VITE_PUBLIC_URL` | URL verifier đã triển khai, dùng khi tạo link/QR chia sẻ bên ngoài localhost |

> [!IMPORTANT]
> Các biến `VITE_*` được đưa vào bundle frontend. Không đặt private key, seed phrase hay API secret trong các biến này. Các file `private-access-*.json` chứa bí mật giải mã; tuyệt đối không commit lên GitHub.

### 5. Chạy website

```bash
npm run dev
```

Mở **http://127.0.0.1:5173** (hoặc địa chỉ được Vite in ra). Khởi động lại Vite nếu thay đổi `.env.local`.

```bash
npm run build
npm run preview
```

`dist/` là bản build frontend. Không coi Vite dev/preview hay bridge local là server production. Nếu host verifier công khai, cần cấu hình HTTPS, RPC, gateway và URL chia sẻ tương ứng; chưa có dịch vụ upload riêng tư công khai có xác thực.

## Kịch bản trình diễn

| Bước | Vai trò | Kết quả mong đợi |
| :---: | :--- | :--- |
| 01 | Admin | Kết nối ví issuer, xem dashboard |
| 02 | Admin | Cấp chứng chỉ riêng tư cho một ví sinh viên; giữ file recovery |
| 03 | Sinh viên | Kết nối ví, thấy đúng ID, nhập khóa để mở hồ sơ |
| 04 | Sinh viên | Tải PDF/PNG có QR, sao chép link xác thực |
| 05 | Verifier | Mở link hoặc quét QR không cần ví, đối chiếu nội dung bằng khóa nếu được chia sẻ |
| 06 | Admin | Thu hồi chứng chỉ với lý do không chứa dữ liệu cá nhân |
| 07 | Verifier / Sinh viên | Tra cứu lại, thấy trạng thái thu hồi và thông báo tương ứng |

Có thể trình diễn thêm Excel: tải mẫu, nhập dữ liệu giả, thử trùng ID hoặc hủy ký, rồi retry dòng lỗi. Batch xử lý tuần tự từng giao dịch, không phải atomic batch. Nếu đã broadcast nhưng chưa nhận receipt, cần đối chiếu on-chain với recovery trước khi cấp lại.

## Kiểm thử

### Kết quả nghiệm thu ngày 27/11/2026

| Tổng số ca | PASS | FAIL | BLOCKED |
| :---: | :---: | :---: | :---: |
| **60** | **52** | **0** | **8** |

| Phạm vi | Kết quả |
| :--- | :--- |
| Solidity / Foundry | 13/13 PASS, gồm một ca fuzz với 256 lượt |
| Mã hóa và tài liệu | 5/5 PASS |
| Tích hợp, môi trường, tệp xuất | 9/9 PASS |
| Browser E2E | 25/25 PASS |
| GitHub Actions | 4/4 job thành công |
| npm audit tại thời điểm nghiệm thu | 0 lỗ hổng được báo cáo |

52/60 ca đã đạt (86,67%); tất cả 52 ca thực thi đều PASS. 8 ca BLOCKED không được tính là PASS. Kết quả audit dependency là ảnh chụp tại thời điểm kiểm thử, không phải bảo đảm không tồn tại lỗ hổng.

- [Commit nghiệm thu `145a9b9`](https://github.com/tranquynhchi2109/HeThongCapBang/commit/145a9b91733a8165adf3f580d55a2925d88fdad1)
- [CI nghiệm thu — toàn bộ 4 job PASS](https://github.com/tranquynhchi2109/HeThongCapBang/actions/runs/46035989422)
- [CI trước khi sửa lỗi E2E](https://github.com/tranquynhchi2109/HeThongCapBang/actions/runs/46031537769)
- [Tất cả lượt chạy CI mới nhất](https://github.com/tranquynhchi2109/HeThongCapBang/actions)

Ảnh giao diện, receipt, PDF/PNG và dữ liệu IPFS của browser test được thu vào artifact `browser-ipfs-evidence` trong GitHub Actions khi còn thời hạn lưu trữ. Chúng là bằng chứng trên môi trường cục bộ, không phải giao dịch công khai Etherscan.

### Chạy unit test và build

```bash
npm ci
forge test -vv
npm run build
npm run lint
node --test test/privacy.test.mjs test/documents.test.mjs
npm audit
```

### Chạy integration và browser E2E

Khởi động Anvil và Kubo như phần cài đặt, sau đó chạy các lệnh dưới đây trên Linux/macOS hoặc Git Bash có môi trường tương thích. Kịch bản tự triển khai contract với tài khoản Anvil đã mở khóa và khởi động Vite/Chromium.

```bash
forge build
npm install --prefix /tmp/qnu-playwright --no-save playwright@1.56.1
/tmp/qnu-playwright/node_modules/.bin/playwright install chromium
node test/integration.mjs
PLAYWRIGHT_MODULE=/tmp/qnu-playwright/node_modules/playwright/index.mjs \
  BROWSER_EVIDENCE_DIR=/tmp/qnu-browser-evidence node test/browser.mjs
```

Trên Ubuntu, có thể cần `playwright install --with-deps chromium` như workflow CI. Trên Windows nên dùng WSL hoặc cấu hình đường dẫn Playwright và biến môi trường tương ứng.

GitHub Actions tự động chạy khi push hoặc mở pull request, gồm `contract`, `frontend`, `integration` và `browser-ipfs`.

## Bảo mật và giới hạn

Các cơ chế đã triển khai:

- `onlyOwner` kiểm soát cấp và thu hồi; chữ ký ràng buộc ngữ cảnh, kiểm tra low-s và dữ liệu đầu vào.
- Chứng chỉ không chuyển nhượng; chống cấp trùng và tái sử dụng ID.
- Mã hóa trước khi upload; kiểm tra hash trước khi giải mã; QR mặc định không chứa khóa.
- Bridge IPFS giới hạn loopback, origin và kích thước ciphertext; không công khai Kubo RPC.
- Phân biệt lỗi RPC/IPFS với chứng chỉ không tồn tại; giới hạn file Excel 5 MB và 500 dòng.

**Giới hạn cần hiểu rõ:** khóa riêng tư của hồ sơ là bearer secret — ai có khóa đều có thể đọc ciphertext tương ứng. Mất khóa và bản recovery thì không có cơ chế khôi phục tập trung. Thu hồi ngừng xác thực hợp lệ nhưng không thu hồi các bản sao đã đọc. Ví nhận, thời gian, Token ID, CID, lý do thu hồi và dữ liệu chế độ công khai vẫn có thể được đọc công khai.

<details>
<summary><strong>8 ca BLOCKED và hướng phát triển</strong></summary>

| Mã | Phạm vi chưa xác nhận |
| :--- | :--- |
| LIM-01 | MetaMask extension thật, popup ký và đổi mạng |
| LIM-02 | Deploy Sepolia công khai và đối chiếu Etherscan |
| LIM-03 | Mất RPC sau broadcast trước receipt trong trình duyệt |
| LIM-04 | Xác thực PDF/PNG tự động theo byte hoặc chữ ký của tệp |
| LIM-05 | UI xử lý bản ghi Active lưu sẵn với chữ ký không hợp lệ |
| LIM-06 | IPFS đa node, pin dự phòng, phục hồi repo |
| LIM-07 | Thiết bị thật, trình đọc màn hình và WCAG đầy đủ |
| LIM-08 | Pentest hoặc tải đối kháng |

QR chỉ dẫn đến bản ghi xác thực; quét QR thành công **không chứng minh toàn bộ tệp PDF/PNG chưa bị sửa**. Cần so nội dung với hồ sơ xác thực. IPFS cần duy trì pin và sao lưu, không tự bảo đảm tồn tại vĩnh viễn. Contract quản trị bởi một ví, chưa hỗ trợ multi-sig, đổi issuer hoặc khôi phục ví. Truy vấn lịch sử theo khoảng block và phân trang UI chưa thay thế indexer chuyên dụng.

</details>

## Tài liệu và nguồn gốc

| Tài liệu | Nội dung |
| :--- | :--- |
| [Kiến trúc hệ thống](docs/ARCHITECTURE.md) | On-chain, off-chain, luồng dữ liệu và giới hạn |
| [Giải thích Smart Contract](smart-contract-explanation.md) | Hàm, chữ ký, trạng thái và phân quyền |
| [Đặc tả Use Case](usecare.md) | Nghiệp vụ ba vai trò |
| [Mã nguồn gốc](https://github.com/NguyenNgocHai2811/blockchain-certificat) | Dự án blockchain-certificat của NguyenNgocHai2811 |
| [Nhánh original-backup](https://github.com/tranquynhchi2109/HeThongCapBang/tree/original-backup) | Snapshot nguyên vẹn từ upstream `fe45f50` |

Dự án được phát triển độc lập trên nhánh `main` của HeThongCapBang. Bản sao gốc giữ nguyên nội dung Git tree, không nhập toàn bộ lịch sử commit upstream. Tôn trọng quyền tác giả và điều kiện sử dụng mã nguồn gốc; repository hiện chưa có tệp LICENSE riêng để xác định giấy phép phân phối.

---

<div align="center">
  <strong>QNU Certificate · HeThongCapBang</strong><br/>
  Đồ án Blockchain và Ứng dụng — minh bạch, kiểm chứng được và bảo vệ dữ liệu.
</div>
