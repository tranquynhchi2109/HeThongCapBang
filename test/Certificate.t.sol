// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "../code.sol";

interface Vm {
    function addr(uint256 key) external returns (address);
    function sign(uint256 key, bytes32 digest) external returns (uint8,bytes32,bytes32);
    function prank(address who) external;
    function expectRevert() external;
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
}
