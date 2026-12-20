# SpendSphere — Prompts & Sprint 02 Log

## Project Overview
- **Application:** SpendSphere (Personal Finance & Expense Management Web App)
- **Tech Stack:** HTML, CSS, Vanilla JavaScript (no frameworks)
- **Design Direction:** Dark navy surface palette, emerald green accents, clean typography, and responsive layout.

## Prodesk Sprint 02 Requirements
> **Pending full checklist:** Please share any remaining Prodesk Sprint 02 requirements so nothing is missed when JavaScript interactivity is implemented.

## Prompt History

### Prompt 01 — Initial Project Structure
- **Goal:** Create the starter structure (`index.html`, `style.css`, `script.js`, `Prompts.md`) without implementing the complete application yet, keeping JavaScript beginner-friendly.
- **Files Created:**
  - `index.html` — Semantic dashboard layout skeleton.
  - `style.css` — Dark navy & emerald fintech theme variables and responsive grid layout.
  - `script.js` — Beginner-friendly vanilla JS entry point and placeholder state.
  - `Prompts.md` — Documentation and prompt log for Sprint 02.

### Prompt 02 — Premium Fintech Dashboard UI
- **Goal:** Upgrade the existing four files into a complete responsive fintech dashboard UI (no JavaScript functionality yet).
- **Sections Implemented in UI:**
  1. Sidebar navigation (`SpendSphere` logo, `Overview`, `Transactions`, `Analytics`, `Reports`)
  2. Header (`Welcome` message, current date placeholder, `INR` currency indicator)
  3. Summary cards (`Remaining Balance`, `Total Salary`, `Total Expenses`) with subtle gradients
  4. Monthly Salary form (`salary-input`, `Save Salary` button)
  5. Add Expense form (`expense-name`, `expense-amount`, `Add Expense` button)
  6. Recent Transactions table (`Expense Name`, `Amount`, `Date`, `Delete` button with static preview rows)
  7. Analytics pie chart placeholder (`Remaining Balance` vs. `Total Expenses`)

### Prompt 03 — Phase 1 Core Vanilla JavaScript
- **Goal:** Implement salary management, expense management, balance calculations, error handling, and dynamic DOM rendering using `getElementById()`, `addEventListener()`, `createElement()`, and `Number()`.

### Prompt 04 — Phase 2 LocalStorage, Delete & Chart.js
- **Goal:** Add `localStorage` persistence (`JSON.stringify()` / `JSON.parse()`), trash icon delete actions, and a dynamic Chart.js doughnut chart with `destroy()` cleanup and zero-value handling.

### Prompt 05 — Phase 3 Advanced Features (PDF, Currency Converter, Low Balance Alert)
- **Goal:** Integrate jsPDF branded PDF reports, Frankfurter API currency conversion (INR, USD, EUR) while keeping stored records in INR, and a critical `< 10%` low-balance alert banner with red balance highlighting.

### Prompt 06 — Navigation Improvements
- **Goal:** Map `Overview`, `Transactions`, `Analytics`, and `Reports` to `#overview`, `#transactions`, `#analytics`, and `#reports` with smooth scrolling, active link highlighting, and sticky responsive mobile navigation.

### Prompt 07 — Final QA Audit
- **Checks Run:**
  - `node --check` on `script.js` (passed).
  - Static HTML/CSS/JS integrity checks (`qa_audit.js`): verified all `getElementById()` references, anchor `#id` targets, balanced CSS braces, and `@media` breakpoints (`960px`, `720px`, `600px`).
  - Headless Chrome `--dump-dom` on `index.html`: verified DOM initialization (`#current-date`, empty `#transactions-body` row, `#chart-status`).
  - Automated mock-DOM suites (`qa_audit.js`, `test_navigation.js`, `test_phase3.js`) + `curl` checks against `chart.js@4.4.7`, `jspdf@2.5.2`, and `api.frankfurter.dev`.
- **Issues Found & Fixed:**
  1. IEEE-754 floating-point drift in money totals and 10% low-balance threshold (`100.3 * 0.1 === 10.030000000000001`) → added `roundMoney()` to `calculateTotalExpenses()`, `calculateRemainingBalance()`, and `updateLowBalanceAlert()`.
  2. Incomplete `localStorage` item validation → added `Number.isFinite()`, non-empty `name`, and `id`/`date` fallbacks in `loadFromStorage()`.
  3. Recent Transactions subtitle hardcoded `"in INR"` even when switched to USD/EUR → updated to `"Latest recorded expenses."`.
  4. Unused Phase 1 `.pie-ring`/legend CSS rules and mobile `.header-controls` alignment → cleaned unused CSS and left-aligned `.header-controls` at `<= 720px`.
- **Manual Testing Still Required:** Interactive visual inspection in a live browser (responsive layout, smooth scroll positioning, Chart.js canvas rendering, live Frankfurter API fetch on dropdown change, and opening the downloaded `SpendSphere-Report.pdf` file).
