# Run and deploy your app

This contains everything you need to run your app locally.

## Gemini Integration: Powering Civic Intelligence

This application leverages a sophisticated, multi-modal integration of Google's next-generation **Gemini 3** models to bridge the gap between complex legal jargon and citizen understanding.

- **Advanced Text Auditing (Gemini 3 Flash)**: The core "brain" of the project uses `gemini-3-flash-preview` to parse dense BOE XML data. It utilizes massive context windows to scan up to 30,000 characters of legal text, identifying buried budgetary transfers, opaque language, and potential red flags. By using **Structured Output (JSON Schema)**, it converts unstructured law into actionable data points like transparency ratings and "winners vs. losers" impact balances.

-  This enables the "translation" of a dry government notice into an impactful visual narrative for platforms like Instagram Reels or X.

This deep integration of reasoning, structured extraction, and generative creativity makes Gemini 3 the central engine enabling radical transparency in government publications.

### Safety Mechanism (Circuit Breaker)
To prevent excessive API usage or error loops, the application implements a strict **Circuit Breaker** mechanism. If any call to the Gemini API fails (due to network errors, quotas, or invalid keys), a global lock is activated (`isApiBlocked`).
- **Behavior:** All subsequent API attempts will be immediately blocked with the message: *"API calls are blocked due to a previous error."*
- **Reset:** The application must be reloaded/restarted to reset this safety lock.


## Run Locally

**Prerequisites:** Node.js 22.


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`
3. Enter your Gemini key in the app to generate a manual audit. Published reports can be read without a key.

### Verify locally

Run `bun test` for unit and component tests. Install Chromium with `npx playwright install chromium` and run `npm run test:e2e` to exercise the app on desktop and a mobile viewport. The browser tests use fixture reports and an example BOE edition. They require no Gemini key.

### Read the transparency score

Methodology 1.0 adds four scores of up to 25 points each for clarity, implementation, traceability and accountability. The dashboard explains the points and links the excerpts to the original BOE document. An excerpt is included when its wording matches a paragraph in the supplied XML. New reports also record the model, methodology version and whether the supplied XML was truncated. The report timestamp records when the audit was generated. Older reports retain their original score and display any available metadata.

On the home page, edition coverage counts unique entries in the official summary and how many have a report in the published catalog. Filtering the summary changes the list. The totals cover the entire edition.

### Publish an audit report

The public history is built from `audited_reports/Audit_*.json`. If a document has several report files, the site uses the latest valid audit. The scheduled audit writes the report and updates the index.

For manual audits on the public site, download the JSON from the analysis. To add it to the public history, run the app locally, sign in, and import the JSON from the history page. The local bridge writes the report and rebuilds the index. Include the resulting files under `audited_reports/` in the next deployment.

## Automated Auditing Script

The project includes a Node.js script to automatically audit the latest BOE publications. For local CLI runs, set `GEMINI_API_KEY` in `.env`.

### How to run:
Standard run (audits today's/yesterday's latest 20 items):
```bash
npm run audit
```

**Advanced Usage:**
You can pass arguments to control the date and number of items:

```bash
# Audit a specific date (YYYYMMDD)
node scripts/audit-latest.js --date 20240130

# Limit the number of items to process
node scripts/audit-latest.js --limit 5

# Combine parameters
node scripts/audit-latest.js --date 20240130 --limit 100
```

### Behavior:
1. **Fetches legislative items** from the BOE (Official State Gazette). By default, it checks today and yesterday.
2. **Checks if they have already been audited** locally to avoid duplicates.
3. **Audits only the new items** using Gemini 3 Flash.
4. **Rate Limiting:** To respect API quotas, the script waits 60 seconds between audits.
5. **Saves results** to `audited_reports/` and updates the index file.

## Automatic Versioning and Releases

This project includes a fully automated post-audit release mechanism configured via GitHub Actions (`.github/workflows/auto-tag-release.yml`).
Once all scheduled BOE auditing workflows complete successfully on the `main` branch, the system automatically:
1. Determines the next semantic patch version (e.g., from `v1.2.3` to `v1.2.4`).
2. Creates and pushes a new Git tag.
3. Publishes a new GitHub Release with automatically generated release notes containing the changelog.

**Example of Generated Release Notes:**
```markdown
## What's Changed
* chore: update audited reports (offset 0) [skip ci] by @github-actions in #123
* feat: add new transparency metrics by @johndoe in #124

**Full Changelog**: https://github.com/user/repo/compare/v1.2.3...v1.2.4
```
