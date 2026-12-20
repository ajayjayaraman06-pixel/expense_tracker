"use strict";

// Transactions & Overview module: period selectors, forms, table, low-balance alert, summary cards

function showError(errorElement, message) {
  if (errorElement) {
    errorElement.textContent = message;
  }
}

function clearError(errorElement) {
  if (errorElement) {
    errorElement.textContent = "";
  }
}

function createTrashIcon() {
  const img = document.createElement("img");
  img.src = "assets/trash.svg";
  img.alt = "";
  img.width = 14;
  img.height = 14;
  img.decoding = "async";
  img.className = "delete-icon";
  img.setAttribute("aria-hidden", "true");
  return img;
}

function populateSelectOptions(selectEl, options, selectedValue) {
  if (!selectEl) {
    return;
  }
  selectEl.textContent = "";
  for (let i = 0; i < options.length; i += 1) {
    const opt = document.createElement("option");
    opt.value = options[i].value;
    opt.textContent = options[i].label;
    selectEl.appendChild(opt);
  }
  selectEl.value = selectedValue;
}

function populatePeriodSelectors() {
  if (appState.yearFilter !== "ALL" && !isValidYear(appState.yearFilter)) {
    appState.yearFilter = getCurrentYear();
  }
  if (appState.monthFilter !== "ALL" && !isValidMonthOnly(appState.monthFilter)) {
    appState.monthFilter = getCurrentMonthOnly();
  }

  const yearOptions = [{ value: "ALL", label: "All Years" }].concat(
    getAvailableYears().map(function (yr) {
      return { value: yr, label: yr };
    })
  );
  const filterMonthOptions = [{ value: "ALL", label: "All Months" }].concat(MONTH_OPTIONS);

  populateSelectOptions(document.getElementById("year-filter"), yearOptions, appState.yearFilter);
  populateSelectOptions(document.getElementById("month-filter"), filterMonthOptions, appState.monthFilter);

  const defaultYear = appState.yearFilter !== "ALL" ? appState.yearFilter : getCurrentYear();
  const defaultMonth = appState.monthFilter !== "ALL" ? appState.monthFilter : getCurrentMonthOnly();

  const salaryYearEl = document.getElementById("salary-year");
  const salaryMonthEl = document.getElementById("salary-month");
  const expenseYearEl = document.getElementById("expense-year");
  const expenseMonthEl = document.getElementById("expense-month");

  if (salaryYearEl && !isValidYear(salaryYearEl.value)) {
    salaryYearEl.value = defaultYear;
  }
  populateSelectOptions(
    salaryMonthEl,
    MONTH_OPTIONS,
    salaryMonthEl && isValidMonthOnly(salaryMonthEl.value) ? salaryMonthEl.value : defaultMonth
  );

  if (expenseYearEl && !isValidYear(expenseYearEl.value)) {
    expenseYearEl.value = defaultYear;
  }
  populateSelectOptions(
    expenseMonthEl,
    MONTH_OPTIONS,
    expenseMonthEl && isValidMonthOnly(expenseMonthEl.value) ? expenseMonthEl.value : defaultMonth
  );
}

function updateLowBalanceAlert(totalSalary, remainingBalance) {
  const alertBannerEl = document.getElementById("low-balance-alert");
  const alertTextEl = document.getElementById("low-balance-text");
  const remainingBalanceEl = document.getElementById("remaining-balance");

  const hasPositiveSalary = Number.isFinite(totalSalary) && totalSalary > 0;
  const remainingPaise = Math.round(remainingBalance * 100);
  const salaryPaise = Math.round(totalSalary * 100);
  const isLowBalance = hasPositiveSalary && remainingPaise * 10 < salaryPaise;

  if (alertBannerEl) {
    alertBannerEl.hidden = !isLowBalance;
    if (isLowBalance && typeof alertBannerEl.removeAttribute === "function") {
      alertBannerEl.removeAttribute("hidden");
    } else if (!isLowBalance && typeof alertBannerEl.setAttribute === "function") {
      alertBannerEl.setAttribute("hidden", "");
    }
  }

  if (isLowBalance && alertTextEl) {
    const percentLeft = Math.max(0, Math.floor((remainingBalance / totalSalary) * 1000) / 10);
    alertTextEl.textContent =
      "Critical Warning: Remaining balance (" +
      formatCurrency(remainingBalance) +
      ", " +
      percentLeft +
      "%) is below 10% of your total salary.";
  }

  if (remainingBalanceEl && remainingBalanceEl.classList) {
    if (isLowBalance) {
      remainingBalanceEl.classList.remove("accent-emerald");
      remainingBalanceEl.classList.add("accent-danger");
    } else {
      remainingBalanceEl.classList.remove("accent-danger");
      remainingBalanceEl.classList.add("accent-emerald");
    }
  }
}

function updateSummaryCards() {
  const remainingBalanceEl = document.getElementById("remaining-balance");
  const totalSalaryEl = document.getElementById("total-salary");
  const totalExpensesEl = document.getElementById("total-expenses");

  const totalSalary = getFilteredSalary();
  const totalExpenses = calculateTotalExpenses();
  const remainingBalance = calculateRemainingBalance();

  totalSalaryEl.textContent = formatCurrency(totalSalary);
  totalExpensesEl.textContent = formatCurrency(totalExpenses);
  remainingBalanceEl.textContent = formatCurrency(remainingBalance);

  updateLowBalanceAlert(totalSalary, remainingBalance);
  updateChart();
  renderAnalyticsData(totalSalary, totalExpenses, remainingBalance);
  renderReportPreview(totalSalary, totalExpenses, remainingBalance);
}

function renderTransactions() {
  const transactionsBody = document.getElementById("transactions-body");
  const filterPill = document.getElementById("transactions-filter-pill");
  if (filterPill) {
    filterPill.textContent = getPeriodLabel();
  }

  transactionsBody.textContent = "";
  const filteredExpenses = getFilteredExpenses();

  if (filteredExpenses.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 6;
    emptyCell.className = "empty-row";
    emptyCell.textContent =
      "No expenses recorded for " + getPeriodLabel() + ". Add an expense above.";
    emptyRow.appendChild(emptyCell);
    transactionsBody.appendChild(emptyRow);
    return;
  }

  for (let i = filteredExpenses.length - 1; i >= 0; i -= 1) {
    const expense = filteredExpenses[i];

    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = expense.name;

    const monthCell = document.createElement("td");
    monthCell.className = "date-cell";
    monthCell.textContent = formatMonthOnly(getMonthPart(expense.month), true);

    const yearCell = document.createElement("td");
    yearCell.className = "date-cell";
    yearCell.textContent = getYearPart(expense.month);

    const amountCell = document.createElement("td");
    amountCell.className = "amount-cell";
    amountCell.textContent = formatCurrency(expense.amount);

    const dateCell = document.createElement("td");
    dateCell.className = "date-cell";
    dateCell.textContent = expense.date;

    const actionCell = document.createElement("td");
    actionCell.className = "col-action";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete";
    deleteBtn.setAttribute("aria-label", "Delete " + expense.name);
    deleteBtn.appendChild(createTrashIcon());
    deleteBtn.appendChild(document.createTextNode("Delete"));
    deleteBtn.addEventListener("click", function () {
      deleteExpense(expense.id);
    });

    actionCell.appendChild(deleteBtn);
    row.appendChild(nameCell);
    row.appendChild(monthCell);
    row.appendChild(yearCell);
    row.appendChild(amountCell);
    row.appendChild(dateCell);
    row.appendChild(actionCell);

    transactionsBody.appendChild(row);
  }
}

function handlePeriodFilterChange() {
  const yearFilterEl = document.getElementById("year-filter");
  const monthFilterEl = document.getElementById("month-filter");

  if (yearFilterEl) {
    const yr = yearFilterEl.value;
    appState.yearFilter = yr === "ALL" || isValidYear(yr) ? yr : getCurrentYear();
  }
  if (monthFilterEl) {
    const mo = monthFilterEl.value;
    appState.monthFilter = mo === "ALL" || isValidMonthOnly(mo) ? mo : getCurrentMonthOnly();
  }

  savePeriodFilterToStorage();

  if (appState.yearFilter !== "ALL") {
    const salaryYearEl = document.getElementById("salary-year");
    const expenseYearEl = document.getElementById("expense-year");
    if (salaryYearEl) {
      salaryYearEl.value = appState.yearFilter;
    }
    if (expenseYearEl) {
      expenseYearEl.value = appState.yearFilter;
    }
  }
  if (appState.monthFilter !== "ALL") {
    const salaryMonthEl = document.getElementById("salary-month");
    const expenseMonthEl = document.getElementById("expense-month");
    if (salaryMonthEl) {
      salaryMonthEl.value = appState.monthFilter;
    }
    if (expenseMonthEl) {
      expenseMonthEl.value = appState.monthFilter;
    }
  }

  renderTransactions();
  updateSummaryCards();
}

function handleSalarySubmit(event) {
  event.preventDefault();

  const salaryYearEl = document.getElementById("salary-year");
  const salaryMonthEl = document.getElementById("salary-month");
  const salaryInput = document.getElementById("salary-input");
  const salaryError = document.getElementById("salary-error");

  const rawYear = salaryYearEl ? salaryYearEl.value.trim() : getCurrentYear();
  if (!isValidYear(rawYear)) {
    showError(salaryError, "Please enter a valid 4-digit year (2000–2100).");
    return;
  }

  const targetMonthOnly =
    salaryMonthEl && isValidMonthOnly(salaryMonthEl.value)
      ? salaryMonthEl.value
      : getCurrentMonthOnly();
  const targetMonthKey = buildMonthKey(rawYear, targetMonthOnly);
  const rawSalary = salaryInput.value.trim();

  if (rawSalary === "") {
    showError(salaryError, "Please enter your monthly salary.");
    return;
  }

  const salaryValue = Number(rawSalary);

  if (Number.isNaN(salaryValue) || !Number.isFinite(salaryValue) || salaryValue <= 0) {
    showError(salaryError, "Please enter a valid salary amount greater than 0.");
    return;
  }

  const currentExpenses = calculateTotalExpenses(targetMonthKey);
  if (salaryValue < currentExpenses) {
    showError(
      salaryError,
      "Salary for " +
        getPeriodLabel(rawYear, targetMonthOnly) +
        " cannot be less than its expenses (" +
        formatCurrency(currentExpenses) +
        ")."
    );
    return;
  }

  clearError(salaryError);
  appState.salaries[targetMonthKey] = salaryValue;
  if (appState.yearFilter !== "ALL" && appState.yearFilter !== rawYear) {
    appState.yearFilter = rawYear;
  }
  if (appState.monthFilter !== "ALL" && appState.monthFilter !== targetMonthOnly) {
    appState.monthFilter = targetMonthOnly;
  }
  savePeriodFilterToStorage();
  saveToStorage();
  populatePeriodSelectors();
  renderTransactions();
  updateSummaryCards();
  salaryInput.value = "";
}

function handleExpenseSubmit(event) {
  event.preventDefault();

  const expenseYearEl = document.getElementById("expense-year");
  const expenseMonthEl = document.getElementById("expense-month");
  const nameInput = document.getElementById("expense-name");
  const amountInput = document.getElementById("expense-amount");
  const expenseError = document.getElementById("expense-error");

  const rawYear = expenseYearEl ? expenseYearEl.value.trim() : getCurrentYear();
  if (!isValidYear(rawYear)) {
    showError(expenseError, "Please enter a valid 4-digit year (2000–2100).");
    return;
  }

  const targetMonthOnly =
    expenseMonthEl && isValidMonthOnly(expenseMonthEl.value)
      ? expenseMonthEl.value
      : getCurrentMonthOnly();
  const targetMonthKey = buildMonthKey(rawYear, targetMonthOnly);
  const expenseName = nameInput.value.trim();
  const rawAmount = amountInput.value.trim();

  if (expenseName === "") {
    showError(expenseError, "Please enter an expense name.");
    return;
  }

  if (rawAmount === "") {
    showError(expenseError, "Please enter an expense amount.");
    return;
  }

  const expenseAmount = Number(rawAmount);

  if (Number.isNaN(expenseAmount) || !Number.isFinite(expenseAmount) || expenseAmount <= 0) {
    showError(expenseError, "Please enter a valid expense amount greater than 0.");
    return;
  }

  const availableBalance = calculateRemainingBalance(targetMonthKey);
  if (expenseAmount > availableBalance) {
    showError(
      expenseError,
      "Insufficient balance for " +
        getPeriodLabel(rawYear, targetMonthOnly) +
        "! Available balance is " +
        formatCurrency(availableBalance) +
        "."
    );
    return;
  }

  clearError(expenseError);

  const newExpense = {
    id: Date.now() + Math.random(),
    name: expenseName,
    amount: expenseAmount,
    date: formatDate(new Date()),
    month: targetMonthKey
  };

  appState.expenses.push(newExpense);
  if (appState.yearFilter !== "ALL" && appState.yearFilter !== rawYear) {
    appState.yearFilter = rawYear;
  }
  if (appState.monthFilter !== "ALL" && appState.monthFilter !== targetMonthOnly) {
    appState.monthFilter = targetMonthOnly;
  }
  savePeriodFilterToStorage();
  saveToStorage();
  populatePeriodSelectors();
  renderTransactions();
  updateSummaryCards();

  nameInput.value = "";
  amountInput.value = "";
}

function deleteExpense(expenseId) {
  const updatedExpenses = [];
  for (let i = 0; i < appState.expenses.length; i += 1) {
    if (appState.expenses[i].id !== expenseId) {
      updatedExpenses.push(appState.expenses[i]);
    }
  }
  appState.expenses = updatedExpenses;

  const expenseError = document.getElementById("expense-error");
  clearError(expenseError);

  saveToStorage();
  renderTransactions();
  updateSummaryCards();
}
