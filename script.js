"use strict";

// SpendSphere entry point — initializes modules from js/*.js on DOMContentLoaded

function initApp() {
  const currentDateEl = document.getElementById("current-date");
  const salaryForm = document.getElementById("salary-form");
  const expenseForm = document.getElementById("expense-form");
  const currencySelector = document.getElementById("currency-selector");
  const yearFilterEl = document.getElementById("year-filter");
  const monthFilterEl = document.getElementById("month-filter");
  const downloadReportBtn = document.getElementById("download-report-btn");

  if (currentDateEl) {
    currentDateEl.textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  const savedCurrency = loadFromStorage();
  populatePeriodSelectors();

  if (salaryForm) {
    salaryForm.addEventListener("submit", handleSalarySubmit);
  }

  if (expenseForm) {
    expenseForm.addEventListener("submit", handleExpenseSubmit);
  }

  if (currencySelector) {
    currencySelector.addEventListener("change", handleCurrencyChange);
  }

  if (yearFilterEl) {
    yearFilterEl.addEventListener("change", handlePeriodFilterChange);
  }

  if (monthFilterEl) {
    monthFilterEl.addEventListener("change", handlePeriodFilterChange);
  }

  if (downloadReportBtn) {
    downloadReportBtn.addEventListener("click", generatePdfReport);
  }

  setupNavigation();
  renderTransactions();
  updateSummaryCards();

  if (savedCurrency !== "INR") {
    applyCurrency(savedCurrency, false);
  } else if (currencySelector) {
    currencySelector.value = "INR";
  }
}

document.addEventListener("DOMContentLoaded", initApp);
