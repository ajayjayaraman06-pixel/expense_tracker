"use strict";

// Reports module: live report preview and jsPDF export

function renderReportPreview(totalSalary, totalExpenses, remainingBalance) {
  const metaEl = document.getElementById("report-preview-meta");
  const dateEl = document.getElementById("report-preview-date");
  const salaryEl = document.getElementById("report-preview-salary");
  const expensesEl = document.getElementById("report-preview-expenses");
  const balanceEl = document.getElementById("report-preview-balance");
  const bodyEl = document.getElementById("report-preview-body");

  const periodLabel = getPeriodLabel();
  const items = getFilteredExpenses();

  if (metaEl) {
    metaEl.textContent = "Period: " + periodLabel + " | Currency: " + appState.currency;
  }
  if (dateEl) {
    dateEl.textContent = "Generated " + formatDate(new Date());
  }
  if (salaryEl) {
    salaryEl.textContent = formatCurrency(totalSalary);
  }
  if (expensesEl) {
    expensesEl.textContent = formatCurrency(totalExpenses);
  }
  if (balanceEl) {
    balanceEl.textContent = formatCurrency(remainingBalance);
    if (balanceEl.classList) {
      const isLow = totalSalary > 0 && Math.round(remainingBalance * 100) * 10 < Math.round(totalSalary * 100);
      balanceEl.classList.toggle("accent-danger", isLow);
      balanceEl.classList.toggle("accent-emerald", !isLow);
    }
  }

  if (!bodyEl) {
    return;
  }

  bodyEl.textContent = "";
  if (items.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 6;
    emptyCell.className = "empty-row";
    emptyCell.textContent = "No expenses recorded for " + periodLabel + ".";
    emptyRow.appendChild(emptyCell);
    bodyEl.appendChild(emptyRow);
    return;
  }

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const row = document.createElement("tr");

    const numCell = document.createElement("td");
    numCell.textContent = String(i + 1);

    const nameCell = document.createElement("td");
    nameCell.textContent = item.name;

    const monthCell = document.createElement("td");
    monthCell.className = "date-cell";
    monthCell.textContent = formatMonthOnly(getMonthPart(item.month), true);

    const yearCell = document.createElement("td");
    yearCell.className = "date-cell";
    yearCell.textContent = getYearPart(item.month);

    const itemDateCell = document.createElement("td");
    itemDateCell.className = "date-cell";
    itemDateCell.textContent = item.date;

    const amountCell = document.createElement("td");
    amountCell.className = "amount-cell col-action";
    amountCell.textContent = formatCurrency(item.amount);

    row.appendChild(numCell);
    row.appendChild(nameCell);
    row.appendChild(monthCell);
    row.appendChild(yearCell);
    row.appendChild(itemDateCell);
    row.appendChild(amountCell);
    bodyEl.appendChild(row);
  }
}

async function generatePdfReport() {
  const reportStatusEl = document.getElementById("report-status");
  const downloadBtn = document.getElementById("download-report-btn");

  if (typeof jspdf === "undefined") {
    if (reportStatusEl) {
      reportStatusEl.textContent = "Preparing PDF library...";
    }
    if (downloadBtn) {
      downloadBtn.disabled = true;
    }
    try {
      await loadExternalScript(EXTERNAL_SCRIPTS.JSPDF);
    } catch (error) {
      if (reportStatusEl) {
        reportStatusEl.textContent = "PDF library not loaded. Please check your internet connection.";
      }
      if (downloadBtn) {
        downloadBtn.disabled = false;
      }
      return;
    }
    if (downloadBtn) {
      downloadBtn.disabled = false;
    }
  }

  const jsPdfNamespace = typeof jspdf !== "undefined" ? jspdf : null;

  if (!jsPdfNamespace || typeof jsPdfNamespace.jsPDF !== "function") {
    if (reportStatusEl) {
      reportStatusEl.textContent = "PDF library not loaded. Please check your internet connection.";
    }
    return;
  }

  const doc = new jsPdfNamespace.jsPDF();
  const totalSalary = getFilteredSalary();
  const totalExpenses = calculateTotalExpenses();
  const remainingBalance = calculateRemainingBalance();
  const filteredExpenses = getFilteredExpenses();
  const periodLabel = getPeriodLabel();

  // SpendSphere Header Banner
  doc.setFillColor(15, 35, 80);
  doc.rect(0, 0, 210, 32, "F");
  doc.setFillColor(9, 20, 46);
  doc.rect(0, 32, 210, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text("SpendSphere", 14, 16);
  doc.setFontSize(10);
  doc.text("Personal Finance Report — " + periodLabel, 14, 24);
  doc.text("Generated: " + formatDate(new Date()) + " (" + appState.currency + ")", 130, 24);

  // Summary Section
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text("Financial Summary (" + periodLabel + ")", 14, 46);

  doc.setFontSize(11);
  doc.text("Total Salary: " + formatPdfCurrency(totalSalary), 14, 56);
  doc.text("Total Expenses: " + formatPdfCurrency(totalExpenses), 14, 64);
  doc.text("Remaining Balance: " + formatPdfCurrency(remainingBalance), 14, 72);

  // Expense History Section
  doc.setFontSize(13);
  doc.text("Expense History", 14, 88);

  let y = 98;
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text("#", 14, y);
  doc.text("Expense Name", 24, y);
  doc.text("Month", 90, y);
  doc.text("Year", 112, y);
  doc.text("Date", 132, y);
  doc.text("Amount", 166, y);

  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, 196, y);
  y += 8;

  doc.setTextColor(15, 23, 42);

  if (filteredExpenses.length === 0) {
    doc.text("No expenses recorded for " + periodLabel + ".", 14, y);
  } else {
    for (let i = 0; i < filteredExpenses.length; i += 1) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      const item = filteredExpenses[i];
      doc.text(String(i + 1), 14, y);
      doc.text(String(item.name).slice(0, 30), 24, y);
      doc.text(formatMonthOnly(getMonthPart(item.month), true), 90, y);
      doc.text(getYearPart(item.month), 112, y);
      doc.text(String(item.date), 132, y);
      doc.text(formatPdfCurrency(item.amount), 166, y);
      y += 8;
    }
  }

  doc.save("SpendSphere-Report.pdf");

  if (reportStatusEl) {
    reportStatusEl.textContent =
      "SpendSphere-Report.pdf downloaded (" + periodLabel + ", " + appState.currency + ").";
  }
}
