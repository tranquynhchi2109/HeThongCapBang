import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ethers } from 'ethers';
import { createServer } from 'vite';

// Local Anvil only. No real funds or private keys are required.
const url = 'http://127.0.0.1:8545';
const rpc = new ethers.JsonRpcProvider(url, 11155111);
const chain = await rpc.getNetwork();
assert.equal(chain.chainId, 11155111n);
const accounts = await rpc.send('eth_accounts', []);
assert.ok(accounts.length >= 2);
const issuer = await rpc.getSigner(accounts[0]);
const student = accounts[1];
const artifact = JSON.parse(await readFile('out/code.sol/Certificate.json', 'utf8'));
const contract = await new ethers.ContractFactory(artifact.abi, artifact.bytecode.object, issuer).deploy();
await contract.waitForDeployment();
const receipt = await contract.deploymentTransaction().wait();
process.env.VITE_CONTRACT_ADDRESS = await contract.getAddress();
process.env.VITE_SEPOLIA_RPC_URL = url;
process.env.VITE_DEPLOYMENT_BLOCK = String(receipt.blockNumber);

// Simulate a browser wallet with Anvil's unlocked accounts.
let account = accounts[0];
globalThis.window = { ethereum: {
  request: async ({method, params=[]}) => {
    if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [account];
    return rpc.send(method, params);
  }
}};
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const api = await server.ssrLoadModule('/src/service/ethereum.ts');
  const {CONTRACT_ABI} = await server.ssrLoadModule('/src/constrait.ts');
  for (const fragment of new ethers.Interface(CONTRACT_ABI).fragments) {
    const matches = contract.interface.fragments.filter(candidate => candidate.type === fragment.type && candidate.format('sighash') === fragment.format('sighash'));
    assert.equal(matches.length, 1, fragment.format('sighash'));
    if (fragment.type === 'function') {
      assert.equal(fragment.stateMutability, matches[0].stateMutability);
      assert.deepEqual(fragment.outputs.map(output=>output.format('sighash')), matches[0].outputs.map(output=>output.format('sighash')));
    } else {
      assert.deepEqual(fragment.inputs.map(input=>Boolean(input.indexed)), matches[0].inputs.map(input=>Boolean(input.indexed)));
    }
  }
  console.log('PASS: frontend ABI selectors, outputs, mutability and event indexing match solc');
  assert.equal((await api.connectWallet()).toLowerCase(), accounts[0].toLowerCase());
  assert.equal((await api.getContractOwner()).toLowerCase(), accounts[0].toLowerCase());
  const metadata = {studentName:'Demo Student',courseName:'Blockchain',grade:'Good',imageURL:''};
  await api.mintSignedCertificate(student, 7, metadata);
  assert.equal((await api.verifyCertificateOnChain(7)).status, 'valid');
  const records = await api.fetchMyCertificates(student);
  assert.equal(records.length, 1);
  assert.equal(records[0].tokenId, 7);
  assert.equal(records[0].grade, 'Good');
  assert.equal((await api.verifyCertificateOnChain(99)).status, 'missing');
  await assert.rejects(api.mintSignedCertificate(student,7,metadata));
  account = student;
  await assert.rejects(api.mintSignedCertificate(student,8,metadata));
  await assert.rejects(api.burnCertificate(7,'Unauthorized'));
  account = accounts[0];
  await api.burnCertificate(7,'Integration test');
  const revoked = await api.verifyCertificateOnChain(7);
  assert.deepEqual(revoked,{status:'missing'});
  assert.deepEqual(await api.fetchMyCertificates(student),[]);
  assert.equal((await api.fetchAllCertificates())[0].status,'revoked');
  assert.equal((await api.fetchAllCertificates())[0].revocationReason,'Integration test');
  account=student;
  await assert.rejects(api.fetchAllCertificates());
  await assert.rejects(api.fetchTransactionHistory());
  account=accounts[0];
  await assert.rejects(api.mintSignedCertificate(student,7,metadata));
  const notifications = await api.fetchUserNotifications(student);
  assert.deepEqual(notifications,[]);
  await api.mintSignedCertificate(student,8,{...metadata,studentName:'Second Demo Student'});
  assert.equal((await api.verifyCertificateOnChain(8)).status,'valid');
  assert.equal((await api.fetchMyCertificates(student)).length,1);
  delete globalThis.window.ethereum;
  assert.deepEqual(await api.verifyCertificateOnChain(7),{status:'missing'});
  console.log('PASS: actual frontend Ethereum service + local deployed Solidity contract');
} finally {
  await server.close();
  await rpc.destroy();
}
