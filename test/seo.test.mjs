import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Static homepage contains meaningful SEO metadata and content without JS',async()=>{
 const html=await readFile('dist/index.html','utf8');
 assert.match(html,/<html lang="vi"/);
 assert.match(html,/<meta name="description" content="[^"]+"/);
 assert.match(html,/<link rel="canonical" href="https:\/\/hethongcapbang\.vercel\.app\//);
 assert.match(html,/property="og:title"/);
 assert.match(html,/name="twitter:card"/);
 assert.match(html,/data-prerendered="true"/);
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
 assert.match(html,/Xác thực nhanh/);
 assert.doesNotMatch(html,/đồ án|học phần|dự án học tập/iu);
 assert.match(html,/Không thay thế văn bằng pháp lý/);
 assert.match(html,/Câu hỏi thường gặp/);
 assert.match(html,/name="verify"/);
 const data=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 assert.equal(data['@type'],'WebSite');
 assert.equal(data.url,'https://hethongcapbang.vercel.app/');
});
test('Crawler files target only the public canonical homepage',async()=>{
 const robots=await readFile('dist/robots.txt','utf8'),sitemap=await readFile('dist/sitemap.xml','utf8');
 assert.match(robots,/Sitemap: https:\/\/hethongcapbang\.vercel\.app\/sitemap.xml/);
 assert.match(robots,/Disallow:.*verify=/);
 assert.match(sitemap,/<loc>https:\/\/hethongcapbang\.vercel\.app\/<\/loc>/);
 assert.equal((sitemap.match(/<loc>/g)||[]).length,1);
});
