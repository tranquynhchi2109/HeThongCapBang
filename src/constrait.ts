// Deploy code.sol (version 2) to Sepolia before configuring the address.
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '';
export const RPC_URL = import.meta.env.VITE_SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
export const CHAIN_ID = 11155111n;
export const CONTRACT_ABI = [
  'function VERSION() view returns (uint256)',
  'function owner() view returns (address)',
  'function certificateHash(address,uint256,(string studentName,string courseName,string grade,string imageURL,uint256 issueDate,bytes signature)) view returns (bytes32)',
  'function ownerOf(uint256) view returns (address)',
  'function certificateDetails(uint256) view returns (string studentName,string courseName,string grade,string imageURL,uint256 issueDate,bytes signature)',
  'function certificateStatus(uint256) view returns (uint8)',
  'function revocationReason(uint256) view returns (string)',
  'function revokedAt(uint256) view returns (uint256)',
  'function safeMint(address,uint256,(string studentName,string courseName,string grade,string imageURL,uint256 issueDate,bytes signature))',
  'function revokeCertificate(uint256,string)',
  'function verifyCertificate(uint256) view returns (bool)',
  'function getCertificateIds(uint256,uint256) view returns (uint256[])',
  'function getCertificateIdsByOwner(address,uint256,uint256) view returns (uint256[])',
  'event Transfer(address indexed from,address indexed to,uint256 indexed tokenId)',
  'event CertificateIssued(uint256 indexed tokenId,address indexed student,string course)',
  'event CertificateRevoked(uint256 indexed tokenId,address indexed student,string reason)'
];
