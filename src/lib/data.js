import { readFileSync } from 'node:fs';
const read = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, 'utf8'));
export const jobs = read('jobs');
export const site = read('site');
export const updated = new Date(site.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
