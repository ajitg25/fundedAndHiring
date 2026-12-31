import test from 'node:test';
import assert from 'node:assert/strict';
import { startPage } from '../functions/_start.js';
const visit = async (country, fetch = async (r) => new Response(new URL(r.url).pathname)) => {
  const request = new Request('https://a.test/?nocount', { headers: { 'if-none-match': 'x' } });
  if (country) Object.defineProperty(request, 'cf', { value: { country } });
  return (await startPage('/everyone/home')({ request, env: { ASSETS: { fetch } }, next: async () => new Response('funded') })).text();
};
test('visitors start on funded startups only where we have funding data', async () => {
  assert.equal(await visit('IN'), 'funded');
  for (const c of ['US', 'DE', 'SG', 'XX', 'T1', undefined]) assert.equal(await visit(c), '/everyone/home', String(c));
});
test('the normal page is shown when the other one cannot be loaded', async () => {
  assert.equal(await visit('US', async () => new Response('gone', { status: 404 })), 'funded');
  assert.equal(await visit('US', async () => { throw new Error('down'); }), 'funded');
});
