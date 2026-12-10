// Tests for the Indeed, PNet, hiring-team and Himalayas snippets.
// DOM snippets run unchanged inside jsdom; Himalayas runs in a Node vm with fetch mocked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

function page(html, url) {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { url, runScripts: 'outside-only' });
  // jsdom has no layout engine, so innerText is approximated with textContent.
  Object.defineProperty(dom.window.HTMLElement.prototype, 'innerText', {
    get() { return this.textContent; },
  });
  return dom.window;
}

test('indeed.js lists cards once per title + company', () => {
  const card = (jk, title, co, loc) => `
    <div class="job_seen_beacon"><h2><a data-jk="${jk}">${title}</a></h2>
      <span data-testid="company-name">${co}</span>
      <div data-testid="text-location">${loc}</div></div>`;
  const w = page(
    card('aa11', 'Paralegal', 'Example Attorneys', 'Johannesburg, Gauteng') +
    card('bb22', 'Paralegal', 'Example Attorneys', 'Johannesburg, Gauteng') + // duplicate
    card('cc33', 'Legal Secretary', 'Example Legal Group', 'Sandton, Gauteng'),
    'https://za.indeed.com/jobs?q=paralegal',
  );
  const cards = w.eval(src('indeed.js'));
  assert.equal(cards.length, 2);
  assert.equal(cards[0].url, 'https://za.indeed.com/viewjob?jk=aa11');
  assert.equal(cards[1].company, 'Example Legal Group');
  assert.equal(cards[1].loc, 'Sandton, Gauteng');
});

test('pnet.js lists each ad link once and defines the ad reader', () => {
  const w = page(`
    <article><a href="https://www.pnet.co.za/jobs--Paralegal-Johannesburg-Example-Law--4400001-inline.html?x=1">Paralegal</a>
      <span>Example Law</span><span>Johannesburg</span></article>
    <article><a href="https://www.pnet.co.za/jobs--Paralegal-Johannesburg-Example-Law--4400001-inline.html">Paralegal</a></article>
    <article><a href="https://www.pnet.co.za/jobs--Legal-Secretary-Sandton-Example-Inc--4400002-inline.html">Legal Secretary</a></article>`,
    'https://www.pnet.co.za/jobs/paralegal/in-gauteng?sort=2');
  const rows = w.eval(src('pnet.js'));
  assert.equal(rows.length, 2);
  assert.match(rows[0], /4400001-inline\.html :: .*Paralegal.*Example Law/);
  assert.equal(typeof w.__pnd, 'function');
});

test('linkedin-hiring-team.js returns the job poster and skips the operator', () => {
  const w = page(`
    <h1>Paralegal</h1>
    <section><h2>Meet the hiring team</h2>
      <a href="https://www.linkedin.com/in/example-recruiter?trk=x">Sam Example
        Talent Partner at Example Legal Staffing</a>
      <a href="https://www.linkedin.com/in/operator-linkedin-slug">You</a>
    </section>`,
    'https://www.linkedin.com/jobs/view/4500000001');
  const r = w.eval(src('linkedin-hiring-team.js'));
  assert.ok(r.team.startsWith('Meet the hiring team'));
  assert.equal(r.profiles.length, 1);
  assert.equal(r.profiles[0].url, 'https://www.linkedin.com/in/example-recruiter');
  assert.match(r.profiles[0].text, /^Sam Example \| Talent Partner/);
});

test('linkedin-hiring-team.js returns no profiles when there is no hiring team', () => {
  const w = page('<h1>Paralegal</h1><a href="https://www.linkedin.com/in/someone">Someone</a>',
    'https://www.linkedin.com/jobs/view/4500000002');
  const r = w.eval(src('linkedin-hiring-team.js'));
  assert.equal(r.team, null);
  assert.equal(r.profiles.length, 0);
});

test('himalayas.js keeps only recent roles and de-duplicates across queries', async () => {
  const now = Date.now() / 1000;
  const job = (guid, hoursAgo) => ({
    guid, title: 'Remote Paralegal', companyName: 'Example Remote Legal', pubDate: now - hoursAgo * 3600,
    locationRestrictions: ['South Africa', 'Kenya'], minSalary: 1200, maxSalary: 1500,
    currency: 'USD', salaryPeriod: 'month', seniority: ['Entry'], employmentType: 'Full Time',
    description: '<p>Support a US family law firm &amp; its clients.</p>',
  });
  const queries = [];
  const ctx = {
    Date, Map, encodeURIComponent,
    fetch: async (url) => {
      queries.push(decodeURIComponent(url.match(/q=([^&]+)/)[1]));
      return { json: async () => ({ jobs: [job('https://himalayas.app/a', 5), job('https://himalayas.app/b', 100)] }) };
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  await vm.runInContext(`(async () => {\n${src('himalayas.js')}\n})()`, ctx);
  assert.equal(queries.length, 7);
  assert.equal(ctx.__him.size, 1); // the 100-hour-old role is outside the 48h window
  const r = ctx.__him.get('https://himalayas.app/a');
  assert.equal(r.where, 'South Africa/Kenya');
  assert.equal(r.pay, '1200-1500 USD/month');
  assert.equal(r.desc, 'Support a US family law firm & its clients.');
});
