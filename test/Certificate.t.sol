// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "../code.sol";

interface Vm {
    function addr(uint256 key) external returns (address);
    function sign(uint256 key, bytes32 digest) external returns (uint8,bytes32,bytes32);
    function prank(address who) external;
    function expectRevert() external;
    function expectRevert(bytes calldata data) external;
    function warp(uint256 t) external;
}
contract CertificateTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint256 constant KEY = 12345; // Test-only deterministic key; never fund it.
    address issuer;
    address student = address(0xCAFE);
    Certificate cert;
    function setUp() public {
        vm.warp(1000);
        issuer = vm.addr(KEY);
        vm.prank(issuer);
        cert = new Certificate();
    }
    function signedData(uint256 id) internal returns (Certificate.CertificateInfo memory data) {
        data = Certificate.CertificateInfo("Demo Student","Blockchain","Good","",1000,"");
        bytes32 digest = cert.certificateHash(student,id,data);
        bytes32 ethDigest = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32",digest));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(KEY,ethDigest);
        data.signature = abi.encodePacked(r,s,v);
    }
    function issue(uint256 id) internal {
        Certificate.CertificateInfo memory data = signedData(id);
        vm.prank(issuer);
        cert.safeMint(student,id,data);
    }
    function testMintAndVerify() public {
        issue(7);
        require(cert.verifyCertificate(7), "verification failed");
        require(cert.ownerOf(7) == student && cert.balanceOf(student)==1, "owner/balance");
        uint256[] memory ids = cert.getCertificateIdsByOwner(student,0,10);
        require(ids.length==1 && ids[0]==7,"ID list");
    }
    function testRejectUnauthorized() public {
        Certificate.CertificateInfo memory data=signedData(1);
        vm.expectRevert();
        cert.safeMint(student,1,data);
    }
    function testRejectModifiedGrade() public {
        Certificate.CertificateInfo memory data=signedData(1);
        data.grade="Changed";
        vm.prank(issuer);
        vm.expectRevert();
        cert.safeMint(student,1,data);
    }
    function testNonTransferable() public {
        issue(1);
        vm.prank(student);
        vm.expectRevert();
        cert.transferFrom(student,address(0xBEEF),1);
    }
    function testRevocationAndNoIdReuse() public {
        issue(1);
        vm.prank(issuer);
        cert.revokeCertificate(1,"Test");
        require(!cert.verifyCertificate(1),"still valid");
        require(uint256(cert.certificateStatus(1))==2,"wrong state");
        require(cert.ownerOf(1)==student && cert.balanceOf(student)==0,"revocation lost record");
        Certificate.CertificateInfo memory data=signedData(1);
        vm.prank(issuer);
        vm.expectRevert();
        cert.safeMint(student,1,data);
    }
    function testRegistryConstantsAndMissingState() public view {
        require(keccak256(bytes(cert.name())) == keccak256("QNU Certificate"));
        require(keccak256(bytes(cert.symbol())) == keccak256("QNUC"));
        require(cert.VERSION() == 2 && cert.owner() == issuer);
        require(cert.ownerOf(1) == address(0) && !cert.verifyCertificate(1));
        require(cert.certificateStatus(1) == Certificate.Status.Missing);
        require(cert.totalSupply() == 0 && cert.totalIssued() == 0);
    }

    function testRejectedInputAndDuplicateId() public {
        Certificate.CertificateInfo memory data = signedData(1);
        vm.expectRevert(bytes("Invalid recipient or ID"));
        vm.prank(issuer);
        cert.safeMint(address(0), 1, data);
        vm.expectRevert(bytes("Invalid recipient or ID"));
        vm.prank(issuer);
        cert.safeMint(student, 0, data);
        vm.expectRevert(bytes("Invalid recipient or ID"));
        vm.prank(issuer);
        cert.safeMint(student, 9007199254740992, data);
        issue(1);
        vm.expectRevert(bytes("ID already issued"));
        vm.prank(issuer);
        cert.safeMint(student, 1, data);
    }

    function testRevocationValidationAndAuditFields() public {
        issue(2);
        vm.expectRevert(bytes("Only issuer"));
        vm.prank(student);
        cert.revokeCertificate(2, "Review");
        vm.expectRevert(bytes("Invalid reason"));
        vm.prank(issuer);
        cert.revokeCertificate(2, "");
        vm.warp(1001);
        vm.prank(issuer);
        cert.revokeCertificate(2, "Review");
        require(cert.revokedAt(2) == 1001);
        require(keccak256(bytes(cert.revocationReason(2))) == keccak256("Review"));
        (string memory name,,,, uint256 issuedAt, bytes memory signature) = cert.certificateDetails(2);
        require(keccak256(bytes(name)) == keccak256("Demo Student"));
        require(issuedAt == 1000 && signature.length == 65);
        vm.expectRevert(bytes("Not active"));
        vm.prank(issuer);
        cert.revokeCertificate(2, "Review");
    }

    function testApprovalOperationsAreDisabled() public {
        issue(1);
        vm.expectRevert(bytes("Non-transferable"));
        vm.prank(student);
        cert.approve(issuer, 1);
        vm.expectRevert(bytes("Non-transferable"));
        vm.prank(student);
        cert.setApprovalForAll(issuer, true);
    }

    function testSignatureValidationRejectsMalformedInput() public {
        Certificate.CertificateInfo memory data = signedData(1);
        data.signature = hex"01";
        vm.expectRevert(bytes("Invalid issuer signature"));
        vm.prank(issuer);
        cert.safeMint(student, 1, data);
        require(cert.totalIssued() == 0);
    }

    function testSignatureBindsCredentialContext() public {
        Certificate.CertificateInfo memory data = signedData(1);
        bytes32 digest = cert.certificateHash(student, 1, data);
        require(digest != cert.certificateHash(student, 2, data));
        require(digest != cert.certificateHash(address(1), 1, data));
        vm.prank(issuer);
        Certificate other = new Certificate();
        require(digest != other.certificateHash(student, 1, data));
    }

    function testPaginationLimits() public {
        issue(5);
        issue(8);
        uint256[] memory ids = cert.getCertificateIds(1, 100);
        require(ids.length == 1 && ids[0] == 8);
        require(cert.getCertificateIds(type(uint256).max, 1).length == 0);
        require(cert.getCertificateIdsByOwner(address(0), 0, 1).length == 0);
        vm.expectRevert(bytes("Invalid page size"));
        cert.getCertificateIds(0, 0);
        vm.expectRevert(bytes("Invalid page size"));
        cert.getCertificateIdsByOwner(student, 0, 101);
    }

    function testFuzzSupplyMatchesActiveBalances(uint8 revocations) public {
        issue(1);
        issue(2);
        issue(3);
        uint256 count;
        for (uint256 id = 1; id <= 3; id++) {
            if ((revocations & (1 << (id - 1))) != 0) {
                vm.prank(issuer);
                cert.revokeCertificate(id, "Review");
                count++;
            }
        }
        require(cert.totalIssued() == 3);
        require(cert.totalSupply() == 3 - count);
        require(cert.activeSupply() == cert.balanceOf(student));
        require(cert.getCertificateIdsByOwner(student, 0, 100).length == 3);
    }
}
