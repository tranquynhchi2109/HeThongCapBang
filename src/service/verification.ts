import { CONTRACT_ADDRESS, CHAIN_ID } from '../constrait';
import type { CertificateData } from '../types';

// Legacy encrypted records remain immutable on-chain; this release no longer retrieves their content.
export const isLegacyRecord = (cert: CertificateData) =>
  cert.studentName === 'PRIVATE_IPFS_V1' && cert.imageURL.startsWith('ipfs://');

export function verificationLink(id: number) {
  const url = new URL(import.meta.env.VITE_PUBLIC_URL || (window.location.origin + window.location.pathname));
  url.hash = '';
  url.searchParams.set('verify', String(id));
  url.searchParams.set('contract', CONTRACT_ADDRESS.toLowerCase());
  url.searchParams.set('chain', String(CHAIN_ID));
  return url.toString();
}
