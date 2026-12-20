"use strict";

// Shared application constants, state, formatting, and period calculations

const STORAGE_KEYS = {
  SALARY: "spendsphere_salary",
  SALARIES: "spendsphere_salaries",
  EXPENSES: "spendsphere_expenses",
  CURRENCY: "spendsphere_currency",
  MONTH_FILTER: "spendsphere_month_filter",
  YEAR_FILTER: "spendsphere_year_filter"
};

const FRANKFURTER_API_URL = "https://api.frankfurter.dev/v1/latest?from=INR&to=USD,EUR";

const EXTERNAL_SCRIPTS = {
  CHART_JS: "https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js",
  JSPDF: "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js"
};

const pendingScriptLoads = {};

function loadExternalScript(url) {
  if (pendingScriptLoads[url]) {
    return pendingScriptLoads[url];
  }

  pendingScriptLoads[url] = new Promise(function (resolve, reject) {
    if (typeof document === "undefined" || !document.createElement) {
      reject(new Error("Document unavailable"));
      return;
    }

    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.onload = function () {
      resolve();
    };
    script.onerror = function () {
      delete pendingScriptLoads[url];
      reject(new Error("Failed to load script: " + url));
    };

    const target = document.head || document.body || document.documentElement;
    if (!target || typeof target.appendChild !== "function") {
      delete pendingScriptLoads[url];
      reject(new Error("No script container available"));
      return;
    }
    target.appendChild(script);
  });

  return pendingScriptLoads[url];
}

const CURRENCY_META = {
  INR: { symbol: "\u20B9", locale: "en-IN", code: "INR" },
  USD: { symbol: "$", locale: "en-US", code: "USD" },
  EUR: { symbol: "\u20AC", locale: "en-US", code: "EUR" }
};

const MONTH_OPTIONS = [
  { value: "01", label: "January", short: "Jan" },
  { value: "02", label: "February", short: "Feb" },
  { value: "03", label: "March", short: "Mar" },
  { value: "04", label: "April", short: "Apr" },
  { value: "05", label: "May", short: "May" },
  { value: "06", label: "June", short: "Jun" },
  { value: "07", label: "July", short: "Jul" },
  { value: "08", label: "August", short: "Aug" },
  { value: "09", label: "September", short: "Sep" },
  { value: "10", label: "October", short: "Oct" },
  { value: "11", label: "November", short: "Nov" },
  { value: "12", label: "December", short: "Dec" }
];

function getCurrentYear() {
  return String(new Date().getFullYear());
}

function getCurrentMonthOnly() {
  return String(new Date().getMonth() + 1).padStart(2, "0");
}

function getCurrentMonthKey() {
  return getCurrentYear() + "-" + getCurrentMonthOnly();
}

function isValidYear(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return false;
  }
  const str = String(value).trim();
  if (!/^\d{4}$/.test(str)) {
    return false;
  }
  const num = Number(str);
  return num >= 2000 && num <= 2100;
}

function isValidMonthOnly(value) {
  return typeof value === "string" && /^(0[1-9]|1[0-2])$/.test(value);
}

function isValidMonthKey(value) {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function buildMonthKey(year, month) {
  return String(year).trim() + "-" + String(month).trim();
}

function getYearPart(monthKey) {
  return isValidMonthKey(monthKey) ? monthKey.slice(0, 4) : "";
}

function getMonthPart(monthKey) {
  return isValidMonthKey(monthKey) ? monthKey.slice(5, 7) : "";
}

// Original salaries and expenses are always stored in INR
const appState = {
  salaries: {},
  expenses: [],
  yearFilter: getCurrentYear(),
  monthFilter: getCurrentMonthOnly(),
  currency: "INR",
  exchangeRates: {
    INR: 1,
    USD: null,
    EUR: null
  }
};

function convertFromINR(inrAmount) {
  const rate = appState.exchangeRates[appState.currency] || 1;
  return Number(inrAmount) * rate;
}

function formatCurrency(inrAmount) {
  const meta = CURRENCY_META[appState.currency] || CURRENCY_META.INR;
  const converted = convertFromINR(inrAmount);
  return (
    meta.symbol +
    converted.toLocaleString(meta.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
}

// ASCII-safe format for jsPDF built-in Helvetica font (avoids unsupported ₹ / € glyphs)
function formatPdfCurrency(inrAmount) {
  const meta = CURRENCY_META[appState.currency] || CURRENCY_META.INR;
  const converted = convertFromINR(inrAmount);
  return (
    meta.code +
    " " +
    converted.toLocaleString(meta.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
}

function formatDate(date) {
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatMonthOnly(monthNum, short = false) {
  for (let i = 0; i < MONTH_OPTIONS.length; i += 1) {
    if (MONTH_OPTIONS[i].value === monthNum) {
      return short ? MONTH_OPTIONS[i].short : MONTH_OPTIONS[i].label;
    }
  }
  return String(monthNum || "");
}

function getPeriodLabel(yearFilter, monthFilter) {
  const y = yearFilter !== undefined ? yearFilter : appState.yearFilter;
  const m = monthFilter !== undefined ? monthFilter : appState.monthFilter;
  if (y === "ALL" && m === "ALL") {
    return "All Years & Months";
  }
  if (y !== "ALL" && m === "ALL") {
    return "All Months (" + y + ")";
  }
  if (y === "ALL" && m !== "ALL") {
    return formatMonthOnly(m) + " (All Years)";
  }
  return formatMonthOnly(m) + " " + y;
}

function getAvailableYears() {
  const years = new Set();
  const currentYearNum = new Date().getFullYear();
  for (let y = currentYearNum - 2; y <= currentYearNum + 1; y += 1) {
    years.add(String(y));
  }

  Object.keys(appState.salaries).forEach(function (key) {
    const yr = getYearPart(key);
    if (yr) {
      years.add(yr);
    }
  });

  for (let i = 0; i < appState.expenses.length; i += 1) {
    const yr = getYearPart(appState.expenses[i].month);
    if (yr) {
      years.add(yr);
    }
  }

  return Array.from(years).sort().reverse();
}

function getRecordedMonthKeys() {
  const keys = new Set();
  Object.keys(appState.salaries).forEach(function (key) {
    if (isValidMonthKey(key) && Number(appState.salaries[key]) > 0) {
      keys.add(key);
    }
  });
  for (let i = 0; i < appState.expenses.length; i += 1) {
    if (isValidMonthKey(appState.expenses[i].month)) {
      keys.add(appState.expenses[i].month);
    }
  }
  return Array.from(keys).sort().reverse();
}

function getRecordedYears() {
  const years = new Set();
  const recordedMonths = getRecordedMonthKeys();
  for (let i = 0; i < recordedMonths.length; i += 1) {
    const yr = getYearPart(recordedMonths[i]);
    if (yr) {
      years.add(yr);
    }
  }
  return Array.from(years).sort().reverse();
}

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function resolveScope(scope) {
  if (scope === undefined) {
    return { year: appState.yearFilter, month: appState.monthFilter };
  }
  if (typeof scope === "string") {
    if (isValidMonthKey(scope)) {
      return { year: getYearPart(scope), month: getMonthPart(scope) };
    }
    if (isValidYear(scope)) {
      return { year: scope, month: "ALL" };
    }
    return { year: "ALL", month: "ALL" };
  }
  return scope;
}

function matchesScope(monthKey, scopeObj) {
  if (!isValidMonthKey(monthKey)) {
    return false;
  }
  const yearMatches = scopeObj.year === "ALL" || getYearPart(monthKey) === scopeObj.year;
  const monthMatches = scopeObj.month === "ALL" || getMonthPart(monthKey) === scopeObj.month;
  return yearMatches && monthMatches;
}

function getFilteredSalary(scope) {
  const scopeObj = resolveScope(scope);
  let sum = 0;
  const keys = Object.keys(appState.salaries);
  for (let i = 0; i < keys.length; i += 1) {
    if (matchesScope(keys[i], scopeObj)) {
      sum += Number(appState.salaries[keys[i]] || 0);
    }
  }
  return roundMoney(sum);
}

function getFilteredExpenses(scope) {
  const scopeObj = resolveScope(scope);
  return appState.expenses.filter(function (item) {
    return matchesScope(item.month, scopeObj);
  });
}

function calculateTotalExpenses(scope) {
  const items = getFilteredExpenses(scope);
  let total = 0;
  for (let i = 0; i < items.length; i += 1) {
    total += Number(items[i].amount);
  }
  return roundMoney(total);
}

function calculateRemainingBalance(scope) {
  return roundMoney(getFilteredSalary(scope) - calculateTotalExpenses(scope));
}
