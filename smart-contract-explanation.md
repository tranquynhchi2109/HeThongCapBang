# Smart Contract Certificate V2
> Tài liệu này thay thế giải thích bản đầu. Xem nhánh original-backup để so sánh.

Certificate là registry chứng chỉ học tập không chuyển nhượng, không triển khai đầy đủ ERC-721. `owner` là ví deploy duy nhất. `safeMint` chỉ issuer, kiểm tra người nhận, Token ID an toàn, độ dài metadata, timestamp, chữ ký. `certificateHash` băm metadata bằng ABI encode rồi ràng buộc chain ID, contract, issuer, người nhận và token ID. `signedByIssuer` kiểm tra chữ ký EIP-191, low-s và v hợp lệ. `verifyCertificate` chỉ đúng nếu bản ghi đang Active và chữ ký hợp lệ.

`revokeCertificate` đổi Active → Revoked, lưu thời gian và lý do, giảm số đang hiệu lực, giữ nguyên ID và metadata. Token ID không được cấp lại. `getCertificateIds`, `getCertificateIdsByOwner` hỗ trợ phân trang. `transferFrom`, `approve`, `setApprovalForAll` từ chối mọi chuyển nhượng.

Chế độ riêng tư: không đổi ABI; frontend ghi marker PRIVATE_IPFS_V1, CID + SHA-256 của ciphertext vào imageURL, metadata mã hóa ngoài chuỗi. Ví nhận, ID, thời điểm, CID, trạng thái vẫn công khai. Không tuyên bố dữ liệu đã công khai có thể xóa.

Compile và test: Solidity 0.8.20, optimizer 200, `forge test -vv`. Xem test/Certificate.t.sol và docs/ARCHITECTURE.md.
