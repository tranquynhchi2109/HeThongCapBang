import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ethers } from 'ethers';
import * as XLSX from 'xlsx';
import { createServer } from 'vite';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const rpcUrl = 'http://127.0.0.1:8545';
const base = 'http://127.0.0.1:5173';
const rpc = new ethers.JsonRpcProvider(rpcUrl, 11155111);
const evidence = process.env.BROWSER_EVIDENCE_DIR;
const unexpected = [];
const requests = [];
let activeCase = 'setup';
let server;
let browser;
let admin;
let verifier;
let holder;

function begin(name) {
  activeCase = name;
}

function pass() {
  console.log('PASS: ' + activeCase);
}

const button = (page, name) => page.getByRole('button', { name, exact: true });
const text = (page, value) => page.getByText(value, { exact: true });
const visible = locator => locator.waitFor({ timeout: 15000 });

async function screenshot(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), fullPage: true });
}

async function makePage(account, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport,
  });
  if (account) await context.addInitScript(({ account, rpcUrl }) => {
    let counter = 0;
    let chain = '0xaa36a7';
    let rejectedMethod;
    const listeners = new Map();
    const emit = (event, value) => listeners.get(event)?.(value);
    window.testWallet = {
      changeAccount(value) { account = value; emit('accountsChanged', [value]); },
      changeChain(value) { chain = value; emit('chainChanged', value); },
      rejectNext(method) { rejectedMethod = method; },
    };
    window.ethereum = {
      on(event, handler) { listeners.set(event, handler); },
      removeListener(event, handler) { if (listeners.get(event) === handler) listeners.delete(event); },
      async request({ method, params = [] }) {
        if (method === rejectedMethod) {
          rejectedMethod = undefined;
          throw Object.assign(new Error('Test wallet rejected request'), { code: 4001 });
        }
        if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [account];
        if (method === 'eth_chainId') return chain;
        const response = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: ++counter, method, params }),
        });
        const result = await response.json();
        if (result.error) throw Object.assign(new Error(result.error.message), result.error);
        return result.result;
      },
    };
  }, { account, rpcUrl });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => unexpected.push(error.message));
  page.on('request', request => {
    requests.push({ url: request.url(), body: request.postData() });
  });
  page.on('console', message => {
    if (message.type() !== 'error') return;
    if (['RPC outage', 'History outage'].includes(activeCase) &&
        /ERR_FAILED|Failed to load resource/.test(message.text())) return;
    unexpected.push(message.text());
  });
  return page;
}

async function connect(page) {
  await page.getByRole('button', { name: 'Kết nối ví', exact: true }).first().click();
}

async function fillMint(page, recipient, id, studentName) {
  await page.getByLabel('Địa chỉ ví sinh viên').fill(recipient);
  await page.getByLabel('Token ID', { exact: true }).fill(String(id));
  await page.getByLabel('Họ tên sinh viên').fill(studentName);
  await page.getByLabel('Khóa học', { exact: true }).fill('Blockchain');
  const grade = page.getByLabel('Xếp loại', { exact: true });
  await grade.selectOption({ label: 'Giỏi' });
  assert.equal(await grade.inputValue(), 'Giỏi');
}

function workbook(rows) {
  const file = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(file, XLSX.utils.json_to_sheet(rows), 'Certificates');
  return {
    name: 'certificates.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: XLSX.write(file, { type: 'buffer', bookType: 'xlsx' }),
  };
}

async function downloadFrom(page, action) {
  const [download] = await Promise.all([page.waitForEvent('download'), action()]);
  assert.equal(await download.failure(), null);
  return download;
}

async function checkLayout(page, name) {
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert.ok(widths.content <= widths.viewport + 1, name + ' overflows horizontally');
  await screenshot(page, name);
}

try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const accounts = await rpc.send('eth_accounts', []);
  const issuer = await rpc.getSigner(accounts[0]);
  const student = accounts[1];
  const artifact = JSON.parse(await readFile('out/code.sol/Certificate.json', 'utf8'));
  const contract = await new ethers.ContractFactory(artifact.abi, artifact.bytecode.object, issuer).deploy();
  const deployment = await contract.deploymentTransaction().wait();
  const address = await contract.getAddress();
  process.env.VITE_CONTRACT_ADDRESS = address;
  process.env.VITE_SEPOLIA_RPC_URL = rpcUrl;
  process.env.VITE_DEPLOYMENT_BLOCK = String(deployment.blockNumber);
  process.env.VITE_PUBLIC_URL = base;

  server = await createServer({ server: { host: '127.0.0.1', port: 5173, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ headless: true });

  begin('Admin wallet, empty dashboard and accessible grade');
  admin = await makePage(accounts[0]);
  await admin.goto(base);
  await admin.evaluate(()=>document.fonts.ready);
  assert.match(await admin.locator('h1').evaluate(el=>getComputedStyle(el).fontFamily),/Noto Sans Variable/);
  assert.ok(await admin.evaluate(async()=>{const faces=await document.fonts.load('600 32px "Noto Sans Variable"','Tiếng Việt Nguyễn Đình Viễn chứng chỉ');return faces.length>0&&faces.every(f=>f.status==='loaded')}));
  await screenshot(admin, 'desktop-home');
  await connect(admin);
  await visible(text(admin, 'Tổng quan hệ thống'));
  await visible(text(admin, 'Không có dữ liệu phù hợp.'));
  await button(admin, 'Cấp chứng chỉ').click();
  await fillMint(admin, student, 21, 'Demo Student');
  await screenshot(admin, 'desktop-mint');
  pass();

  begin('Public issuance directly on-chain without storage service');
  await button(admin, 'Ký và cấp chứng chỉ').click();
  await visible(text(admin, 'Đã cấp chứng chỉ #21'));
  const stored=await contract.certificateDetails(21);
  assert.equal(stored.studentName,'Demo Student');
  assert.equal(stored.courseName,'Blockchain');
  assert.equal(stored.grade,'Giỏi');
  assert.equal(stored.imageURL,'');
  assert.equal(await contract.verifyCertificate(21),true);
  const share=base+'/?verify=21&contract='+address.toLowerCase()+'&chain=11155111';
  pass();

  begin('Walletless verification through bound link');
  verifier=await makePage();
  await verifier.goto(share);
  await visible(text(verifier,'Bản ghi chứng chỉ hợp lệ'));
  await visible(text(verifier,'Demo Student'));
  await screenshot(verifier,'desktop-verify');
  pass();

  begin('Student ownership and share links');
  holder = await makePage(student);
  await holder.goto(base);
  await connect(holder);
  await visible(text(holder, 'Chứng chỉ của tôi'));
  assert.equal(await button(holder, 'Quản trị').count(), 0);
  const ownedCard=holder.getByRole('button').filter({hasText:'Demo Student'});
  await visible(ownedCard);
  assert.equal(await ownedCard.locator('.certificate-preview').count(),1);
  assert.deepEqual(unexpected,[]);
  await ownedCard.click();
  await visible(holder.getByRole('dialog',{name:'Chi tiết chứng chỉ'}).getByText('Demo Student',{exact:true}));
  await button(holder, 'Sao chép link xác thực').click();
  await visible(text(holder, 'Đã sao chép liên kết'));
  const publicLink = await holder.evaluate(() => navigator.clipboard.readText());
  assert.equal(publicLink,share);
  pass();

  begin('PDF and PNG browser downloads');
  const pdf = await downloadFrom(holder, () => button(holder, 'Tải PDF').click());
  const pdfBytes = await readFile(await pdf.path());
  assert.equal(pdfBytes.subarray(0, 8).toString(), '%PDF-1.4');
  const png = await downloadFrom(holder, () => button(holder, 'Tải PNG').click());
  const pngBytes = await readFile(await png.path());
  assert.equal(pngBytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(pngBytes.readUInt32BE(16), 1600);
  assert.equal(pngBytes.readUInt32BE(20), 1100);
  await visible(holder.getByAltText('QR xác thực công khai'));
  if (evidence) {
    await pdf.saveAs(join(evidence, 'certificate-21.pdf'));
    await png.saveAs(join(evidence, 'certificate-21.png'));
    await writeFile(join(evidence, 'expected-public-qr.txt'), publicLink);
  }
  await screenshot(holder, 'desktop-student-detail');
  await holder.getByRole('dialog', { name: 'Chi tiết chứng chỉ' }).press('Escape');
  await holder.getByRole('dialog', { name: 'Chi tiết chứng chỉ' }).waitFor({ state: 'hidden' });
  pass();

  begin('Issuer notifications and read state');
  await visible(button(holder, 'Thông báo (1)'));
  await button(holder, 'Thông báo (1)').click();
  await visible(text(holder, 'Đã nhận chứng chỉ #21'));
  await button(holder, 'Đánh dấu đã đọc').click();
  await visible(button(holder, 'Thông báo'));
  assert.equal(await holder.getByText('Chưa đọc').count(), 0);
  await button(holder, 'Đóng').click();
  pass();

  begin('Wallet cancellation and retry');
  await fillMint(admin, student, 22, 'Demo Recovery');
  await admin.evaluate(() => window.testWallet.rejectNext('personal_sign'));
  await button(admin,'Ký và cấp chứng chỉ').click();
  await visible(admin.getByRole('alert'));
  assert.equal(await contract.certificateStatus(22),0n);
  await admin.evaluate(() => window.testWallet.rejectNext('eth_sendTransaction'));
  await button(admin, 'Ký và cấp chứng chỉ').click();
  await visible(admin.getByRole('alert'));
  assert.equal(await contract.certificateStatus(22), 0n);
  await button(admin, 'Ký và cấp chứng chỉ').click();
  await visible(text(admin, 'Đã cấp chứng chỉ #22'));
  assert.equal((await contract.certificateDetails(22)).studentName, 'Demo Recovery');
  pass();

  begin('Excel template, file format, missing data and duplicated ID');
  await button(admin, 'Cấp hàng loạt').click();
  const template = await downloadFrom(admin, () => button(admin, 'Tải Excel mẫu').click());
  assert.equal(template.suggestedFilename(), 'template.xlsx');
  const excel = admin.getByLabel('Chọn file Excel');
  const sample = { receiver: student, studentName: 'Demo Batch', courseName: 'Blockchain', grade: 'Giỏi' };
  await excel.setInputFiles({ name: 'sample.csv', mimeType: 'text/csv', buffer: Buffer.from('sample') });
  await visible(text(admin, 'Chỉ chấp nhận file .xlsx hoặc .xls'));
  await excel.setInputFiles({ name: 'sample.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('sample') });
  await visible(text(admin, 'Nội dung file không đúng định dạng Excel'));
  await excel.setInputFiles(workbook([{ ...sample, tokenId: 23, grade: '' }]));
  await visible(text(admin, 'Dòng 2 không hợp lệ hoặc trùng ID'));
  await excel.setInputFiles(workbook([{ ...sample, tokenId: 23 }, { ...sample, tokenId: 23 }]));
  await visible(text(admin, 'Dòng 3 không hợp lệ hoặc trùng ID'));
  pass();

  begin('Excel batch partial failure and retry');
  await excel.setInputFiles(workbook([{ ...sample, tokenId: 23 }, { ...sample, tokenId: 24 }]));
  await visible(text(admin, '0/2 đã cấp'));
  await admin.evaluate(() => window.testWallet.rejectNext('personal_sign'));
  await button(admin, 'Cấp / thử lại dòng lỗi').click();
  await visible(text(admin, '1/2 đã cấp'));
  assert.equal(await contract.certificateStatus(23), 0n);
  assert.equal(await contract.certificateStatus(24), 1n);
  await button(admin, 'Cấp / thử lại dòng lỗi').click();
  await visible(text(admin, '2/2 đã cấp'));
  assert.equal(await contract.certificateStatus(23), 1n);
  pass();

  begin('Excel batch additional issuance');
  await button(admin,'Xóa danh sách').click();
  await excel.setInputFiles(workbook([{...sample,tokenId:25}]));
  await visible(text(admin,'0/1 đã cấp'));
  await button(admin,'Cấp / thử lại dòng lỗi').click();
  await visible(text(admin,'1/1 đã cấp'));
  assert.equal((await contract.certificateDetails(25)).studentName,'Demo Batch');
  await screenshot(admin,'desktop-batch');
  pass();

  begin('Live stats, search and status filter');
  await button(admin, 'Tổng quan').click();
  await visible(text(admin, '#25'));
  assert.equal(await admin.locator('.metric').filter({ hasText: 'Tổng đã cấp' }).locator('b').innerText(), '5');
  assert.equal(await admin.locator('.metric').filter({ hasText: 'Đang hiệu lực' }).locator('b').innerText(), '5');
  await screenshot(admin, 'desktop-admin-dashboard');
  await button(admin, 'Quản lý').click();
  await admin.getByLabel('Tìm ID, tên hoặc khóa học').fill('#21');
  await visible(text(admin, '#21'));
  assert.equal(await text(admin, '#25').count(), 0);
  await admin.getByLabel('Trạng thái chứng chỉ').selectOption('revoked');
  await visible(text(admin, 'Không có dữ liệu phù hợp.'));
  await admin.getByLabel('Trạng thái chứng chỉ').selectOption('all');
  pass();

  begin('Revocation, public link and updated stats');
  await button(admin, 'Thu hồi').click();
  const revoke = admin.getByRole('dialog', { name: 'Thu hồi #21' });
  assert.equal(await button(revoke, 'Xác nhận thu hồi').isEnabled(), false);
  await revoke.getByLabel('Lý do').fill('Browser test');
  await screenshot(admin, 'desktop-revoke-modal');
  await button(revoke, 'Xác nhận thu hồi').click();
  await visible(admin.getByRole('cell', { name: 'Đã thu hồi', exact: true }));
  await verifier.goto(share);
  await visible(text(verifier, 'Không tìm thấy chứng chỉ'));
  assert.equal(await text(verifier,'Demo Student').count(),0);
  assert.equal(await text(verifier,'Browser test').count(),0);
  assert.equal(await verifier.getByAltText('Mã QR xác thực').count(),0);
  assert.equal(await verifier.locator('.certificate-preview').count(),0);
  assert.equal(await text(verifier,'Chứng chỉ đã thu hồi').count(),0);
  const reason = await contract.revocationReason(21);
  assert.equal(reason, 'Browser test');
  await button(admin, 'Tổng quan').click();
  await visible(admin.locator('.metric').filter({ hasText: 'Đã thu hồi' }).getByText('1', { exact: true }));
  assert.equal(await contract.activeSupply(), 4n);
  pass();

  begin('Admin history retained; revoked certificate absent from learner and notifications');
  await button(admin, 'Lịch sử').click();
  await visible(text(admin, 'Lịch sử giao dịch'));
  await button(admin, 'Thu hồi').click();
  await visible(text(admin, 'Token #21').first());
  await screenshot(admin, 'desktop-history');
  await button(holder, 'Làm mới').click();
  await visible(text(holder,'Demo Recovery'));
  assert.equal(await holder.getByRole('button').filter({hasText:'Demo Student'}).count(),0);
  assert.equal(await holder.getByText('Đã thu hồi',{exact:true}).count(),0);
  assert.equal(await holder.getByLabel('Trạng thái chứng chỉ').count(),0);
  await holder.getByRole('button', { name: /^Thông báo/ }).click();
  await visible(text(holder,'Đã nhận chứng chỉ #22'));
  assert.equal(await holder.getByText(/chứng chỉ #21/i).count(),0);
  assert.equal(await text(holder,'Browser test').count(),0);
  await screenshot(holder, 'desktop-notifications');
  await button(holder, 'Đóng').click();
  await button(holder,'Xác thực').click();
  await holder.getByLabel('Token ID').fill('21');
  await button(holder.locator('form'),'Xác thực').click();
  await visible(text(holder,'Không tìm thấy chứng chỉ'));
  assert.equal(await text(holder,'Demo Student').count(),0);
  assert.equal(await text(holder,'Browser test').count(),0);
  await button(holder,'Hồ sơ của tôi').click();
  await visible(text(holder,'Demo Recovery'));
  pass();

  begin('History outage');
  await admin.route(rpcUrl + '/', route => route.abort('failed'));
  await button(admin, 'Tổng quan').click();
  await button(admin, 'Lịch sử').click();
  await visible(text(admin, 'Không tải được lịch sử từ Blockchain.'));
  assert.equal(await text(admin, 'Không có giao dịch nào.').count(), 0);
  await admin.unroute(rpcUrl + '/');
  await button(admin, 'Thử lại').click();
  await visible(text(admin, 'Token #21').first());
  pass();

  begin('Missing certificate, wrong chain and wrong contract links');
  const mismatch = new URL(publicLink);
  mismatch.searchParams.set('chain', '1');
  await verifier.goto(mismatch.href);
  await visible(text(verifier, 'Liên kết thuộc contract hoặc mạng khác'));
  const manual = verifier.getByLabel('Token ID');
  await manual.fill('99999');
  await button(verifier.locator('form'), 'Xác thực').click();
  await visible(text(verifier, 'Không tìm thấy chứng chỉ'));
  mismatch.searchParams.set('chain', '11155111');
  mismatch.searchParams.set('contract', ethers.ZeroAddress);
  await verifier.goto(mismatch.href);
  await visible(text(verifier, 'Liên kết thuộc contract hoặc mạng khác'));
  pass();

  begin('Admin pagination and student ownership isolation');
  for (let id = 100; id < 147; id++) {
    const issueDate = (await rpc.getBlock('latest')).timestamp;
    const fields = { studentName: 'Demo Pagination', courseName: 'Blockchain', grade: 'Giỏi', imageURL: '', issueDate };
    const digest = await contract.certificateHash(accounts[2], id, { ...fields, signature: '0x' });
    const signature = await issuer.signMessage(ethers.getBytes(digest));
    await (await contract.safeMint(accounts[2], id, { ...fields, signature })).wait();
  }
  await button(admin, 'Quản lý').click();
  await admin.getByLabel('Tìm ID, tên hoặc khóa học').fill('');
  await visible(text(admin, '52 bản ghi • Trang 1/3'));
  await button(admin, 'Sau').click();
  await visible(text(admin, '52 bản ghi • Trang 2/3'));
  await button(admin, 'Sau').click();
  await visible(text(admin, '#146'));
  await visible(text(admin, '52 bản ghi • Trang 3/3'));
  assert.equal(await button(admin, 'Sau').isEnabled(), false);
  await button(admin, 'Trước').click();
  await visible(text(admin, '52 bản ghi • Trang 2/3'));
  await button(holder, 'Làm mới').click();
  await visible(text(holder, 'Demo Recovery'));
  assert.equal(await text(holder, 'Demo Pagination').count(), 0);
  pass();

  begin('Wallet account change, logout and network change');
  await admin.evaluate(address => window.testWallet.changeAccount(address), student);
  await visible(text(admin, 'Ví hoặc mạng đã thay đổi. Vui lòng kết nối lại.'));
  await connect(admin);
  await visible(text(admin, 'Chứng chỉ của tôi'));
  assert.equal(await button(admin, 'Quản trị').count(), 0);
  await admin.evaluate(() => window.testWallet.changeChain('0x1'));
  await visible(text(admin, 'Ví hoặc mạng đã thay đổi. Vui lòng kết nối lại.'));
  await connect(admin);
  await visible(text(admin, 'Vui lòng chuyển MetaMask sang Sepolia'));
  await admin.evaluate(() => window.testWallet.changeChain('0xaa36a7'));
  await connect(admin);
  await visible(text(admin, 'Chứng chỉ của tôi'));
  await button(admin, 'Đăng xuất').click();
  assert.equal(await button(admin, 'Hồ sơ của tôi').count(), 0);
  pass();

  begin('RPC outage');
  await verifier.route(rpcUrl + '/', route => route.abort('failed'));
  await verifier.goto(base + '/?verify=22');
  await visible(text(verifier, 'Không thể xác thực lúc này'));
  assert.equal(await text(verifier, 'Không tìm thấy chứng chỉ').count(), 0);
  await verifier.unroute(rpcUrl + '/');
  pass();

  for (const [size, viewport] of [
    ['tablet', { width: 768, height: 1024 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    begin('Responsive ' + size + ' home and walletless verification');
    const guest = await makePage(undefined, viewport);
    await guest.goto(base);
    await visible(guest.getByRole('heading', { level: 1 }));
    await checkLayout(guest, size + '-home');
    await guest.goto(base + '/?verify=22');
    await visible(text(guest, 'Bản ghi chứng chỉ hợp lệ'));
    await checkLayout(guest, size + '-verify');
    pass();

    begin('Responsive ' + size + ' Admin and student screens');
    const staff = await makePage(accounts[0], viewport);
    await staff.goto(base);
    await connect(staff);
    await visible(text(staff, '#25'));
    await checkLayout(staff, size + '-admin-dashboard');
    for (const [label, heading, suffix] of [
      ['Cấp chứng chỉ', 'Cấp chứng chỉ mới', 'mint'],
      ['Cấp hàng loạt', 'Cấp hàng loạt', 'batch'],
      ['Quản lý', 'Quản lý chứng chỉ', 'manage'],
      ['Lịch sử', 'Lịch sử giao dịch', 'history'],
    ]) {
      await button(staff, label).click();
      await visible(staff.getByRole('heading', { name: heading, exact: true }));
      await checkLayout(staff, size + '-' + suffix);
    }
    const learner = await makePage(student, viewport);
    await learner.goto(base);
    await connect(learner);
    await visible(text(learner, 'Demo Recovery'));
    await checkLayout(learner, size + '-student');
    await learner.getByRole('button').filter({ hasText: 'Demo Recovery' }).click();
    await checkLayout(learner, size + '-student-detail');
    pass();
  }

  begin('Chain receipts and no external storage API requests');
  assert.equal(requests.some(request => new URL(request.url).pathname.startsWith('/api/ipfs')), false);
  const allIssued = await contract.queryFilter(contract.filters.CertificateIssued());
  assert.equal(allIssued.length, 52);
  const issued = allIssued.filter(event => event.args[0] < 100n);
  const revoked = await contract.queryFilter(contract.filters.CertificateRevoked());
  const transactions = await Promise.all([...issued, ...revoked].map(async event => {
    const receipt = await rpc.getTransactionReceipt(event.transactionHash);
    assert.equal(receipt.status, 1);
    return {
      event: event.eventName,
      tokenId: String(event.args[0]),
      hash: receipt.hash,
      block: receipt.blockNumber,
      gasUsed: String(receipt.gasUsed),
    };
  }));
  assert.equal(transactions.length, 6);
  const chainEvidence = {
    chainId: '11155111',
    environment: 'Anvil local',
    address,
    deployment: { hash: deployment.hash, block: deployment.blockNumber, gasUsed: String(deployment.gasUsed) },
    transactions,
  };
  if (evidence) await writeFile(join(evidence, 'chain-evidence.json'), JSON.stringify(chainEvidence, null, 2));
  console.log('Evidence: ' + JSON.stringify(chainEvidence));
  assert.deepEqual(unexpected, []);
  pass();
} catch (error) {
  console.error('FAIL: ' + activeCase);
  for (const [name, page] of Object.entries({ admin, verifier, holder })) {
    if (page) {
      console.error(name + ':', (await page.locator('body').innerText().catch(() => '')).slice(0, 1800)
        .replace(/#[k]ey=[0-9a-f]{64}/gi, '#key=[redacted]'));
    }
  }
  throw error;
} finally {
  await browser?.close();
  await server?.close();
  rpc.destroy();
}
