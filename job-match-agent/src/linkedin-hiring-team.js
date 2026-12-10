// "Meet the hiring team" lookup. Run on one LinkedIn job page
// (https://www.linkedin.com/jobs/view/<id>) after scrolling down so the panel loads.
// Returns only the job poster, never the "People you can reach out to" panel,
// which reflects the operator's own network. Replace operator-linkedin-slug with
// your own LinkedIn profile slug so your profile is never returned.

(() => { const t = document.body.innerText; const i = t.search(/Meet the hiring team/i); return {top: t.slice(0,300), team: i >= 0 ? t.slice(i, i + 400) : null, profiles: i >= 0 ? [...document.querySelectorAll('a[href*="/in/"]')].map(a => ({text: a.innerText.replace(/\s*\n\s*/g,' | ').slice(0,120), url: a.href.split('?')[0]})).filter((p,k,arr) => p.text && !/\/in\/operator-linkedin-slug/.test(p.url) && arr.findIndex(q => q.url === p.url) === k).slice(0,3) : []}; })()
