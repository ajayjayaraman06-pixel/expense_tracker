# SpendSphere

Personal expense and salary tracker built with HTML, CSS, and Vanilla JavaScript.

## Features
- Set a monthly salary and record expenses by year and month
- Automatic calculation of total expenses and remaining balance
- Low-balance warning when remaining balance drops below 10% of salary
- Persistent storage in the browser using `localStorage`
- Display currency switcher (`INR`, `USD`, `EUR`) using the Frankfurter API while keeping saved values in `INR`
- Analytics view with Chart.js breakdown and yearly overview
- Report preview and PDF download using jsPDF

## Project Structure
- `index.html`: App layout and views (`Overview`, `Transactions`, `Analytics`, `Reports`)
- `style.css`: Layout and responsive styles
- `script.js`: App initialization and event wiring
- `js/state.js`: App state and money rounding helpers
- `js/storage.js`: `localStorage` read/write helpers
- `js/transactions.js`: Salary, expense, and table rendering logic
- `js/currency.js`: Frankfurter API conversion and currency formatting
- `js/analytics.js`: Chart.js rendering and yearly summary
- `js/reports.js`: Report preview and jsPDF export
- `js/navigation.js`: Sidebar view switching
- `assets/trash.svg`: Delete button icon

## Running Locally
Open `index.html` in your browser, or serve the folder with VS Code Live Server.
