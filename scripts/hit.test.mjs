import test from 'node:test';
import assert from 'node:assert/strict';
import { isBot, isServer, onRequestPost, readHit } from '../functions/api/hit.js';
const id = '3f2b8c1e-5a4d-4e6f-8a7b-1c2d3e4f5a6b';
test('only a valid browser id and a known action are accepted', () => {
  assert.deepEqual(readHit(JSON.stringify({ id, action: 'visit' })), { id, action: 'visit' });
  for (const bad of ['', '{}', JSON.stringify({ id: 'x', action: 'visit' }), JSON.stringify({ id, action: 'drop' }), 'x'.repeat(500)]) assert.equal(readHit(bad), null);
});
test('bots and other sites are not counted', async () => {
  assert.ok(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)')); assert.ok(isBot(null));
  assert.ok(!isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'));
  const request = new Request('https://a.test/api/hit', { method: 'POST', headers: { origin: 'https://b.test' }, body: '{}' });
  assert.equal((await onRequestPost({ request, env: {} })).status, 403);
});
test('rented servers are not counted, home and mobile networks are', () => {
  for (const n of ['Amazon.com, Inc.', 'DigitalOcean, LLC', 'Google LLC', 'Hetzner Online GmbH']) assert.ok(isServer(n), n);
  for (const n of ['Reliance Jio Infocomm Limited', 'Bharti Airtel Ltd.', 'ACT Fibernet', 'Comcast Cable', 'BSNL', undefined]) assert.ok(!isServer(n), String(n));
});
