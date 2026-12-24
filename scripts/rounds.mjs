// The same deal is sometimes listed under a brand and its legal name. Lookalikes (same month,
// shared investor, amounts within 5%) can also be two real deals, so only checked pairs are merged.
const SAME_COMPANY = { 'indiejewel-fashions': 'giva' };
const LARGE = 20_000_000;
const key = (s) => s.toLowerCase().replace(/\b(asset|management|capital|partners|ventures|fund|private|equity)\b/g, '').replace(/[^a-z0-9]/g, '').slice(0, 18);
const backers = (r) => new Set([...r.leadInvestors, ...r.investors].map(key).filter(Boolean));

export function dropRepeats(rounds) {
  const kept = []; const dropped = []; const review = [];
  for (const r of [...rounds].sort((a, b) => b.investors.length - a.investors.length)) {
    const mine = backers(r);
    const twin = r.amountUsd >= LARGE && kept.find((k) => k.companyId !== r.companyId && k.date === r.date
      && k.amountUsd && Math.abs(k.amountUsd - r.amountUsd) <= 0.05 * r.amountUsd && [...backers(k)].some((b) => mine.has(b)));
    const same = twin && (SAME_COMPANY[r.companyId] === twin.companyId || SAME_COMPANY[twin.companyId] === r.companyId);
    if (same) dropped.push([r.company, twin.company]);
    else { kept.push(r); if (twin) review.push([r.company, twin.company]); }
  }
  return { kept, dropped, review };
}
