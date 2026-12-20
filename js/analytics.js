"use strict";

// Analytics module: Chart.js visualization, spending stats, yearly & monthly tables

let spendingChart = null;

function updateChart() {
  const analyticsSection = document.getElementById("analytics");
  if (analyticsSection && analyticsSection.hidden) {
    return;
  }

  const canvas = document.getElementById("spending-chart");
  const chartStatusEl = document.getElementById("chart-status");

  if (!canvas) {
    return;
  }

  if (typeof Chart === "undefined") {
    if (chartStatusEl) {
      chartStatusEl.textContent = "Loading chart...";
    }
    loadExternalScript(EXTERNAL_SCRIPTS.CHART_JS)
      .then(function () {
        updateChart();
      })
      .catch(function () {
        if (chartStatusEl) {
          chartStatusEl.textContent = "Chart library not loaded. Check your internet connection.";
        }
      });
    return;
  }

  if (spendingChart) {
    spendingChart.destroy();
    spendingChart = null;
  }

  const totalSalary = getFilteredSalary();
  const totalExpenses = calculateTotalExpenses();
  const remainingBalance = Math.max(0, calculateRemainingBalance());
  const hasData = totalSalary > 0 || totalExpenses > 0;

  if (chartStatusEl) {
    chartStatusEl.textContent = hasData
      ? "Remaining: " + formatCurrency(remainingBalance) + " | Expenses: " + formatCurrency(totalExpenses)
      : "Add salary and expenses to view breakdown.";
  }

  const chartLabels = hasData ? ["Remaining Balance", "Total Expenses"] : ["No Data Yet"];
  const chartData = hasData
    ? [Number(convertFromINR(remainingBalance).toFixed(2)), Number(convertFromINR(totalExpenses).toFixed(2))]
    : [1];
  const chartColors = hasData ? ["#0f2350", "#ef4444"] : ["#cbd5e1"];

  const ctx = canvas.getContext("2d");
  spendingChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: chartLabels,
      datasets: [
        {
          data: chartData,
          backgroundColor: chartColors,
          borderColor: "#ffffff",
          borderWidth: 3,
          hoverOffset: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "66%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#475569",
            boxWidth: 12,
            padding: 14
          }
        },
        tooltip: {
          enabled: hasData,
          callbacks: {
            label: function (context) {
              const meta = CURRENCY_META[appState.currency] || CURRENCY_META.INR;
              return context.label + ": " + meta.symbol + Number(context.parsed).toFixed(2);
            }
          }
        }
      }
    }
  });
}

function renderAnalyticsData(totalSalary, totalExpenses, remainingBalance) {
  const subtitleEl = document.getElementById("analytics-period-subtitle");
  const salaryEl = document.getElementById("analytics-salary");
  const spentEl = document.getElementById("analytics-spent");
  const savingsEl = document.getElementById("analytics-savings");
  const highestEl = document.getElementById("analytics-highest");
  const averageEl = document.getElementById("analytics-average");
  const yearlyBodyEl = document.getElementById("analytics-yearly-body");
  const monthlyBodyEl = document.getElementById("analytics-monthly-body");

  const periodLabel = getPeriodLabel();
  const items = getFilteredExpenses();

  if (subtitleEl) {
    subtitleEl.textContent = "Remaining balance vs. total expenses (" + periodLabel + ").";
  }
  if (salaryEl) {
    salaryEl.textContent = formatCurrency(totalSalary);
  }

  const spentPercent =
    totalSalary > 0 ? Math.min(100, Math.round((totalExpenses / totalSalary) * 1000) / 10) : 0;
  const remainingPercent =
    totalSalary > 0 ? Math.max(0, Math.round((remainingBalance / totalSalary) * 1000) / 10) : 0;

  if (spentEl) {
    spentEl.textContent = formatCurrency(totalExpenses) + " (" + spentPercent + "%)";
  }
  if (savingsEl) {
    savingsEl.textContent =
      totalSalary > 0 ? remainingPercent + "% left (" + formatCurrency(remainingBalance) + ")" : "0% left";
    if (savingsEl.classList) {
      const isLow = totalSalary > 0 && Math.round(remainingBalance * 100) * 10 < Math.round(totalSalary * 100);
      savingsEl.classList.toggle("accent-danger", isLow);
      savingsEl.classList.toggle("accent-emerald", !isLow);
    }
  }

  let highestItem = null;
  for (let i = 0; i < items.length; i += 1) {
    if (!highestItem || Number(items[i].amount) > Number(highestItem.amount)) {
      highestItem = items[i];
    }
  }

  if (highestEl) {
    highestEl.textContent = highestItem
      ? highestItem.name + " (" + formatCurrency(highestItem.amount) + ")"
      : "None";
  }

  if (averageEl) {
    const avg = items.length > 0 ? roundMoney(totalExpenses / items.length) : 0;
    averageEl.textContent =
      items.length === 0
        ? "0 expenses recorded for " + periodLabel + "."
        : items.length +
          (items.length === 1 ? " expense" : " expenses") +
          " in " +
          periodLabel +
          " | Average: " +
          formatCurrency(avg);
  }

  if (yearlyBodyEl) {
    yearlyBodyEl.textContent = "";
    const recordedYears = getRecordedYears();
    if (recordedYears.length === 0) {
      const emptyRow = document.createElement("tr");
      const emptyCell = document.createElement("td");
      emptyCell.colSpan = 5;
      emptyCell.className = "empty-row";
      emptyCell.textContent = "Add salary and expenses to track yearly totals.";
      emptyRow.appendChild(emptyCell);
      yearlyBodyEl.appendChild(emptyRow);
    } else {
      for (let i = 0; i < recordedYears.length; i += 1) {
        const yr = recordedYears[i];
        const ySalary = getFilteredSalary(yr);
        const yExpenses = calculateTotalExpenses(yr);
        const yBalance = calculateRemainingBalance(yr);
        const yPct = ySalary > 0 ? Math.round((yExpenses / ySalary) * 1000) / 10 + "%" : "-";

        const row = document.createElement("tr");

        const yrCell = document.createElement("td");
        yrCell.textContent = yr;

        const ySalCell = document.createElement("td");
        ySalCell.textContent = formatCurrency(ySalary);

        const yExpCell = document.createElement("td");
        yExpCell.className = "amount-cell";
        yExpCell.textContent = formatCurrency(yExpenses);

        const yBalCell = document.createElement("td");
        yBalCell.textContent = formatCurrency(yBalance);

        const yPctCell = document.createElement("td");
        yPctCell.className = "date-cell";
        yPctCell.textContent = yPct;

        row.appendChild(yrCell);
        row.appendChild(ySalCell);
        row.appendChild(yExpCell);
        row.appendChild(yBalCell);
        row.appendChild(yPctCell);
        yearlyBodyEl.appendChild(row);
      }
    }
  }

  if (!monthlyBodyEl) {
    return;
  }

  monthlyBodyEl.textContent = "";
  const recordedMonths = getRecordedMonthKeys();
  if (recordedMonths.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 6;
    emptyCell.className = "empty-row";
    emptyCell.textContent = "Add monthly salary and expenses to compare months.";
    emptyRow.appendChild(emptyCell);
    monthlyBodyEl.appendChild(emptyRow);
    return;
  }

  for (let i = 0; i < recordedMonths.length; i += 1) {
    const monthKey = recordedMonths[i];
    const mSalary = getFilteredSalary(monthKey);
    const mExpenses = calculateTotalExpenses(monthKey);
    const mBalance = calculateRemainingBalance(monthKey);
    const mPct = mSalary > 0 ? Math.round((mExpenses / mSalary) * 1000) / 10 + "%" : "-";

    const row = document.createElement("tr");

    const monthCell = document.createElement("td");
    monthCell.textContent = formatMonthOnly(getMonthPart(monthKey));

    const yearCell = document.createElement("td");
    yearCell.className = "date-cell";
    yearCell.textContent = getYearPart(monthKey);

    const mSalaryCell = document.createElement("td");
    mSalaryCell.textContent = formatCurrency(mSalary);

    const mExpCell = document.createElement("td");
    mExpCell.className = "amount-cell";
    mExpCell.textContent = formatCurrency(mExpenses);

    const mBalCell = document.createElement("td");
    mBalCell.textContent = formatCurrency(mBalance);

    const pctCell = document.createElement("td");
    pctCell.className = "date-cell";
    pctCell.textContent = mPct;

    row.appendChild(monthCell);
    row.appendChild(yearCell);
    row.appendChild(mSalaryCell);
    row.appendChild(mExpCell);
    row.appendChild(mBalCell);
    row.appendChild(pctCell);
    monthlyBodyEl.appendChild(row);
  }
}
