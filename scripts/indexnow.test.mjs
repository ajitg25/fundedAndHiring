import test from 'node:test';
import assert from 'node:assert/strict';
import { changed, message } from './indexnow.mjs';
const xml = '<urlset><url><loc>https://a.example/</loc><lastmod>2026-12-28</lastmod></url><url><loc>https://a.example/about</loc><lastmod>2026-12-24</lastmod></url><url><loc>https://a.example/new</loc></url></urlset>';
test('only pages that changed today are sent', () => { assert.deepEqual(changed(xml, '2026-12-28'), ['https://a.example/']); });
test('the message names the site and where its key is', () => {
  assert.deepEqual(message(['https://a.example/'], 'abc'), { host: 'a.example', key: 'abc', keyLocation: 'https://a.example/abc.txt', urlList: ['https://a.example/'] });
});
