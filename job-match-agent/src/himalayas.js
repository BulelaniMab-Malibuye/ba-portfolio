// Himalayas: remote jobs open to people living in South Africa (country=ZA).
// Run on https://himalayas.app/jobs/api/search?q=paralegal&country=ZA&sort=recent
// Set WINDOW_HOURS to 72 on Mondays and 48 on other days.
// Results are kept in window.__him (keyed by job URL); read one description with
//   window.__him.get(url).desc.slice(0, 4000)
// Uses top-level await, so paste it into the DevTools console as a whole.

const WINDOW_HOURS = 48; const since = Date.now() - WINDOW_HOURS*3600e3; window.__him = new Map(); const st = s => (s||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
for (const q of ['paralegal','legal assistant','legal secretary','legal case manager','legal intake','legal billing','law firm']) { const j = await (await fetch(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(q)}&country=ZA&sort=recent&page=1`)).json(); for (const x of (j.jobs||[])) { if (x.pubDate*1000 >= since && !window.__him.has(x.guid)) window.__him.set(x.guid, {title: x.title, company: x.companyName, where: (x.locationRestrictions||[]).length > 8 ? x.locationRestrictions.length + ' countries' : ((x.locationRestrictions||[]).join('/') || 'anywhere'), pay: x.minSalary ? `${x.minSalary}-${x.maxSalary} ${x.currency}/${x.salaryPeriod}` : '', level: (x.seniority||[]).join('/'), type: x.employmentType, url: x.guid, desc: st(x.description)}); } }
[...window.__him.values()].map(({desc, ...r}) => r)
