"use strict";

// LocalStorage persistence and legacy data migration

function isValidCurrency(currency) {
  return typeof currency === "string" && Object.prototype.hasOwnProperty.call(CURRENCY_META, currency);
}

function saveCurrencyToStorage(currency) {
  try {
    localStorage.setItem(STORAGE_KEYS.CURRENCY, currency);
  } catch (error) {
    console.error("Could not save currency to localStorage:", error);
  }
}

function savePeriodFilterToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.YEAR_FILTER, appState.yearFilter);
    localStorage.setItem(STORAGE_KEYS.MONTH_FILTER, appState.monthFilter);
  } catch (error) {
    console.error("Could not save period filter to localStorage:", error);
  }
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.SALARIES, JSON.stringify(appState.salaries));
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(appState.expenses));
  } catch (error) {
    console.error("Could not save data to localStorage:", error);
  }
}

function loadFromStorage() {
  let restoredCurrency = "INR";
  const currentYear = getCurrentYear();
  const currentMonthOnly = getCurrentMonthOnly();
  const currentMonthKey = getCurrentMonthKey();

  appState.salaries = {};
  appState.expenses = [];
  appState.yearFilter = currentYear;
  appState.monthFilter = currentMonthOnly;

  try {
    const savedSalariesRaw = localStorage.getItem(STORAGE_KEYS.SALARIES);
    const savedLegacySalaryRaw = localStorage.getItem(STORAGE_KEYS.SALARY);
    const savedExpensesRaw = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    const savedCurrencyRaw = localStorage.getItem(STORAGE_KEYS.CURRENCY);
    const savedYearFilterRaw = localStorage.getItem(STORAGE_KEYS.YEAR_FILTER);
    const savedMonthFilterRaw = localStorage.getItem(STORAGE_KEYS.MONTH_FILTER);

    if (savedSalariesRaw !== null) {
      const parsedSalaries = JSON.parse(savedSalariesRaw);
      if (parsedSalaries && typeof parsedSalaries === "object" && !Array.isArray(parsedSalaries)) {
        Object.keys(parsedSalaries).forEach(function (key) {
          const val = Number(parsedSalaries[key]);
          if (isValidMonthKey(key) && !Number.isNaN(val) && Number.isFinite(val) && val >= 0) {
            appState.salaries[key] = val;
          }
        });
      }
    } else if (savedLegacySalaryRaw !== null) {
      const parsedSalary = Number(JSON.parse(savedLegacySalaryRaw));
      if (!Number.isNaN(parsedSalary) && Number.isFinite(parsedSalary) && parsedSalary > 0) {
        appState.salaries[currentMonthKey] = parsedSalary;
      }
    }

    if (savedExpensesRaw !== null) {
      const parsedExpenses = JSON.parse(savedExpensesRaw);
      if (Array.isArray(parsedExpenses)) {
        appState.expenses = parsedExpenses
          .filter(function (item) {
            const amount = item ? Number(item.amount) : NaN;
            return (
              item &&
              typeof item.name === "string" &&
              item.name.trim() !== "" &&
              !Number.isNaN(amount) &&
              Number.isFinite(amount) &&
              amount > 0
            );
          })
          .map(function (item, index) {
            return {
              id: item.id !== undefined ? item.id : Date.now() + index,
              name: item.name,
              amount: Number(item.amount),
              date: typeof item.date === "string" ? item.date : formatDate(new Date()),
              month: isValidMonthKey(item.month) ? item.month : currentMonthKey
            };
          });
      }
    }

    if (typeof savedCurrencyRaw === "string") {
      let candidate = savedCurrencyRaw.trim();
      if (candidate.startsWith('"') && candidate.endsWith('"')) {
        try {
          candidate = JSON.parse(candidate);
        } catch (e) {
          // Keep raw candidate so malformed JSON defaults safely to INR
        }
      }
      if (isValidCurrency(candidate)) {
        restoredCurrency = candidate;
      }
    }

    if (typeof savedYearFilterRaw === "string") {
      const yrVal = savedYearFilterRaw.trim();
      if (yrVal === "ALL" || isValidYear(yrVal)) {
        appState.yearFilter = yrVal;
      }
    }

    if (typeof savedMonthFilterRaw === "string") {
      const mVal = savedMonthFilterRaw.trim();
      if (mVal === "ALL" || isValidMonthOnly(mVal)) {
        appState.monthFilter = mVal;
      } else if (isValidMonthKey(mVal)) {
        // Migrate legacy YYYY-MM filter value into separate year and month filters
        appState.yearFilter = getYearPart(mVal);
        appState.monthFilter = getMonthPart(mVal);
      }
    }
  } catch (error) {
    console.error("Could not load data from localStorage:", error);
    appState.salaries = {};
    appState.expenses = [];
    appState.yearFilter = currentYear;
    appState.monthFilter = currentMonthOnly;
    restoredCurrency = "INR";
  }

  return restoredCurrency;
}
