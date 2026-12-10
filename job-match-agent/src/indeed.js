// Indeed job cards. Run on a za.indeed.com search results page, e.g.
// https://za.indeed.com/jobs?q=paralegal&l=South+Africa&fromage=3&sort=date
// Returns one entry per title + company: {title, company, loc, text, url}.

(() => { const seen = new Set(); return [...document.querySelectorAll('a[data-jk]')].map(a => { const c = a.closest('td, li, div.job_seen_beacon') || a; return {title: a.innerText.trim(), company: c.querySelector('[data-testid="company-name"]')?.innerText.trim(), loc: c.querySelector('[data-testid="text-location"]')?.innerText.trim(), text: c.innerText.replace(/\s*\n\s*/g,' | ').slice(0,220), url: 'https://za.indeed.com/viewjob?jk=' + a.dataset.jk}; }).filter(x => { const k = x.title + '|' + x.company; if (seen.has(k)) return false; seen.add(k); return true; }); })()
