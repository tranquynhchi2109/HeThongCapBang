// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Non-transferable academic credential registry, version 2.
/// @dev Demo: metadata is public. Do not use real personal data on public networks.
contract Certificate {
    string public constant name = "QNU Certificate";
    string public constant symbol = "QNUC";
    address public immutable owner;
    uint256 public constant VERSION = 2;
    enum Status { Missing, Active, Revoked }
    struct CertificateInfo {
        string studentName;
        string courseName;
        string grade;
        string imageURL;
        uint256 issueDate;
        bytes signature;
    }
    mapping(uint256 => CertificateInfo) public certificateDetails;
    mapping(uint256 => Status) public certificateStatus;
    mapping(uint256 => address) private holders;
    mapping(address => uint256[]) private ownedIds;
    mapping(address => uint256) private balances;
    mapping(uint256 => string) public revocationReason;
    mapping(uint256 => uint256) public revokedAt;
    uint256[] private issuedIds;
    uint256 public activeSupply;
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event CertificateIssued(uint256 indexed tokenId, address indexed student, string course);
    event CertificateRevoked(uint256 indexed tokenId, address indexed student, string reason);
    modifier onlyOwner() { require(msg.sender == owner, "Only issuer"); _; }
    constructor() { owner = msg.sender; }
    function certificateHash(address to, uint256 tokenId, CertificateInfo memory data) public view returns (bytes32) {
        bytes32 metadataHash = keccak256(abi.encode(data.studentName, data.courseName, data.grade, data.imageURL, data.issueDate));
        return keccak256(abi.encode(block.chainid, address(this), owner, to, tokenId, metadataHash));
    }
    function signedByIssuer(bytes32 digest, bytes memory sig) private view returns (bool) {
        if (sig.length != 65) return false;
        bytes32 r; bytes32 s; uint8 v;
        assembly { r := mload(add(sig, 32)) s := mload(add(sig, 64)) v := byte(0, mload(add(sig, 96))) }
        if (v != 27 && v != 28) return false;
        if (uint256(s) > 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0) return false;
        return ecrecover(keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", digest)), v, r, s) == owner;
    }
    function safeMint(address to, uint256 tokenId, CertificateInfo memory data) external onlyOwner {
        require(to != address(0) && tokenId > 0 && tokenId <= 9007199254740991, "Invalid recipient or ID");
        require(certificateStatus[tokenId] == Status.Missing, "ID already issued");
        require(bytes(data.studentName).length > 0 && bytes(data.studentName).length <= 300, "Invalid name");
        require(bytes(data.courseName).length > 0 && bytes(data.courseName).length <= 300, "Invalid course");
        require(bytes(data.grade).length > 0 && bytes(data.grade).length <= 100 && bytes(data.imageURL).length <= 500, "Invalid metadata");
        require(data.issueDate > 0 && data.issueDate <= block.timestamp, "Invalid issue date");
        require(signedByIssuer(certificateHash(to, tokenId, data), data.signature), "Invalid issuer signature");
        certificateDetails[tokenId] = data;
        certificateStatus[tokenId] = Status.Active;
        holders[tokenId] = to;
        ownedIds[to].push(tokenId);
        issuedIds.push(tokenId);
        balances[to]++; activeSupply++;
        emit Transfer(address(0), to, tokenId);
        emit CertificateIssued(tokenId, to, data.courseName);
    }
    function revokeCertificate(uint256 tokenId, string calldata reason) external onlyOwner {
        require(certificateStatus[tokenId] == Status.Active, "Not active");
        require(bytes(reason).length > 0 && bytes(reason).length <= 300, "Invalid reason");
        certificateStatus[tokenId] = Status.Revoked;
        revocationReason[tokenId] = reason;
        revokedAt[tokenId] = block.timestamp;
        balances[holders[tokenId]]--; activeSupply--;
        emit CertificateRevoked(tokenId, holders[tokenId], reason);
    }
    function verifyCertificate(uint256 tokenId) external view returns (bool) {
        if (certificateStatus[tokenId] != Status.Active) return false;
        CertificateInfo memory data = certificateDetails[tokenId];
        return signedByIssuer(certificateHash(holders[tokenId], tokenId, data), data.signature);
    }
    function ownerOf(uint256 tokenId) external view returns (address) { return holders[tokenId]; }
    function balanceOf(address holder) external view returns (uint256) { return balances[holder]; }
    function totalSupply() external view returns (uint256) { return activeSupply; }
    function totalIssued() external view returns (uint256) { return issuedIds.length; }
    function getCertificateIds(uint256 offset, uint256 limit) external view returns (uint256[] memory) {
        return page(issuedIds, offset, limit);
    }
    function getCertificateIdsByOwner(address holder, uint256 offset, uint256 limit) external view returns (uint256[] memory) {
        return page(ownedIds[holder], offset, limit);
    }
    function page(uint256[] storage ids, uint256 offset, uint256 limit) private view returns (uint256[] memory result) {
        require(limit > 0 && limit <= 100, "Invalid page size");
        if (offset >= ids.length) return new uint256[](0);
        uint256 n = ids.length - offset;
        if (n > limit) n = limit;
        result = new uint256[](n);
        for (uint256 i; i < n; i++) result[i] = ids[offset + i];
    }
    // Academic credentials are not tradable assets.
    function transferFrom(address, address, uint256) external pure { revert("Non-transferable"); }
    function approve(address, uint256) external pure { revert("Non-transferable"); }
    function setApprovalForAll(address, bool) external pure { revert("Non-transferable"); }
}
