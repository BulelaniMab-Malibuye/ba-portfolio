// PNet. Run on any pnet.co.za page.
//
// __pnd(url): fetches one ad and returns 3,000 characters from "Published:" onwards.
//   (The page-text reader only sees PNet's header, so the ad is fetched and parsed instead.)
// The expression at the end lists the job cards on the current search page as
// "url :: card text" lines (up to 30), e.g. on
// https://www.pnet.co.za/jobs/paralegal/in-gauteng?sort=2

window.__pnd = async (url) => { const h = await (await fetch(url)).text(); const d = new DOMParser().parseFromString(h,'text/html'); d.querySelectorAll('script,style,noscript').forEach(e=>e.remove()); const t = (d.body.textContent||'').replace(/\s*\n\s*/g,'\n').replace(/[ \t]+/g,' '); const i = t.search(/Published:/); return t.slice(Math.max(0,i), Math.max(0,i)+3000); };

(() => { const m = new Map(); document.querySelectorAll('a[href*="/jobs--"]').forEach(a => { const u = a.href.split('?')[0]; if (m.has(u)) return; const c = a.closest('article') || a.parentElement; m.set(u, (c.innerText||'').replace(/\s*\n\s*/g,' | ').slice(0,200)); }); return [...m].map(([u,t]) => u + ' :: ' + t).slice(0,30); })()
