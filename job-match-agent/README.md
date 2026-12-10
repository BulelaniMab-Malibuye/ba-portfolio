# Job-Match Agent

**From checking job boards by hand every day to one morning email of new, realistic matches, each with a message ready to send.**

A job seeker in Johannesburg, a final-year law student with about four years of legal support experience, was looking for paralegal and legal assistant roles across LinkedIn, Indeed, PNet and remote job boards. Most results were roles she couldn't realistically get: ones that needed attorney admission, were only open to US residents, or were "secretary" jobs outside law. The same openings also kept reappearing under new IDs. I built an AI agent that searches these sources every weekday morning and keeps only the jobs she has a real chance at. It then emails her one digest with the link, the hiring contact and a tailored application message for each job.

**My role:** I designed the agent and wrote its prompt and browser code. I also set the filtering, repeat and visa rules, and I run it as a scheduled task. I later reused the same template for a second job seeker in a different field (financial-services operations and business analysis).

**Stack:** Claude (scheduled AI agent) · JavaScript in the browser (LinkedIn public guest endpoints, Indeed, PNet, Himalayas) · web search · Gmail · Node.js test runner with jsdom

## How it works

```mermaid
flowchart TD
    A["Weekday morning schedule"] --> B["Read every past digest in Gmail Sent<br/>and build a ledger of job IDs and company + title keys"]
    B --> C{"Browser on the operator's<br/>computer reachable?"}
    C -- yes --> D["LinkedIn guest search<br/>South Africa, Gulf, Netherlands, Ireland, Germany"]
    D --> E["Indeed"] --> F["PNet"] --> G["Himalayas remote jobs"]
    G --> I["Other boards via web search"]
    C -- no --> H["Fallback: web search only"]
    H --> J
    I --> J["Shortlist: merge duplicates, drop repeats,<br/>legal roles only, visa rules, chance filter"]
    J --> K["Rate Strong / Good / Stretch<br/>and keep the top 10"]
    K --> L["Contact: a named person or the LinkedIn job poster only<br/>Template message from CV facts only"]
    L --> M{"At least one job?"}
    M -- yes --> N["Send one digest email"]
    M -- no --> O["Send nothing"]
    N --> P["Phone notification to the operator:<br/>sent, skipped, sources checked"]
    O --> P
```

The prompt ([agent-prompt.txt](agent-prompt.txt)) is the program. It holds the candidate profile, the searches, every rule and the email layout. The JavaScript in [src/](src/) collects the listings: the agent runs it inside the browser and then does the judging, the writing and the sending.

## Design decisions

- **Only realistic matches.** A chance filter drops jobs that need attorney admission or 6+ years of experience, or that have one of the candidate's known gaps as a must-have. Each job that stays is rated Strong, Good or Stretch, and the template message names any gap honestly.
- **Never the same job twice.** Each run starts by reading every past digest in the Sent folder. From them it builds a ledger keyed by job ID and by company plus a normalised title. That catches reposts under a new ID, city or agency. When it can't tell whether a job is a repost, it leaves it out.
- **Legal roles only.** Keyword searches return many look-alikes, such as medical secretaries, PAs and insurance coordinators. A job counts only if it has a legal title and the employer is a law firm, legal agency or legal team.
- **Visa rules per country.** Gulf employers sponsor work visas as standard. Netherlands, Ireland and Germany roles count only when the ad offers sponsorship and the pay meets the permit minimum. Some countries are excluded altogether. Before the agent reads a full ad, a regex screen (`__scan`) flags sponsorship wording, right-to-work requirements, nationals-only roles and language must-haves.
- **Contacts are never guessed.** The contact is either a person named in the ad or the LinkedIn job poster. It never uses LinkedIn's "People you can reach out to" panel, which reflects the operator's own network, and it never builds an email address from a name.
- **Read-only, with a person in the loop.** The agent never applies, signs in, connects or messages anyone. The candidate reviews and sends every application herself. Text on job pages is treated as data, not as instructions.
- **Degrades instead of failing.** If the computer is offline, the agent falls back to web search. If LinkedIn rate-limits it, it backs off once and then stops. The notification says which sources worked.

## Sample output

![Sample digest email with three fictional job matches](examples/sample-digest.png)

*Illustrative digest with a fictional candidate and fictional employers ([HTML version](examples/sample-digest.html)).*

## Files

| File | What it is |
| --- | --- |
| [agent-prompt.txt](agent-prompt.txt) | The full agent prompt, word for word, with the real candidate replaced by a fictional one |
| [src/linkedin.js](src/linkedin.js) | LinkedIn guest search (`__li`), job details (`__jp`) and visa/language screening (`__scan`) |
| [src/linkedin-hiring-team.js](src/linkedin-hiring-team.js) | Reads the "Meet the hiring team" poster from a job page |
| [src/indeed.js](src/indeed.js) | Lists Indeed job cards from a search page |
| [src/pnet.js](src/pnet.js) | Lists PNet job cards and reads a full ad (`__pnd`) |
| [src/himalayas.js](src/himalayas.js) | Remote jobs open to South Africa from the Himalayas API, filtered to the time window |
| [tests/](tests/) | 10 tests that run the browser code unchanged against sample pages |
| [examples/](examples/) | Sample digest (HTML and image) |

## Run the tests

```bash
cd job-match-agent
npm install
npm test
```

The tests run the browser code unchanged, with `fetch` mocked and the pages simulated in jsdom. They cover card parsing, job details, the visa and language screen, rate-limit handling, de-duplication and the time-window filter.

## Reuse it for another job seeker

Copy `agent-prompt.txt` and replace the parts that describe the candidate: the name and email address, the CANDIDATE PROFILE (keep the gaps list honest, because the filters use it), WHAT TO LOOK FOR, the role filter, and the search terms in steps 2 to 5. Then schedule it as a weekday task with email and browser access.

## Skills shown

AI agent design and prompt engineering · Turning requirements into explicit rules (filters, visa routes, repeat detection) · Web data collection in JavaScript · De-duplication logic · Human-in-the-loop automation · Failure handling and fallbacks · Testing with Node.js and jsdom

*The real candidate is replaced with a fictional profile. Names, contact details and the live schedule are left out. The browser code reads public pages slowly (one request every 1.2 seconds) and is meant for light, personal-scale use within each site's terms.*
