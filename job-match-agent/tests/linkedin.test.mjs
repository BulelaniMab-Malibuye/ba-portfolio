// Tests for src/linkedin.js against saved-style LinkedIn guest HTML.
// The browser code is run unchanged in a Node vm, with fetch mocked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/linkedin.js', import.meta.url), 'utf8');

const SEARCH_HTML = `
<li><div class="base-card" data-entity-urn="urn:li:jobPosting:4500000001">
  <h3 class="base-search-card__title">Remote Paralegal &amp; Case Assistant</h3>
  <h4 class="base-search-card__subtitle"><a>Example Legal Staffing</a></h4>
  <span class="job-search-card__location">South Africa</span>
  <time class="job-search-card__listdate" datetime="2026-12-08">1 day ago</time>
  <span class="job-posting-benefits__text">Be an early applicant</span>
</div></li>
<li><div class="base-card" data-entity-urn="urn:li:jobPosting:4500000002">
  <h3 class="base-search-card__title">Legal Secretary</h3>
  <h4 class="base-search-card__subtitle"><a>Example Attorneys Inc.</a></h4>
  <span class="job-search-card__location">Sandton, Gauteng, South Africa</span>
  <time datetime="2026-12-09">5 hours ago</time>
</div></li>`;

const job = (body) => `
<span class="posted-time-ago__text">2 days ago</span>
<figcaption class="num-applicants__caption">Be among the first 25 applicants</figcaption>
<div class="show-more-less-html__markup">${body}</div>
<ul class="description__job-criteria-list"><li>Entry level</li><li>Full-time</li></ul>`;

const JOBS = {
  '4500000001': job('<p>Minimum 2 years paralegal experience.</p><p>Visa sponsorship is available for the right candidate.</p>'),
  '4500000002': job('<p>We are unable to offer visa sponsorship. UAE nationals only.</p><p>Fluent Arabic required.</p>'),
};

function load({ status = 200 } = {}) {
  const calls = [];
  const ctx = {
    setTimeout: (fn) => fn(), // skip the 1.2 s politeness delay in tests
    fetch: async (url) => {
      calls.push(url);
      const id = (url.match(/jobPosting\/(\d+)/) || [])[1];
      return { status, text: async () => (id ? JOBS[id] : SEARCH_HTML) };
    },
    encodeURIComponent,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return { w: ctx, calls };
}

test('__li parses search cards and builds the guest search URL', async () => {
  const { w, calls } = load();
  const cards = await w.__li('legal assistant', 'Gauteng, South Africa', 10, 'r172800');
  assert.equal(cards.length, 2);
  assert.deepEqual({ ...cards[0] }, {
    id: '4500000001',
    t: 'Remote Paralegal & Case Assistant',
    co: 'Example Legal Staffing',
    l: 'South Africa',
    p: '2026-12-08',
    b: 'Be an early applicant',
  });
  assert.equal(cards[1].b, '');
  assert.match(calls[0], /seeMoreJobPostings\/search\?keywords=legal%20assistant&location=Gauteng%2C%20South%20Africa&f_TPR=r172800&start=10$/);
});

test('__jp reads posted age, applicants, criteria and description', async () => {
  const { w } = load();
  const d = await w.__jp('4500000001');
  assert.equal(d.posted, '2 days ago');
  assert.equal(d.applicants, 'Be among the first 25 applicants');
  assert.match(d.criteria, /Entry level \/\s+Full-time/);
  assert.match(d.desc, /2 years paralegal experience/);
});

test('__scan flags visa sponsorship offered', async () => {
  const { w } = load();
  const [r] = await w.__scan([{ id: '4500000001', t: 'Paralegal', co: 'X', l: 'Dubai' }]);
  assert.match(r.visa, /visa sponsor/i);
  assert.equal(r.noVisa, '');
  assert.equal(r.localOnly, '');
  assert.equal(r.language, '');
  assert.match(r.years[0], /2 years/);
});

test('__scan flags no sponsorship, nationals-only and language must-haves', async () => {
  const { w } = load();
  const [r] = await w.__scan([{ id: '4500000002', t: 'Legal Secretary', co: 'Y', l: 'Abu Dhabi' }]);
  assert.match(r.noVisa, /unable to offer visa sponsor/i);
  assert.match(r.localOnly, /UAE nationals/i);
  assert.match(r.language, /Fluent Arabic/i);
});

test('a 429 response sets the rate-limit flag and stops', async () => {
  const { w } = load({ status: 429 });
  assert.equal(await w.__li('paralegal', 'South Africa'), null);
  assert.equal(w.__rl, true);
  const out = await w.__scan([{ id: '4500000001' }, { id: '4500000002' }]);
  // Array.from copies the vm-realm array into this realm before comparing.
  assert.deepEqual(Array.from(out, (x) => ({ ...x })), [{ id: '4500000001', error: '429 rate limit' }]);
});
